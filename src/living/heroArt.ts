// The hero's paintings, alive. A canvas lies exactly over the painting on show
// and redraws it every frame with its own pixels: hair and cloth swing, cloud
// and water and fire run along their painted strokes, and what's lit glows.
// With everything at rest it's the same picture, so it comes and goes unseen.
// Without WebGL 2 the paintings simply stay as painted.
import { asset } from '../data/asset';
import { HERO_SCENES, type HeroScene } from './heroScenes';

const W = 1881;
const H = 836;
const MAPS = ['flow', 'sway', 'light', 'still'] as const;
/** For a painting whose hair and cloth are a layer of their own: where they are, and the painting without them. */
const LAYERS = ['matte', 'behind'] as const;
const FLOATERS = 8;

const VERTEX = `#version 300 es
in vec2 at;
out vec2 uv;
void main() { uv = vec2(at.x * .5 + .5, .5 - at.y * .5); gl_Position = vec4(at, 0., 1.); }`;

const FRAGMENT = `#version 300 es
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

export interface HeroArt {
  /** The painting on show now. */
  show(lord: string): void;
  /** Moves while this is so. */
  move(on: boolean): void;
}

/** `host` holds the paintings; `picture` finds one. */
export function liveHero(host: HTMLElement, picture: (lord: string) => HTMLImageElement): HeroArt | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'panorama living';
  canvas.width = W;
  canvas.height = H;
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  function build(): boolean {
    const program = gl!.createProgram();
    for (const [type, code] of [
      [gl!.VERTEX_SHADER, VERTEX],
      [gl!.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl!.createShader(type)!;
      gl!.shaderSource(shader, code);
      gl!.compileShader(shader);
      gl!.attachShader(program, shader);
    }
    gl!.linkProgram(program);
    if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) {
      if (!gl!.isContextLost()) console.error('Hero art:', gl!.getProgramInfoLog(program), ...gl!.getAttachedShaders(program)!.map((s) => gl!.getShaderInfoLog(s)));
      return false;
    }
    gl!.useProgram(program);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, gl!.createBuffer());
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl!.STATIC_DRAW);
    const at = gl!.getAttribLocation(program, 'at');
    gl!.enableVertexAttribArray(at);
    gl!.vertexAttribPointer(at, 2, gl!.FLOAT, false, 0, 0);
    uniforms = {};
    for (const name of ['time', 'wake', 'swing', 'wind', 'roots', 'drift', 'pulseA', 'pulseB', 'pulseC', 'tint', 'floaters', 'floatA', 'floatB', 'floatC', 'layered']) uniforms[name] = gl!.getUniformLocation(program, name);
    ['art', 'flowMap', 'swayMap', 'lightMap', 'stillMap', 'matte', 'behind'].forEach((name, unit) => gl!.uniform1i(gl!.getUniformLocation(program, name), unit));
    return true;
  }
  if (!build()) return null;

  let textures: WebGLTexture[] = [];
  function upload(images: TexImageSource[]) {
    textures.forEach((t) => gl!.deleteTexture(t));
    textures = images.map((image, unit) => {
      const texture = gl!.createTexture()!;
      gl!.activeTexture(gl!.TEXTURE0 + unit);
      gl!.bindTexture(gl!.TEXTURE_2D, texture);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, image);
      for (const side of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) gl!.texParameteri(gl!.TEXTURE_2D, side, gl!.CLAMP_TO_EDGE);
      const soft = !unit || unit === 6;
      if (soft) gl!.generateMipmap(gl!.TEXTURE_2D);
      // Level 0 only, unless the shader asks for a softer one by name.
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, soft ? gl!.LINEAR_MIPMAP_LINEAR : gl!.LINEAR);
      return texture;
    });
  }

  function set(scene: HeroScene) {
    const l = Math.hypot(...scene.wind);
    gl!.uniform4f(uniforms.swing, scene.hair ?? 0, scene.cloth ?? 0, scene.curl ?? 0, scene.aurora ? 2 : scene.flags ? 1 : 0);
    gl!.uniform1i(uniforms.layered, scene.layered ? 1 : 0);
    gl!.uniform2f(uniforms.wind, scene.wind[0] / l, scene.wind[1] / l);
    gl!.uniform4f(uniforms.roots, ...(scene.roots ?? ([0, 0, 0, 0] as const)));
    gl!.uniform4f(uniforms.drift, ...scene.cloud, ...(scene.fire ?? ([0, 0] as [number, number])));
    const g = scene.glows;
    gl!.uniform4fv(uniforms.pulseA, g.flatMap((v) => [v.depth, v.base ?? 0, v.rate, v.sharp ?? 1]));
    // A wave every n pixels along a direction: direction over n squared.
    gl!.uniform4fv(uniforms.pulseB, g.flatMap(({ along: a, outward, flicker = 0 }) => {
      const n = a ? a[0] ** 2 + a[1] ** 2 : 1;
      return [a ? a[0] / n : 0, a ? a[1] / n : 0, outward ? 1 / outward.every : 0, flicker];
    }));
    gl!.uniform2fv(uniforms.pulseC, g.flatMap(({ outward }) => [outward?.x ?? 0, outward?.y ?? 0]));
    gl!.uniform3fv(uniforms.tint, g.flatMap((v) => v.tint));
    const f = scene.floaters ?? [];
    gl!.uniform1i(uniforms.floaters, f.length);
    if (f.length) {
      gl!.uniform4fv(uniforms.floatA, f.flatMap((v) => [v.x, v.y, v.long, v.wide]));
      gl!.uniform4fv(uniforms.floatB, f.flatMap((v) => [v.angle ?? 0, v.bob ?? 0, v.rock ?? 0, 1 / v.every]));
      gl!.uniform1fv(uniforms.floatC, f.map((v) => v.flap ?? 0));
    }
  }

  /** Each painting's maps, kept once fetched. */
  const maps = new Map<string, Promise<HTMLImageElement[]>>();
  function fetchMaps(lord: string) {
    let all = maps.get(lord);
    if (!all) {
      all = Promise.all(
        [...MAPS, ...(HERO_SCENES[lord].layered ? LAYERS : [])].map(async (name) => {
          const image = new Image();
          image.src = asset('art', `motion/${lord}-${name}.webp`);
          await image.decode();
          return image;
        }),
      );
      maps.set(lord, all);
      all.catch(() => maps.delete(lord));
    }
    return all;
  }

  let lord = '';
  let ready = '';
  let bringing = '';
  let moving = false;
  let frame = 0;
  let last = 0;
  let time = 0;
  /** How far everything has woken, 0 (the painting as painted) to 1. */
  let wake = 0;
  let scale = 1;
  let slow = 0;

  /** Draws only the part of the painting the hero shows, at no more than the screen's detail. */
  function fit() {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    const cover = Math.max(box.width / W, box.height / H);
    const ratio = Math.min(1, cover * Math.min(window.devicePixelRatio || 1, 2)) * scale;
    const w = Math.round(W * ratio);
    const h = Math.round(H * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const [px, py] = getComputedStyle(canvas).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    const across = Math.min(1, box.width / (W * cover));
    const down = Math.min(1, box.height / (H * cover));
    gl!.viewport(0, 0, w, h);
    gl!.enable(gl!.SCISSOR_TEST);
    gl!.scissor(Math.floor((1 - across) * px * w) - 1, Math.floor((1 - down) * (1 - py) * h) - 1, Math.ceil(across * w) + 3, Math.ceil(down * h) + 3);
  }

  function draw() {
    gl!.uniform1f(uniforms.time, time);
    gl!.uniform1f(uniforms.wake, wake * wake * (3 - 2 * wake));
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
  }
  function step(now: number) {
    frame = 0;
    if (!moving || ready !== lord || gl!.isContextLost()) return;
    const gap = last ? now - last : 16;
    // A fast screen gains nothing from more than about 80 pictures a second but heat.
    if (gap < 11) {
      frame = requestAnimationFrame(step);
      return;
    }
    last = now;
    const dt = Math.min(0.05, gap / 1000);
    time += dt;
    wake = Math.min(1, wake + dt / 1.6);
    draw();
    // A computer that can't keep up gets a slightly softer picture rather than a choppy one.
    if (gap > 24 && gap < 200) slow += 1;
    else slow = Math.max(0, slow - 0.5);
    if (slow > 45 && scale > 0.5) {
      scale *= 0.8;
      slow = 0;
      fit();
    }
    frame = requestAnimationFrame(step);
  }
  function run() {
    last = 0;
    if (!frame && moving && ready === lord) frame = requestAnimationFrame(step);
  }

  async function bring(next: string) {
    if (bringing === next) return;
    bringing = next;
    const still = picture(next);
    try {
      const [all] = await Promise.all([fetchMaps(next), still.decode()]);
      // Let the paintings finish crossing before taking over from the new one.
      await new Promise((done) => setTimeout(done, ready ? 900 : 0));
      if (lord !== next || gl!.isContextLost()) return;
      upload([still, ...all]);
      set(HERO_SCENES[next]);
      wake = 0;
      canvas.dataset.lord = next;
      fit();
      draw();
      ready = next;
      // Its box can change with the painting (the fifth has its own).
      canvas.classList.add('active');
      run();
    } catch {
      // The painting itself is still there.
    } finally {
      if (bringing === next) bringing = '';
    }
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    canvas.classList.remove('active');
    ready = '';
  });
  canvas.addEventListener('webglcontextrestored', () => {
    textures = [];
    if (build() && lord) bring(lord);
  });
  new ResizeObserver(() => {
    if (ready !== lord || !ready) return;
    fit();
    draw();
  }).observe(host);
  host.append(canvas);

  return {
    show(next) {
      if (lord === next) return;
      lord = next;
      // Fades out with the painting it lies on.
      canvas.classList.remove('active');
      if (moving) bring(next);
    },
    move(on) {
      moving = on;
      if (!on || !lord) return;
      if (ready === lord) run();
      else bring(lord);
    },
  };
}
