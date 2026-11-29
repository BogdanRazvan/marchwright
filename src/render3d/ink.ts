/**
 * Ink rendering (spec 0017): the shared GLSL that turns smooth 3D light into a hand inked,
 * gothic look. Light falls in flat bands, the darkest band is near black ink, the darker bands
 * carry hatching, and the finished frame is muted, framed dark and laid on old paper.
 *
 * Hatching is fixed to the surface it is drawn on (a figure's own space, or the world for the
 * arena), so it never swims, and it fades out where its lines would be thinner than a pixel.
 */
import { Mesh, MeshStandardMaterial, Vector2, type Material, type Object3D } from 'three';

/** Every tunable number of the look. Light ratios are lit colour over the surface's own colour. */
export const INK = {
  /** Light ratio below which a surface is in ink shadow, and below which it is mid tone. */
  dark: 0.2,
  mid: 1.6,
  /**
   * The light ratio each band is flattened to. Light ratios are rarely above about 1.6 (three's
   * lights are not scaled by pi), so the light band is the key light's full side, torches and
   * highlights; most of a figure sits in the hatched mid band, as in a pen drawing.
   */
  shadowLevel: 0.16,
  midLevel: 0.72,
  lightLevel: 1.75,
  /** How far toward the bands the light goes (1 = fully flat). */
  flatten: 0.85,
  /** Hatch lines per model unit (a figure is about 2.4 units tall) and per world cell (arena). */
  figureHatch: 7,
  worldHatch: 9,
  /** Width of a hatch line, as a share of its period, and how dark it inks. */
  hatchWidth: 0.22,
  hatchStrength: 0.62,
  /** Ink colour: a warm, burnt black. */
  ink: [0.035, 0.025, 0.02] as const,
  /** Arena surfaces are inked a little lighter than the figures, so units stand off the floor. */
  worldFlatten: 0.7,
  worldHatchStrength: 0.45,
} as const;

const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${n}`);

/** GLSL functions: `mwLum`, `mwInkBand`, `mwHatch`, `mwInk`. Needs derivatives (WebGL 2). */
export const INK_GLSL = `
float mwLum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
// A light ratio flattened to three bands with narrow soft edges (no stair stepping).
float mwInkBand(float r) {
  float a = smoothstep(${f(INK.dark)} - 0.05, ${f(INK.dark)} + 0.05, r);
  float b = smoothstep(${f(INK.mid)} - 0.08, ${f(INK.mid)} + 0.08, r);
  return mix(mix(${f(INK.shadowLevel)}, ${f(INK.midLevel)}, a), ${f(INK.lightLevel)}, b);
}
// Antialiased lines, one per unit of t, faded out where the period gets below a few pixels.
float mwLines(float t) {
  float w = fwidth(t);
  float d = abs(fract(t) - 0.5) * 2.0;
  float line = 1.0 - smoothstep(${f(INK.hatchWidth)} - w, ${f(INK.hatchWidth)} + w, d);
  return line * (1.0 - smoothstep(0.3, 0.55, w));
}
// Hatching for light ratio r at surface point p (already scaled to lines per unit): one set of
// lines in the mid band (midOn 1; the floor keeps its mid tones clean), crossed toward the shadow.
float mwHatch(vec3 p, float r, float midOn) {
  float h1 = mwLines(dot(p, vec3(0.62, 1.0, 0.31)));
  float h2 = mwLines(dot(p, vec3(-0.62, 1.0, -0.31)) + 0.5);
  float midT = 1.0 - smoothstep(${f(INK.mid)} - 0.15, ${f(INK.mid)} + 0.05, r);
  float darkT = 1.0 - smoothstep(${f(INK.dark)} - 0.05, ${f(INK.dark)} + 0.2, r);
  return max(h1 * midT * midOn, h2 * darkT);
}
// Ink a lit colour: flatten its light into bands, then hatch. albedo: the surface's own colour.
vec3 mwInk(vec3 lit, vec3 albedo, vec3 p, float flatten, float hatchStrength, float midOn) {
  float r = mwLum(lit) / max(mwLum(albedo), 0.02);
  vec3 banded = lit * clamp(mwInkBand(r) / max(r, 0.001), 0.0, 3.0);
  vec3 c = mix(lit, banded, flatten);
  return mix(c, vec3(${f(INK.ink[0])}, ${f(INK.ink[1])}, ${f(INK.ink[2])}), mwHatch(p, r, midOn) * hatchStrength);
}
`;

/** One find and replace on a shader, failing loudly if three.js renamed the chunk. */
function swap(src: string, find: string, put: string, what: string): string {
  if (!src.includes(find)) {
    inkMisses.push(`${what}: ${find}`);
    return src;
  }
  return src.replace(find, put);
}

/** Chunks an ink patch looked for and did not find (a three.js upgrade renamed one). */
export const inkMisses: string[] = [];

/**
 * Patch a MeshStandardMaterial program of the arena: ink bands and hatching fixed in the world.
 * Runs on top of any other patch the material already has.
 */
export function patchWorldInk(shader: { vertexShader: string; fragmentShader: string }): void {
  shader.vertexShader = swap(
    swap(shader.vertexShader, 'void main() {', 'varying vec3 vMwWorld;\nvoid main() {', 'world ink vertex'),
    '#include <project_vertex>',
    '#include <project_vertex>\nvMwWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
    'world ink vertex',
  );
  shader.fragmentShader = swap(
    swap(
      shader.fragmentShader,
      'void main() {',
      `varying vec3 vMwWorld;\nuniform float mwHatchOn;\nuniform float mwFloorMask;\n${INK_GLSL}\nvoid main() {`,
      'world ink fragment',
    ),
    '#include <tonemapping_fragment>',
    // The pixel look (spec 0025) turns the hatching off, and writes alpha 0 so the floor is never
    // taken for a figure by its outline pass.
    `gl_FragColor.rgb = mwInk(gl_FragColor.rgb, diffuseColor.rgb, vMwWorld * ${f(INK.worldHatch)}, ${f(INK.worldFlatten)}, ${f(INK.worldHatchStrength)} * mwHatchOn, 0.0);
    gl_FragColor.a *= 1.0 - mwFloorMask;
    #include <tonemapping_fragment>`,
    'world ink fragment',
  );
}

/** Materials already inked (not a userData flag: `Material.clone` copies userData, not the patch). */
const inked = new WeakSet<Material>();

/**
 * Per view switches on the inked world: hatching on (1) or off (0), and the floor mask (1 = write
 * alpha 0, for the pixel look's outlines). One object per battle view, so views never share them.
 */
export interface WorldLook {
  readonly hatch: { value: number };
  readonly floorMask: { value: number };
}

export function createWorldLook(): WorldLook {
  return { hatch: { value: 1 }, floorMask: { value: 0 } };
}

/** Ink every standard material under `root` (the arena), once each. */
export function inkArena(root: Object3D, look: WorldLook = createWorldLook()): void {
  const done = new Set<Material>();
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    for (const m of Array.isArray(o.material) ? (o.material as Material[]) : [o.material as Material]) {
      if (done.has(m) || !(m instanceof MeshStandardMaterial)) continue;
      done.add(m);
      if (inked.has(m)) continue;
      inked.add(m);
      const before = m.onBeforeCompile.bind(m);
      m.onBeforeCompile = (shader, renderer) => {
        before(shader, renderer);
        shader.uniforms.mwHatchOn = look.hatch;
        shader.uniforms.mwFloorMask = look.floorMask;
        patchWorldInk(shader);
      };
      const key = m.customProgramCacheKey.bind(m);
      m.customProgramCacheKey = () => `${key()}|mw-ink-world`;
      m.needsUpdate = true;
    }
  });
}

/**
 * Floor pieces that are not inked (the lineup bench): only the pixel look's floor mask, so the
 * outline pass never takes them for figures. Their ink look is unchanged.
 */
export function maskFloor(root: Object3D, look: WorldLook): void {
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    for (const m of Array.isArray(o.material) ? (o.material as Material[]) : [o.material as Material]) {
      if (!(m instanceof MeshStandardMaterial) || inked.has(m)) continue;
      inked.add(m);
      const before = m.onBeforeCompile.bind(m);
      m.onBeforeCompile = (shader, renderer) => {
        before(shader, renderer);
        shader.uniforms.mwFloorMask = look.floorMask;
        shader.fragmentShader = swap(
          swap(
            shader.fragmentShader,
            'void main() {',
            'uniform float mwFloorMask;\nvoid main() {',
            'floor mask',
          ),
          '#include <tonemapping_fragment>',
          'gl_FragColor.a *= 1.0 - mwFloorMask;\n#include <tonemapping_fragment>',
          'floor mask',
        );
      };
      const key = m.customProgramCacheKey.bind(m);
      m.customProgramCacheKey = () => `${key()}|mw-floor-mask`;
      m.needsUpdate = true;
    }
  });
}

/**
 * The finishing grade (after tone mapping, in display colour): colour muted except blood reds and
 * candle ambers, deep warm blacks, parchment highlights, a contrast curve, a heavy oval vignette
 * and a fixed paper grain.
 */
export const InkGradeShader = {
  name: 'InkGradeShader',
  uniforms: {
    tDiffuse: { value: null },
    uRes: { value: new Vector2(1600, 900) },
    /** Paper grain on (1) or off (0), and how much of the vignette is kept (1 = all). */
    uGrain: { value: 1 },
    uVignette: { value: 1 },
  },
  vertexShader: `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
uniform sampler2D tDiffuse;
uniform vec2 uRes;
uniform float uGrain;
uniform float uVignette;
varying vec2 vUv;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 u = fract(p); u = u * u * (3.0 - 2.0 * u);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
}
void main() {
  vec4 src = texture2D(tDiffuse, vUv);
  vec3 c = src.rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  // Blood reds and candle ambers keep their colour, and so do bright, saturated pixels (spells,
  // hit glows, damage colours); everything else is muted toward grey.
  float mx = max(c.r, max(c.g, c.b));
  float vivid = clamp((mx - min(c.r, min(c.g, c.b))) * mx * 2.5, 0.0, 1.0);
  float keep = max(clamp((c.r - max(c.g, c.b)) * 3.0, 0.0, 1.0), vivid);
  c = mix(vec3(l), c, mix(0.5, 0.95, keep));
  // Contrast: a gentle S curve, then the range mapped from burnt black to parchment.
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.55);
  c = mix(vec3(0.03, 0.022, 0.018), vec3(1.0, 0.94, 0.82), c);
  // A heavy oval vignette: the fight sits in a pool of light (the board's outer columns stay readable).
  vec2 q = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  float v = smoothstep(1.0, 0.3, length(q * vec2(0.82, 1.0)));
  c *= mix(1.0, mix(0.12, 1.0, max(v, vivid * 0.6)), uVignette);
  // Old paper: fixed grain and faint long fibres (fixed, so the frame never flickers).
  vec2 px = vUv * uRes;
  float grain = h21(floor(px)) - 0.5;
  float fibre = vnoise(px * vec2(0.012, 0.18)) - 0.5;
  c *= 1.0 + (grain * 0.07 + fibre * 0.05) * uGrain;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), src.a);
}`,
};
