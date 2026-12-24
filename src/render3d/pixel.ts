/**
 * The pixel look (spec 0025): the battlefield drawn at low resolution, outlined, mapped to a 32
 * colour palette with a light ordered dither, and scaled up with hard edges. Zoom changes the pixel
 * size (spec 0026), so one world unit is always the same number of scene pixels and pixel sprites
 * are drawn 1 to 1. This file holds the tuning, the pure helpers (sizes, zoom levels, camera
 * snapping, palette maths) and the shaders.
 */
import { Vector2, Vector3 } from 'three';
import { InkGradeShader } from './ink';
import { TEAM_COLOR } from './types';

export const PIXEL = {
  /**
   * World units per scene pixel across the camera plane: 55 scene pixels per world unit (a board cell),
   * the grid the camera snaps to and the zoom levels are counted in.
   */
  worldPerPixel: 1 / 55,
  /**
   * World units per sprite pixel: characters and the shots drawn in their scale stand at 0.855 of the
   * scene grid, so a 44 pixel sprite is about 0.68 of a cell tall and the board has room around it.
   */
  worldPerSpritePixel: 0.855 / 55,
  /** Zoom levels: whole number scales from this many below to this many above the default. */
  zoomBelow: 1,
  zoomAbove: 3,
  /**
   * The palette, as sRGB hex. Entry 0 is the outline ink. The two team colours are members, so team
   * tints survive the mapping.
   */
  palette: [
    '#0b0806', // 0 outline ink
    '#1a120d', // burnt black
    '#2a1d15',
    '#3d2b1f', // dark brown
    '#574030',
    '#7a5a40', // leather
    '#a07a52',
    '#c9a36e', // dark parchment
    '#e8d2a6', // parchment
    '#fff2d8', // highlight
    '#2b2826', // warm greys
    '#4a4541',
    '#6e6760',
    '#9a9188',
    '#5a1414', // dark blood
    '#8e2420', // blood
    TEAM_COLOR.enemy,
    '#e8893a', // candle orange
    '#f2b84b', // amber
    '#ffe08a', // pale gold
    '#1c2a38', // night blue
    '#2f4760', // dark steel
    TEAM_COLOR.player,
    '#a9c8e6', // pale steel
    '#24301c', // dark moss
    '#44562e', // moss
    '#7a8a48', // olive
    '#b08a6a', // skin
    '#d8b090', // light skin
    '#6a3a5a', // plum
    '#9a6ad0', // violet (spells)
    '#5ad0c0', // teal (frost, spells)
  ],
  /** Dither strength, as a share of one palette step (`paletteStep`, in sRGB units). */
  ditherStrength: 0.35,
  paletteStep: 0.16,
  /** Inner crease threshold, in scene pixels of world size (so every zoom step behaves alike). */
  creaseDepth: 0.9,
  /** Palette entry the inner creases are drawn in. */
  creaseColour: 2,
  /** Bloom at the low resolution: strength, radius and threshold (the removed ink look used 0.28, 0.45, 0.92). */
  bloomStrength: 0.35,
  bloomRadius: 0.2,
  bloomThreshold: 0.92,
  /** How much of the ink grade's vignette is kept (1 = all; a full vignette bands into big steps). */
  vignette: 0.24,
  /** Wheel delta that makes one zoom level (adds up, so trackpads don't skip steps). */
  wheelPerStep: 100,
  /** Orthographic camera near and far planes (the camera sits at most about 50 units out). */
  near: 1,
  far: 60,
} as const;

/** The low resolution image for a drawing buffer at scale `k`: the last column and row may be cut short. */
export function lowResSize(bufferWidth: number, bufferHeight: number, k: number): { w: number; h: number } {
  return { w: Math.max(1, Math.ceil(bufferWidth / k)), h: Math.max(1, Math.ceil(bufferHeight / k)) };
}

/** Half the orthographic view's height that frames the look target like a perspective camera at `distance`. */
export function orthoHalfHeight(distance: number, fovDeg: number): number {
  return distance * Math.tan((fovDeg * Math.PI) / 360);
}

/**
 * The default pixel scale for a drawing buffer `bufferHeight` tall: the whole number scale whose view
 * box height (low resolution rows times `worldPerPixel`) is nearest `viewHeight` (world units, the
 * perspective framing at the home orbit).
 */
export function defaultPixelScale(
  bufferHeight: number,
  viewHeight: number,
  worldPerPixel: number = PIXEL.worldPerPixel,
): number {
  let best = 1;
  let bestD = Infinity;
  for (let k = 1; k <= Math.max(1, bufferHeight); k++) {
    const d = Math.abs(Math.ceil(bufferHeight / k) * worldPerPixel - viewHeight);
    if (d < bestD) {
      bestD = d;
      best = k;
    }
    // Past the target the view only shrinks further.
    if (Math.ceil(bufferHeight / k) * worldPerPixel < viewHeight) break;
  }
  return best;
}

/** The zoom levels around a default scale: one below to three above, never below 1. */
export function pixelLevels(defaultK: number): number[] {
  const out: number[] = [];
  for (let k = Math.max(1, defaultK - PIXEL.zoomBelow); k <= defaultK + PIXEL.zoomAbove; k++) out.push(k);
  return out;
}

/** The level `n` wheel steps from `k` (positive = zoom out = a smaller scale), clamped to `levels`. */
export function stepLevel(levels: readonly number[], k: number, n: number): number {
  const i = levels.indexOf(k);
  const at = i < 0 ? 0 : i;
  return levels[Math.min(levels.length - 1, Math.max(0, at - n))] ?? k;
}

/** `k` clamped into `levels`. */
export function clampLevel(levels: readonly number[], k: number): number {
  const lo = levels[0] ?? k;
  const hi = levels[levels.length - 1] ?? k;
  return Math.min(hi, Math.max(lo, k));
}

/** Adds up wheel delta and gives whole steps out (positive = zoom out). */
export class WheelSteps {
  private acc = 0;
  constructor(private readonly per: number = PIXEL.wheelPerStep) {}
  add(delta: number): number {
    this.acc += delta;
    // "+ 0" turns a negative zero into zero.
    const steps = Math.trunc(this.acc / this.per) + 0;
    this.acc -= steps * this.per;
    return steps;
  }
  reset(): void {
    this.acc = 0;
  }
}

/**
 * Move `pos` within the plane of `right` and `up` (unit vectors) so it sits on a whole multiple of
 * `px` along each, plus `offR` and `offU` pixels (a half pixel when the view is an odd number of
 * pixels wide or tall, so pixel edges, not centres, fall on the grid): everything fixed in the world
 * then lands on the same scene pixels every frame.
 */
export function snapToPixels(
  pos: Vector3,
  right: Vector3,
  up: Vector3,
  px: number,
  offR = 0,
  offU = 0,
): Vector3 {
  if (!(px > 0)) return pos;
  const r = pos.dot(right);
  const u = pos.dot(up);
  pos.addScaledVector(right, (Math.round(r / px - offR) + offR) * px - r);
  pos.addScaledVector(up, (Math.round(u / px - offU) + offU) * px - u);
  return pos;
}

/** `#rrggbb` to sRGB channels in 0..1. */
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** sRGB (0..1) to OKLab, the perceptual space the palette is matched in. */
export function srgbToOklab([r, g, b]: readonly [number, number, number]): [number, number, number] {
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** The palette entry nearest an sRGB colour, by OKLab distance (the same rule the shader uses). */
export function nearestPaletteIndex(
  rgb: readonly [number, number, number],
  palette: readonly string[] = PIXEL.palette,
): number {
  const lab = srgbToOklab(rgb);
  let best = 0;
  let bestD = Infinity;
  palette.forEach((hex, i) => {
    const p = srgbToOklab(hexToRgb(hex));
    const d = (p[0] - lab[0]) ** 2 + (p[1] - lab[1]) ** 2 + (p[2] - lab[2]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

const N = PIXEL.palette.length;

/** Copies one texture through (the scene image into the composer's own buffer). */
export const PixelCopyShader = {
  name: 'PixelCopyShader',
  uniforms: { tSrc: { value: null } },
  vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
uniform sampler2D tSrc;
void main() { gl_FragColor = texelFetch(tSrc, ivec2(gl_FragCoord.xy), 0); }`,
};

/**
 * Silhouettes from the scene's figure mask (its alpha: 3D figures 1, sprites 0.5, floor and sky 0;
 * only 3D figures count here, sprites carry their own outline), inner creases
 * from the second difference of view depth inside the mask. Runs on display (sRGB) colours.
 */
export const PixelOutlineShader = {
  name: 'PixelOutlineShader',
  uniforms: {
    tDiffuse: { value: null },
    tMask: { value: null },
    tDepth: { value: null },
    uNear: { value: PIXEL.near },
    uFar: { value: PIXEL.far },
    uCrease: { value: 0.03 },
    uInk: { value: new Vector3(...hexToRgb(PIXEL.palette[0])) },
    uCreaseColor: { value: new Vector3(...hexToRgb(PIXEL.palette[PIXEL.creaseColour])) },
  },
  vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
#include <packing>
uniform sampler2D tDiffuse;
uniform sampler2D tMask;
uniform sampler2D tDepth;
uniform float uNear;
uniform float uFar;
uniform float uCrease;
uniform vec3 uInk;
uniform vec3 uCreaseColor;
float mwMask(ivec2 p, ivec2 size) {
  if (p.x < 0 || p.y < 0 || p.x >= size.x || p.y >= size.y) return 0.0;
  return texelFetch(tMask, p, 0).a > 0.99 ? 1.0 : 0.0;
}
float mwZ(ivec2 p, ivec2 size) {
  p = clamp(p, ivec2(0), size - 1);
  return orthographicDepthToViewZ(texelFetch(tDepth, p, 0).x, uNear, uFar);
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 size = textureSize(tMask, 0);
  vec4 c = texelFetch(tDiffuse, p, 0);
  ivec2 dx = ivec2(1, 0);
  ivec2 dy = ivec2(0, 1);
  float l = mwMask(p - dx, size), r = mwMask(p + dx, size), d = mwMask(p - dy, size), u = mwMask(p + dy, size);
  if (mwMask(p, size) < 0.5) {
    if (l + r + d + u > 0.0) c.rgb = uInk;
  } else if (l + r + d + u > 3.5) {
    float z = mwZ(p, size);
    float cx = abs(mwZ(p - dx, size) + mwZ(p + dx, size) - 2.0 * z);
    float cy = abs(mwZ(p - dy, size) + mwZ(p + dy, size) - 2.0 * z);
    if (max(cx, cy) > uCrease) c.rgb = uCreaseColor;
  }
  gl_FragColor = vec4(c.rgb, 1.0);
}`,
};

/** A sprite pixel's mark in the scene image's alpha (spec 0026): 3D figures 1, everything else 0. */
export const SPRITE_MASK = 0.5;
/** GLSL: whether a scene alpha marks a sprite pixel. */
const IS_SPRITE = `bool mwSprite(float a) { return a > 0.25 && a < 0.75; }`;

/**
 * Tone mapping for the pixel look, in place of the output pass (spec 0026): ACES and sRGB on the
 * bloomed image, except on sprite pixels, whose colour is taken from the scene image before bloom
 * and only encoded to sRGB (sprites are drawn in their final colours).
 */
export const PixelToneShader = {
  name: 'PixelToneShader',
  uniforms: {
    tDiffuse: { value: null },
    tScene: { value: null },
    toneMappingExposure: { value: 1 },
  },
  vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
precision highp float;
uniform sampler2D tDiffuse;
uniform sampler2D tScene;
uniform float toneMappingExposure;
${IS_SPRITE}
vec3 mwRrtOdt(vec3 v) {
  vec3 a = v * (v + 0.0245786) - 0.000090537;
  vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081;
  return a / b;
}
// three's ACESFilmicToneMapping, kept identical so the 3D scene looks as it did with the output pass.
vec3 mwAces(vec3 c) {
  const mat3 inM = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 outM = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  c *= toneMappingExposure / 0.6;
  c = outM * mwRrtOdt(inM * c);
  return clamp(c, 0.0, 1.0);
}
vec3 mwSrgb(vec3 c) {
  return mix(pow(c, vec3(0.41666)) * 1.055 - vec3(0.055), c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308))));
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 scene = texelFetch(tScene, p, 0);
  vec3 c = mwSprite(scene.a) ? clamp(scene.rgb, 0.0, 1.0) : mwAces(texelFetch(tDiffuse, p, 0).rgb);
  gl_FragColor = vec4(mwSrgb(c), 1.0);
}`,
};

/** The ink grade for the pixel look: the same grade, skipped on sprite pixels (spec 0026). */
export const PixelGradeShader = {
  name: 'PixelGradeShader',
  uniforms: {
    ...InkGradeShader.uniforms,
    tMask: { value: null },
    // The arena's colour grade (spec 0070 J): lift (shadows), gain (highlights), saturation.
    uLift: { value: new Vector3(0, 0, 0) },
    uGain: { value: new Vector3(1, 1, 1) },
    uSat: { value: 1 },
  },
  vertexShader: InkGradeShader.vertexShader,
  fragmentShader: InkGradeShader.fragmentShader
    .replace(
      'uniform sampler2D tDiffuse;',
      `uniform sampler2D tDiffuse;\nuniform sampler2D tMask;\nuniform vec3 uLift;\nuniform vec3 uGain;\nuniform float uSat;\n${IS_SPRITE}`,
    )
    .replace(
      'void main() {',
      `void main() {
  if (mwSprite(texelFetch(tMask, ivec2(gl_FragCoord.xy), 0).a)) {
    gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb, 1.0);
    return;
  }`,
    )
    .replace(
      '  gl_FragColor = vec4(clamp(c, 0.0, 1.0), src.a);',
      `  // The arena's grade, then a one-step dither so the vignette's gradient never bands (spec 0070 J).
  float gl = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(gl), c, uSat);
  c = c * uGain + uLift * (1.0 - c);
  c += (h21(floor(vUv * uRes) + 17.0) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), src.a);`,
    ),
};

/**
 * Contact shadows (spec 0070 J): a light ambient occlusion from the scene's depth alone. Each pixel
 * looks at eight spots around it; spots nearer the camera than it (within a short range) darken it,
 * so walls meet the floor and props stand in their own shade. Orthographic depth is linear, so the
 * comparison is in world units. Sprites pass as drawn.
 */
export const PixelAoShader = {
  name: 'PixelAoShader',
  uniforms: {
    tDiffuse: { value: null },
    tDepth: { value: null },
    tMask: { value: null },
    /** Sample radius in pixels, depth range (near, far) and strength. */
    uRadius: { value: 6 },
    uRange: { value: new Vector2(PIXEL.near, PIXEL.far) },
    uStrength: { value: 0.32 },
  },
  vertexShader: `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
precision highp float;
uniform sampler2D tDiffuse;
uniform sampler2D tDepth;
uniform sampler2D tMask;
uniform float uRadius;
uniform vec2 uRange;
uniform float uStrength;
varying vec2 vUv;
${IS_SPRITE}
float mwDepth(ivec2 p) { return uRange.x + texelFetch(tDepth, p, 0).r * (uRange.y - uRange.x); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  if (mwSprite(texelFetch(tMask, p, 0).a)) {
    gl_FragColor = vec4(c, 1.0);
    return;
  }
  ivec2 size = textureSize(tDepth, 0) - 1;
  float d = mwDepth(p);
  float occ = 0.0;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.7853981 + 0.39;
    float r = uRadius * (i % 2 == 0 ? 1.0 : 0.55);
    ivec2 q = clamp(p + ivec2(vec2(cos(ang), sin(ang)) * r), ivec2(0), size);
    float dd = d - mwDepth(q);
    // Nearer by a little: occludes; by a lot (a figure far in front): ignored.
    occ += smoothstep(0.02, 0.12, dd) * (1.0 - smoothstep(0.35, 0.8, dd));
  }
  gl_FragColor = vec4(c * (1.0 - uStrength * occ / 8.0), 1.0);
}`,
};

/** The 4x4 ordered dither, then the nearest palette entry by OKLab distance; sprite pixels pass as drawn. */
export const PixelPaletteShader = {
  name: 'PixelPaletteShader',
  uniforms: {
    tDiffuse: { value: null },
    tMask: { value: null },
    uDither: { value: PIXEL.ditherStrength * PIXEL.paletteStep },
    // Vector3s: three uploads a uniform vec3 array from vectors, not from plain number triples.
    uLab: { value: PIXEL.palette.map((h) => new Vector3(...srgbToOklab(hexToRgb(h)))) },
    uRgb: { value: PIXEL.palette.map((h) => new Vector3(...hexToRgb(h))) },
  },
  vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
precision highp float;
uniform sampler2D tDiffuse;
uniform sampler2D tMask;
uniform float uDither;
${IS_SPRITE}
uniform vec3 uLab[${N}];
uniform vec3 uRgb[${N}];
const float BAYER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
vec3 mwLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
vec3 mwOklab(vec3 c) {
  vec3 l = mwLinear(c);
  vec3 lms = vec3(
    0.4122214708 * l.r + 0.5363325363 * l.g + 0.0514459929 * l.b,
    0.2119034982 * l.r + 0.6806995451 * l.g + 0.1073969566 * l.b,
    0.0883024619 * l.r + 0.2817188376 * l.g + 0.6299787005 * l.b);
  lms = pow(max(lms, vec3(0.0)), vec3(1.0 / 3.0));
  return vec3(
    0.2104542553 * lms.x + 0.793617785 * lms.y - 0.0040720468 * lms.z,
    1.9779984951 * lms.x - 2.428592205 * lms.y + 0.4505937099 * lms.z,
    0.0259040371 * lms.x + 0.7827717662 * lms.y - 0.808675766 * lms.z);
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 c = texelFetch(tDiffuse, p, 0).rgb;
  if (mwSprite(texelFetch(tMask, p, 0).a)) {
    gl_FragColor = vec4(c, 1.0);
    return;
  }
  float t = (BAYER[(p.y & 3) * 4 + (p.x & 3)] + 0.5) / 16.0 - 0.5;
  vec3 lab = mwOklab(clamp(c + t * uDither, 0.0, 1.0));
  int best = 0;
  float bestD = 1e9;
  for (int i = 0; i < ${N}; i++) {
    vec3 e = uLab[i] - lab;
    float dd = dot(e, e);
    if (dd < bestD) { bestD = dd; best = i; }
  }
  gl_FragColor = vec4(uRgb[best], 1.0);
}`,
};

/**
 * The low resolution image to the full drawing buffer: scene pixel (i, j), counted from the top
 * left, covers screen pixels k*i .. k*i + k - 1, so every pixel is exactly k by k (the last column
 * and row may be cut short at the right and bottom edges).
 */
export const PixelUpscaleShader = {
  name: 'PixelUpscaleShader',
  uniforms: {
    tDiffuse: { value: null },
    uK: { value: 1 },
    uBufferHeight: { value: 1 },
  },
  vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
uniform sampler2D tDiffuse;
uniform float uK;
uniform float uBufferHeight;
void main() {
  ivec2 size = textureSize(tDiffuse, 0);
  int col = int(floor(gl_FragCoord.x / uK));
  int rowFromTop = int(floor((uBufferHeight - gl_FragCoord.y) / uK));
  ivec2 p = clamp(ivec2(col, size.y - 1 - rowFromTop), ivec2(0), size - 1);
  gl_FragColor = texelFetch(tDiffuse, p, 0);
}`,
};
