// Light on a card's frame, worked out the way light behaves. A lamp hangs over
// the card and follows the pointer. Each part of the frame has its own facing
// and its own colour (scripts/make-card-relief.mjs finds both from the printed
// card), and reflects the lamp in that colour: a leaf glints green, a gold rail
// gold, a ruby red. The painting and the text boxes are paper, and stay as
// printed but for a faint warmth where the lamp is.
import { asset } from '../data/asset';
import { affinityOf, layerOver, CARD_H, CARD_W } from './card';

const VERTEX = `#version 300 es
in vec2 at;
out vec2 uv;
void main() { uv = vec2(at.x * .5 + .5, .5 - at.y * .5); gl_Position = vec4(at, 0., 1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform sampler2D face;
uniform sampler2D relief;
uniform vec3 lamp;   // over the card, in card widths; z is its height
uniform vec2 lean;   // the card's tilt about x and y, in radians
uniform float power;

const float PI = 3.14159265;
vec3 linear(vec3 c) { return pow(c, vec3(2.2)); }

// How much light a surface this rough sends toward the eye (GGX).
float gloss(vec3 n, vec3 h, float rough) {
  float a = rough * rough;
  float d = max(dot(n, h), 0.);
  float k = d * d * (a * a - 1.) + 1.;
  return a * a / (PI * k * k);
}

// The room the metal reflects: a tall window, a hearth low to one side, and dark between.
vec3 room(vec3 r) {
  float window = exp(-pow((r.x + r.y * .22 - .30) / .10, 2.)) * smoothstep(.9, .1, abs(r.y));
  float pane = exp(-pow((r.x + r.y * .22 - .52) / .05, 2.)) * smoothstep(.8, .1, abs(r.y + .1));
  float hearth = exp(-pow((r.x + .62) / .26, 2.) - pow((r.y - .42) / .34, 2.));
  return vec3(1., .97, .9) * (window + pane * .5) + vec3(1., .62, .34) * hearth * .55;
}

void main() {
  vec4 print = texture(face, uv);
  vec3 map = texture(relief, uv).rgb;
  float metal = map.b;
  vec2 at = vec2(uv.x, uv.y * ${(CARD_H / CARD_W).toFixed(4)});

  vec3 n = vec3(map.rg * 2. - 1.00392, 0.);
  n.xy *= metal;
  n.z = sqrt(max(1. - dot(n.xy, n.xy), .04));
  // Tilting the card turns everything on it.
  vec2 s = sin(lean), c = cos(lean);
  n = vec3(n.x * c.y + n.z * s.y, n.y, n.z * c.y - n.x * s.y);
  n = normalize(vec3(n.x, n.y * c.x - n.z * s.x, n.z * c.x + n.y * s.x));

  vec3 eye = normalize(vec3(vec2(.5, ${(CARD_H / CARD_W / 2).toFixed(4)}) - at, 2.6));
  vec3 ray = lamp - vec3(at, 0.);
  float far = dot(ray, ray);
  vec3 l = ray / sqrt(far);
  vec3 h = normalize(l + eye);
  float reach = 1. / (1. + far * far * 9. + far * 1.6);
  float facing = max(dot(n, l), 0.);

  vec3 own = linear(print.rgb);
  // The colour a reflection takes from here: this spot's own hue, at full strength,
  // with a little thrown onto it by what's around it.
  vec3 near = linear(textureLod(face, uv, 4.5).rgb);
  vec3 hue = own + near * .2 + .006;
  float bright = max(hue.r, max(hue.g, hue.b));
  vec3 tint = pow(hue / bright, vec3(1.25));
  // Dark iron gives back less than gold.
  float give = .22 + .78 * smoothstep(.0, .40, bright);

  float sharp = gloss(n, h, .30) * .26 + gloss(n, h, .55) * .22;
  float rim = pow(1. - max(dot(n, eye), 0.), 4.);
  vec3 mirrored = reflect(-eye, n);
  vec3 spec = tint * give * (sharp * facing * reach * 2.6 * power + room(mirrored) * (.16 + rim * .3) * min(power, 1.));
  vec3 body = own * facing * reach * .7 * power;

  vec3 add = 1. - exp(-(spec + body));
  // Highlights run toward white only at their very brightest, as they do to the eye.
  // Pale enamel is near white already: the lamp only models it, or the emblem on it would wash out.
  add *= 1. - .82 * smoothstep(.10, .55, dot(own, vec3(.3, .6, .1)));
  add += vec3(1., .97, .92) * smoothstep(.70, 1., max(add.r, max(add.g, add.b))) * .4;

  // The side of the relief turned from the lamp falls into shade, and so does what it doesn't reach.
  float shade = metal * min(power, 1.) * (.16 + .34 * (1. - smoothstep(.1, .8, facing))) * (1. - .45 * reach);
  // The paper takes a breath of the lamp's warmth.
  vec3 paper = own * vec3(1., .88, .7) * reach * reach * .10 * power;

  // Light adds up in linear light: work out how bright this spot ends, and add the difference.
  vec3 under = own * pow(1. - shade, 2.2);
  vec3 total = pow(clamp(under + mix(paper, add, metal), 0., 1.), vec3(1. / 2.2));
  vec3 lit = max(total - print.rgb * (1. - shade), 0.);
  result = vec4(lit, clamp(shade, 0., .6)) * print.a;
}`;

export interface CardLight {
  /** Where the lamp should go, as shares of the card (0 to 1, from its top left). None: it drifts by itself. */
  point(to: { x: number; y: number } | null): void;
  /** Flares the lamp for a moment. */
  flare(): void;
  stop(): void;
}

export interface LightOptions {
  /** Told how far the card leans, in degrees about x and y, each frame. */
  onLean?: (x: number, y: number) => void;
  /** Light it once and leave it, for someone who prefers no motion. */
  still?: boolean;
  strength?: number;
}

/** Lights the card in `face`. Without WebGL 2 the card simply stays as printed. */
export function lightCard(face: HTMLElement, id: string, ascended: boolean, options: LightOptions = {}): CardLight {
  const { onLean, still = false, strength = 1 } = options;
  const none: CardLight = { point() {}, flare() {}, stop() {} };
  const layer = layerOver(face);
  const canvas = document.createElement('canvas');
  canvas.className = 'card-light';
  layer.append(canvas);
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) {
    layer.remove();
    return none;
  }

  const program = gl.createProgram();
  for (const [type, code] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Card light:', gl.getProgramInfoLog(program));
    layer.remove();
    return none;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'at');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const [uLamp, uLean, uPower] = ['lamp', 'lean', 'power'].map(uniform);

  const load = async (unit: number, name: string, file: string) => {
    const img = new Image();
    img.src = asset('cards', file);
    await img.decode();
    if (stopped) return;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniform(name), unit);
  };

  let stopped = false;
  let frame = 0;
  let last = 0;
  let time = 0;
  let wish: { x: number; y: number } | null = null;
  let flared = 0;
  /** How far the light has come up, so it never pops on. */
  let up = still ? 1 : 0;
  const now = { x: 0.2, y: 0.12, z: 0.42, leanX: 0, leanY: 0 };

  const draw = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.min(CARD_W, Math.round(canvas.clientWidth * ratio));
    const h = Math.round((w * CARD_H) / CARD_W);
    if (w && (canvas.width !== w || canvas.height !== h)) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform3f(uLamp, now.x, (now.y * CARD_H) / CARD_W, now.z);
    gl.uniform2f(uLean, (now.leanX * Math.PI) / 180, (now.leanY * Math.PI) / 180);
    gl.uniform1f(uPower, strength * up * (1 + flared * 2.2));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const step = (t: number) => {
    if (stopped) return;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t;
    time += dt;
    up = Math.min(1, up + dt * 1.6);
    flared *= Math.exp(-dt * 3.4);
    // Left alone, the lamp swings slowly over the card and the card sways under it.
    const to = wish ?? { x: 0.5 + 0.42 * Math.sin(time * 0.62 - 0.9), y: 0.4 + 0.38 * Math.sin(time * 0.41 + 2.4) };
    const lean = wish ? 1 : 0.45;
    const ease = 1 - Math.exp(-dt * (wish ? 11 : 2.2));
    now.x += (to.x - now.x) * ease;
    now.y += (to.y - now.y) * ease;
    now.leanX += ((0.5 - to.y) * 15 * lean - now.leanX) * ease;
    now.leanY += ((to.x - 0.5) * 21 * lean - now.leanY) * ease;
    onLean?.(now.leanX, now.leanY);
    draw();
    frame = requestAnimationFrame(step);
  };

  Promise.all([load(0, 'face', `${id}${ascended ? '-ascended' : ''}.webp`), load(1, 'relief', `relief-${affinityOf(id).id}${ascended ? '-ascended' : ''}.webp`)]).then(
    () => {
      if (stopped) return;
      if (still) draw();
      else frame = requestAnimationFrame(step);
    },
    () => layer.remove(),
  );

  return {
    point: (to) => (wish = to),
    flare: () => (flared = 1),
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      layer.remove();
    },
  };
}
