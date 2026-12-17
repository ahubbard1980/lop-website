// Made by living.mjs from src/living. Do not edit.
const W=1881,H=836,FLOATERS=8;
export const VERTEX = `#version 300 es
in vec2 at;
out vec2 uv;
void main() { uv = vec2(at.x * .5 + .5, .5 - at.y * .5); gl_Position = vec4(at, 0., 1.); }`;
export const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform sampler2D art, flowMap, swayMap, lightMap, stillMap, matte, behind;
uniform bool layered;      // whether what swings lies over a still painting, or is one sheet with it
uniform float time, wake;
uniform vec4 swing;        // hair, cloth and curl, in pixels; w: curl means fire or roots (0), flags (1) or aurora (2)
uniform vec2 wind;
uniform vec4 roots;        // where Elowen's roots grow from: her head, and her hip
uniform vec4 drift;        // cloud reach and rate, fire reach and rate
uniform vec4 pulseA[3];    // depth, base, rate, sharpness
uniform vec4 pulseB[3];    // along x, y (waves a pixel), outward waves a pixel, flicker
uniform vec2 pulseC[3];    // where outward starts
uniform vec3 tint[3];
uniform int floaters;
uniform vec4 floatA[${FLOATERS}];   // x, y, half length, half width
uniform vec4 floatB[${FLOATERS}];   // angle, bob, rock, rate
uniform float floatC[${FLOATERS}];  // flap

const vec2 SIZE = vec2(${W}., ${H}.);
const float TAU = 6.2831853;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// Reads the painting between its pixels without blurring it, as plain sampling would (Catmull-Rom).
vec3 crisp(sampler2D art, vec2 p) {
  vec2 c = floor(p - .5) + .5, f = p - c;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f));
  vec2 w1 = 1. + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (.5 + f * (2. - 1.5 * f));
  vec2 w3 = f * f * (-.5 + .5 * f);
  vec2 w12 = w1 + w2;
  vec2 a = (c - 1.) / SIZE, b = (c + w2 / w12) / SIZE, d = (c + 2.) / SIZE;
  vec4 s = vec4(texture(art, vec2(b.x, a.y)).rgb, 1.) * w12.x * w0.y
    + vec4(texture(art, vec2(a.x, b.y)).rgb, 1.) * w0.x * w12.y
    + vec4(texture(art, b).rgb, 1.) * w12.x * w12.y
    + vec4(texture(art, vec2(d.x, b.y)).rgb, 1.) * w3.x * w12.y
    + vec4(texture(art, vec2(b.x, d.y)).rgb, 1.) * w12.x * w3.y;
  return clamp(s.rgb / s.a, 0., 1.);
}

// The painting at p, carried along its strokes. Two copies run half a cycle apart,
// each fading out before it has stretched too far.
vec3 carried(sampler2D art, vec2 p, vec2 v, float reach, float rate, float soft) {
  float start = noise(p / 210.) * .6;
  float a = fract(time * rate + start), b = fract(a + .5);
  float w = 1. - abs(2. * a - 1.);
  vec3 one = texture(art, (p - v * reach * (a - .5)) / SIZE).rgb;
  vec3 two = texture(art, (p - v * reach * (b - .5)) / SIZE).rgb;
  // Averaging two paintings greys them a little; put back what contrast that takes.
  vec3 mid = textureLod(art, p / SIZE, soft).rgb;
  vec3 both = mix(two, one, w);
  return clamp(mid + (both - mid) / sqrt(w * w + (1. - w) * (1. - w)) * .96 + (both - mid) * .04, 0., 1.);
}

void main() {
  vec2 p = uv * SIZE;
  float held = texture(stillMap, uv).r;
  vec3 sway = texture(swayMap, uv).rgb;
  vec3 flow = texture(flowMap, uv).rgb;
  vec3 light = texture(lightMap, uv).rgb;

  // Hair and cloth: waves that run with the wind, swelling and easing as it gusts.
  vec2 across = vec2(-wind.y, wind.x);
  float gust = .78 + .16 * sin(time * .37) + .12 * sin(time * .83 + 1.3);
  float loose = noise(p / 260. + 3.) * 4.;
  float down = dot(p, wind);
  float side = dot(p, across);
  vec2 d = vec2(0.);
  float relief = 0.;
  if (sway.r > .004) {
    float hair = max(0., 1. - sway.g - sway.b);
    float h1 = down * .0125 - time * 1.35 + side * .006 + loose;
    float h2 = down * .029 - time * 2.1 + loose * 1.7;
    vec2 strand = across * (.68 * sin(h1) + .26 * sin(h2) + .2 * sin(down * .006 - time * .6)) + wind * .34 * sin(h1 * .8 + 1.1);
    float c1 = -down * .0098 - time * 1.02 + side * .004 + loose;
    float c2 = -down * .021 - time * 1.65 + loose * 1.5;
    vec2 fold = across * (.72 * sin(c1) + .3 * sin(c2)) + wind * .4 * cos(c1 + .5);
    vec2 turn;
    if (swing.w > 1.5) {
      // Curtains of light: long slow folds, pushed along by a wind too high to feel.
      float f = down * .014 - time * .34 + noise(p / 300.) * 4.;
      turn = across * (.8 * sin(f) + .3 * sin(f * 1.9 + 1.)) + wind * .4 * cos(f * .7);
    } else if (swing.w > .5) {
      float f = down * .062 - time * 3.6 + noise(p / 90.) * 3.;
      turn = across * (.8 * sin(f) + .3 * sin(f * 1.9 + 1.)) + wind * .25 * cos(f);
    } else if (roots.x > 0.) {
      // Roots roll like weed in slow water: one long wave runs out along all of them from where they grow.
      float r = distance(p, p.x < 1110. ? roots.zw : roots.xy);
      float a = r * .0082 - time * .82;
      turn = vec2(.3 * cos(a), .86 * sin(a) + .2 * sin(r * .015 - time * 1.31 + 1.7));
    } else {
      // Every tongue of fire to its own time.
      float n1 = noise(p / 170.) * 9., n2 = noise(p / 150. + 17.) * 9.;
      turn = vec2(sin(time * .72 + n1) + .4 * sin(time * 1.31 + n2), cos(time * .61 + n2) + .4 * sin(time * 1.13 + n1)) * .74;
    }
    if (roots.x > 0.) {
      // Leaves and ferns lean and ease back together as the same air crosses them, each trembling a little.
      c1 = p.x * .0046 - time * .82;
      fold = vec2(.8 * sin(c1) + .25 * sin(c1 * 2.1 + 1.), .42 * sin(c1 + .7)) + vec2(.5, 1.) * .16 * sin(time * 2.6 + noise(p / 55.) * 9.);
    }
    d = (strand * hair * swing.x + fold * sway.g * swing.y + turn * sway.b * swing.z) * sway.r * gust;
    // Light rolls over the folds as they turn to it, and along the hair.
    relief = sway.r * (sway.g * (roots.x > 0. ? .05 : .15) * cos(c1 - .6) + hair * .10 * cos(h1 - .4));
  }

  // Things that float in one piece; the sky around them gives a little.
  for (int i = 0; i < floaters; i++) {
    vec4 a = floatA[i], b = floatB[i];
    vec2 q = p - a.xy;
    float c = cos(b.x), s = sin(b.x);
    vec2 e = vec2(q.x * c + q.y * s, q.y * c - q.x * s);
    float out_ = length(e / a.zw);
    float edge = 1. + 46. / a.w;
    if (out_ > edge) continue;
    float k = 1. - smoothstep(1., edge, out_);
    float t = time * b.w * TAU + float(i) * 2.1;
    float r = b.z * sin(t * .83 + 1.);
    d += k * (vec2(sin(t * .5) * b.y * .35, sin(t) * b.y) + vec2(-q.y, q.x) * r);
    if (floatC[i] > 0.) {
      // Two quick beats, then it glides.
      float beat = pow(max(0., sin(time * 7.5 + float(i))), 1.5) * smoothstep(-.2, .5, sin(time * 1.1 + float(i) * 2.));
      float close = floatC[i] * beat;
      vec2 wing = vec2(c, s);
      d -= k * wing * e.x * (1. / (1. - close) - 1.);
    }
  }

  d *= (1. - held) * wake;
  // Nothing is ever pulled out of what holds still: hair slips behind armour.
  d *= 1. - smoothstep(.2, .8, texture(stillMap, (p - d) / SIZE).r);
  vec2 from = p - d;

  vec2 v = flow.rg * 2. - 1.00392;
  float much = length(v);
  vec3 paint;
  if (much > .03) {
    bool quick = flow.b > .5;
    vec2 rr = quick ? drift.zw : drift.xy;
    vec2 at = layered ? p : from;
    paint = layered ? carried(behind, at, v * wake, rr.x, rr.y, quick ? 2.5 : 3.5) : carried(art, at, v * wake, rr.x, rr.y, quick ? 2.5 : 3.5);
    if (much < .1) paint = mix(layered ? texture(behind, uv).rgb : crisp(art, from), paint, smoothstep(.03, .1, much));
  } else if (layered) {
    paint = texture(behind, uv).rgb;
  } else if (dot(d, d) > .0004) {
    paint = crisp(art, from);
  } else {
    paint = texture(art, uv).rgb;
  }
  if (layered) {
    // What swings, laid over what doesn't. Where its edge is half see-through, what showed behind it
    // there is taken out and what's behind it now put in.
    float over = texture(matte, from / SIZE).r;
    if (over > .004) {
      bool moved = dot(d, d) > .0004;
      vec3 top = moved ? crisp(art, from) : texture(art, uv).rgb;
      paint = clamp(top + (1. - over) * (paint - texture(behind, from / SIZE).rgb), 0., 1.);
    }
    relief *= over;
  }

  paint *= 1. + relief * (1. - held) * wake;

  // Light. Each group pulses in its own way, and adds to what's painted.
  vec3 add = vec3(0.);
  for (int i = 0; i < 3; i++) {
    float m = light[i];
    if (m < .004) continue;
    float turn = time * pulseA[i].z - dot(p, pulseB[i].xy) - length(p - pulseC[i]) * pulseB[i].z;
    float beat = pow(.5 + .5 * sin(turn * TAU), pulseA[i].w);
    float gutter = noise(vec2(time * 3.1, 0.) + p / 26.) * .65 + noise(vec2(time * 7.3, 4.) + p / 11.) * .35;
    float level = pulseA[i].y + pulseA[i].x * mix(beat, gutter * gutter * 1.8, pulseB[i].w);
    add += m * level * (paint * .9 + tint[i] * .32 * (.35 + paint));
  }
  paint += add * wake;
  // Very bright light rolls off instead of clipping flat.
  vec3 high = max(paint - .86, 0.);
  paint = min(paint, .86) + .14 * (1. - exp(-high / .14));
  result = vec4(mix(texture(art, uv).rgb, paint, step(.0001, wake)), 1.);
}`;
export const HERO_SCENES = {
  seris: {
    hair: 11,
    cloth: 13,
    curl: 3.4,
    flags: true,
    layered: true,
    wind: [0.98, 0.2],
    cloud: [46, 0.1],
    glows: [
      // The sun behind its veil of cloud.
      { depth: 0.2, base: 0, rate: 0.11, flicker: 0.12, tint: [1, 0.62, 0.22] },
      // Sunlight slipping down the blade and over the armour.
      { depth: 0.75, rate: 0.12, sharp: 26, along: [-1500, 340], tint: [1, 0.78, 0.42] },
      // The citadel's windows and the campfires.
      { depth: 0.55, rate: 0.35, flicker: 0.75, along: [90, 60], tint: [1, 0.55, 0.2] }
    ]
  },
  valthorian: {
    hair: 12,
    cloth: 10,
    curl: 3.2,
    flags: true,
    wind: [0.99, -0.08],
    cloud: [50, 0.11],
    glows: [
      // The fissures in his armour, breathing out from the breastbone.
      { depth: 0.85, base: -0.1, rate: 0.23, sharp: 2, outward: { x: 1208, y: 590, every: 620 }, tint: [1, 0.16, 0.04] },
      // The runes wake one after another, hilt to point.
      { depth: 1.1, base: -0.12, rate: 0.2, sharp: 5, along: [-1050, 120], tint: [1, 0.34, 0.08] },
      // The eye, and the sun burning low.
      { depth: 0.6, rate: 0.17, flicker: 0.4, tint: [1, 0.22, 0.05] }
    ]
  },
  seralyth: {
    curl: 7,
    aurora: true,
    wind: [-0.96, 0.28],
    cloud: [34, 0.042],
    fire: [26, 0.42],
    glows: [
      // Curtains of aurora.
      { depth: 0.5, base: -0.1, rate: 0.06, sharp: 1.6, along: [330, 120], tint: [0.12, 0.95, 0.3] },
      // Frost pouring from the jaws.
      { depth: 0.75, rate: 0.36, sharp: 2.4, outward: { x: 1254, y: 362, every: 400 }, tint: [0.35, 0.68, 1] },
      // Lit windows, stars, and gold on the river.
      { depth: 0.42, base: 0.04, rate: 0.085, flicker: 0.1, along: [170, 90], tint: [1, 0.62, 0.22] }
    ]
  },
  // One slow breeze moves all of it.
  elowen: {
    curl: 10,
    cloth: 5,
    layered: true,
    roots: [1500, 250, 1190, 650],
    wind: [0.98, -0.2],
    cloud: [30, 0.1],
    fire: [20, 0.24],
    glows: [
      // The leaf of flame breathes, and its light on her hand with it.
      { depth: 0.2, base: -0.04, rate: 0.16, flicker: 0.14, tint: [1, 0.6, 0.12] },
      // The same breath runs out along the wisps.
      { depth: 0.24, rate: 0.16, sharp: 1.6, outward: { x: 1058, y: 350, every: 430 }, tint: [1, 0.66, 0.2] },
      // Sun on the stream.
      { depth: 0.5, base: -0.05, rate: 0.3, flicker: 0.45, along: [110, 46], tint: [0.9, 0.75, 0.35] }
    ],
    floaters: [
      { x: 1021, y: 199, long: 27, wide: 30, angle: -0.35, bob: 6, rock: 0.07, every: 6.4 },
      { x: 1141, y: 168, long: 25, wide: 27, angle: 0.3, bob: 6, rock: 0.07, every: 7.6 }
    ]
  },
  xalith: {
    hair: 12,
    curl: 5,
    wind: [0.97, -0.24],
    cloud: [44, 0.1],
    fire: [30, 0.5],
    glows: [
      // The heart beats, and it runs out through the cracks.
      { depth: 0.72, base: -0.1, rate: 0.42, sharp: 3, outward: { x: 1476, y: 492, every: 520 }, tint: [1, 0.22, 0.62] },
      // The veins in the arm, and the fire that feeds them.
      { depth: 0.8, rate: 0.3, sharp: 2, outward: { x: 1476, y: 492, every: 560 }, tint: [0.05, 0.75, 0.95] },
      // The eyes, the portal, and light through the mane.
      { depth: 0.55, rate: 0.16, flicker: 0.3, along: [520, -160], tint: [0.8, 0.4, 1] }
    ],
    floaters: [
      { x: 838, y: 246, long: 158, wide: 66, angle: 1.02, bob: 9, rock: 0.016, every: 9 },
      { x: 969, y: 361, long: 76, wide: 38, angle: -0.96, bob: 8, rock: 0.035, every: 7.3 },
      { x: 714, y: 318, long: 52, wide: 28, angle: -1.2, bob: 8, rock: 0.05, every: 6.4 },
      { x: 952, y: 270, long: 32, wide: 18, angle: 1.4, bob: 7, rock: 0.07, every: 5.6 },
      { x: 855, y: 369, long: 17, wide: 10, angle: -1.2, bob: 6, rock: 0.1, every: 4.8 },
      { x: 1005, y: 420, long: 19, wide: 11, angle: 1.5, bob: 6, rock: 0.1, every: 5.3 },
      { x: 776, y: 618, long: 34, wide: 18, angle: 0.85, bob: 7, rock: 0.05, every: 8 },
      { x: 423, y: 648, long: 22, wide: 13, angle: -0.9, bob: 5, rock: 0.05, every: 7 }
    ]
  }
};
