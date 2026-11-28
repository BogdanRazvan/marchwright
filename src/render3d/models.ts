/**
 * Loads the CC0 KayKit character models once, then builds per-unit instances: a skinned clone
 * with only the unit's props visible, its outfit recoloured to the faction hue, normalised to a
 * standard height, plus an AnimationMixer and the clips it needs.
 */
import {
  AnimationMixer,
  BackSide,
  Box3,
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SkinnedMesh,
  SRGBColorSpace,
  Vector3,
  type AnimationClip,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { BODIES, BODY_PROPS, type Body, type Look3D } from '../art/look3d';

const MODEL_URL = (body: Body): string => `${import.meta.env.BASE_URL}models/kaykit/${body}.glb`;

const gltfs = new Map<Body, Promise<GLTF>>();
const loader = new GLTFLoader();

const loaded = new Map<Body, GLTF>();

export function loadBody(body: Body): Promise<GLTF> {
  let p = gltfs.get(body);
  if (!p) {
    p = loader.loadAsync(MODEL_URL(body)).then((g) => {
      loaded.set(body, g);
      return g;
    });
    gltfs.set(body, p);
  }
  return p;
}

/** Length in seconds of a body's clip (0 if the body isn't loaded or has no such clip). */
export function clipDuration(body: Body, clip: string): number {
  return loaded.get(body)?.animations.find((a) => a.name === clip)?.duration ?? 0;
}

export function isLoaded(body: Body): boolean {
  return loaded.has(body);
}

/** Preload the given bodies (all by default). */
export function preloadBodies(bodies: readonly Body[] = BODIES): Promise<void> {
  return Promise.all(bodies.map(loadBody)).then(() => undefined);
}

// ------------------------------------------------------------------------- recolour

const recolored = new Map<string, Texture>();

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number): number => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number): number => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

interface Palette {
  /** Main cloth hue; null keeps the texture's own colours (accent may still apply). */
  readonly hue: number | null;
  /** Hue for cool-toned (accent) cloth swatches; null follows `hue`. */
  readonly accent: number | null;
  /** Lightness multiplier for recoloured cloth. */
  readonly tone: number;
  /** Steel turns to gold. */
  readonly gild: boolean;
}

/**
 * KayKit textures are small colour-swatch atlases. Recolour the clothing swatches (saturated,
 * not skin-like): warm cloth to the main hue, cool cloth (blues, purples, teals) to the accent
 * hue, at the unit's tone; optionally gild the steel. Skin, wood and dark leather keep their tones.
 */
function recolor(map: Texture, p: Palette): Texture {
  const key = `${map.uuid}:${p.hue}:${p.accent}:${p.tone}:${p.gild}`;
  const cached = recolored.get(key);
  if (cached) return cached;
  const tex = mapColours(map, (r, gg, b) => {
    const [h, s, l] = rgbToHsl(r / 255, gg / 255, b / 255);
    if (p.gild && s < 0.16 && l > 0.32 && l < 0.92) return hslToRgb(42, 0.62, l * 0.82);
    const skin = h >= 12 && h <= 45 && s < 0.62 && l > 0.45;
    const wood = h >= 18 && h <= 45 && l < 0.45;
    if (s < 0.22 || skin || wood) return null;
    const cool = h >= 150 && h < 300;
    const target = cool && p.accent !== null ? p.accent : p.hue;
    return target === null ? null : hslToRgb(target, Math.min(1, s * 1.05), Math.min(0.92, l * p.tone));
  });
  tex.colorSpace = SRGBColorSpace;
  recolored.set(key, tex);
  return tex;
}

/** Texture atlases are worked on at this size: plenty for flat colour swatches, 4x less work. */
const WORK_SIZE = 512;

/** A texture as a palette: its distinct colours, and for every pixel the index of its colour. */
interface Indexed {
  readonly width: number;
  readonly height: number;
  /** RGBA pixels of the source (alpha is kept as is). */
  readonly rgba: Uint8ClampedArray;
  /** Distinct colours, 0xRRGGBB. */
  readonly colours: readonly number[];
  /** Per pixel, an index into `colours`. */
  readonly index: Uint32Array;
}
const sources = new Map<string, Indexed>();

/** The texture at WORK_SIZE (nearest-neighbour, so swatch edges stay crisp), indexed once. */
function sourcePixels(map: Texture): Indexed | null {
  const cached = sources.get(map.uuid);
  if (cached) return cached;
  const img = map.image as CanvasImageSource & { width: number; height: number };
  const size = Math.min(WORK_SIZE, img.width);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0, size, size);
  const rgba = g.getImageData(0, 0, size, size).data;
  const index = new Uint32Array(size * size);
  const colours: number[] = [];
  const seen = new Map<number, number>();
  for (let p = 0, i = 0; p < index.length; p++, i += 4) {
    const k = ((rgba[i] ?? 0) << 16) | ((rgba[i + 1] ?? 0) << 8) | (rgba[i + 2] ?? 0);
    let c = seen.get(k);
    if (c === undefined) {
      c = colours.length;
      colours.push(k);
      seen.set(k, c);
    }
    index[p] = c;
  }
  const out: Indexed = { width: size, height: size, rgba, colours, index };
  sources.set(map.uuid, out);
  return out;
}

/**
 * Build a new texture by mapping each distinct colour once (atlases hold a few hundred), then
 * writing every pixel through the precomputed index. `fn` returns null to keep a colour.
 */
function mapColours(
  map: Texture,
  fn: (r: number, g: number, b: number) => [number, number, number] | null,
): CanvasTexture {
  const src = sourcePixels(map);
  const canvas = document.createElement('canvas');
  if (!src) return new CanvasTexture(canvas);
  canvas.width = src.width;
  canvas.height = src.height;
  const lut = new Uint8ClampedArray(src.colours.length * 3);
  src.colours.forEach((k, c) => {
    const r = (k >> 16) & 255;
    const g = (k >> 8) & 255;
    const b = k & 255;
    const m = fn(r, g, b);
    lut[c * 3] = m ? Math.round(m[0] * 255) : r;
    lut[c * 3 + 1] = m ? Math.round(m[1] * 255) : g;
    lut[c * 3 + 2] = m ? Math.round(m[2] * 255) : b;
  });
  const px = new Uint8ClampedArray(src.rgba);
  const idx = src.index;
  for (let p = 0, i = 0; p < idx.length; p++, i += 4) {
    const c = (idx[p] ?? 0) * 3;
    px[i] = lut[c] ?? 0;
    px[i + 1] = lut[c + 1] ?? 0;
    px[i + 2] = lut[c + 2] ?? 0;
  }
  canvas.getContext('2d')?.putImageData(new ImageData(px, src.width, src.height), 0, 0);
  const tex = new CanvasTexture(canvas);
  tex.flipY = map.flipY;
  tex.magFilter = map.magFilter;
  tex.minFilter = map.minFilter;
  return tex;
}

// ------------------------------------------------------------------------- surfaces

const surfaces = new Map<string, Texture>();

/**
 * Derive a roughness (green) / metalness (blue) map from a KayKit colour atlas: grey and gold
 * swatches become polished metal, everything else (cloth, leather, skin, wood) stays rough.
 * Built from the original texture so recolouring never turns cloth into metal.
 */
function surfaceMap(map: Texture, key: string): Texture {
  const cached = surfaces.get(key);
  if (cached) return cached;
  const tex = mapColours(map, (r, g, b) => {
    const [h, sat, l] = rgbToHsl(r / 255, g / 255, b / 255);
    const steel = sat < 0.16 && l > 0.32 && l < 0.92;
    const gold = h >= 36 && h <= 58 && sat > 0.45 && l > 0.38 && l < 0.75;
    const leather = h >= 10 && h <= 40 && l < 0.35;
    const metal = steel ? 0.55 : gold ? 0.7 : 0;
    const rough = steel || gold ? 0.36 : leather ? 0.62 : 0.86;
    return [1, rough, metal];
  });
  surfaces.set(key, tex);
  return tex;
}

// ------------------------------------------------------------------------- instances

export interface UnitModel {
  readonly root: Object3D;
  readonly mixer: AnimationMixer;
  readonly clips: ReadonlyMap<string, AnimationClip>;
  /** Height in world units after scaling. */
  readonly height: number;
  /** Materials owned by this instance (for hit flashes / tints). */
  readonly materials: readonly MeshStandardMaterial[];
  /** Shader inputs shared by every material of this instance (hit glow, dissolve). */
  readonly shading: UnitShading;
}

/**
 * Per-unit shader inputs. One object per instance, referenced by all of its materials and outline
 * shells, so a hit or a death is one write per frame, never a recompile.
 */
export interface UnitShading {
  /** Glow on the struck side: colour, strength (0 = off) and the view-space direction toward the blow. */
  readonly hitColor: { value: Color };
  readonly hitAmt: { value: number };
  readonly hitDir: { value: Vector3 };
  /** 0 = whole, 1 = gone; the dissolving edge glows in `edgeColor`. */
  readonly dissolve: { value: number };
  readonly edgeColor: { value: Color };
}

function createShading(): UnitShading {
  return {
    hitColor: { value: new Color('#ffffff') },
    hitAmt: { value: 0 },
    hitDir: { value: new Vector3(0, 0, 1) },
    dissolve: { value: 0 },
    edgeColor: { value: new Color('#ffd36a') },
  };
}

/** Standard character height in world units (one board cell = 1). */
export const BASE_HEIGHT = 1.0;

/**
 * Gear the body doesn't carry itself (every KayKit character shares one rig): copy the prop from
 * whichever loaded body has it and hang it on the same-named bone.
 */
function borrowProps(root: Object3D, look: Look3D): void {
  const have = new Set<string>();
  root.traverse((o) => have.add(o.name));
  for (const name of look.props) {
    if (have.has(name)) continue;
    for (const g of loaded.values()) {
      const src = g.scene.getObjectByName(name);
      const bone = src?.parent ? root.getObjectByName(src.parent.name) : undefined;
      if (!src || !bone) continue;
      const copy = src.clone(true);
      copy.visible = true;
      bone.add(copy);
      break;
    }
  }
}

/** Build a unit instance. Its body (and any body it borrows gear from) must be loaded. */
export function createUnitModel(look: Look3D): UnitModel {
  const gltf = loaded.get(look.body);
  if (!gltf) throw new Error(`model ${look.body} not loaded`);
  const root = cloneSkinned(gltf.scene);
  borrowProps(root, look);
  const show = new Set(look.props);
  const optional = new Set(BODY_PROPS[look.body]);
  const materials: MeshStandardMaterial[] = [];
  const matCache = new Map<Material, MeshStandardMaterial>();
  const shading = createShading();

  root.traverse((o) => {
    if (optional.has(o.name)) o.visible = show.has(o.name);
    if (!(o instanceof Mesh)) return;
    bakeCavity(o.geometry as BufferGeometry);
    o.castShadow = true;
    o.receiveShadow = false;
    const src = o.material as Material | Material[];
    const one = (m: Material): MeshStandardMaterial => {
      let mm = matCache.get(m);
      if (!mm) {
        mm = (m as MeshStandardMaterial).clone();
        const original = mm.map;
        const recolouring = look.hue !== null || look.accentHue !== null || look.gild;
        if (mm.map && recolouring && mm.name !== 'Glow')
          mm.map = recolor(mm.map, {
            hue: look.hue,
            accent: look.accentHue,
            tone: look.tone,
            gild: look.gild,
          });
        if (mm.map && mm.name !== 'Glow') {
          // Physically based surfaces: metal swatches reflect the arena, cloth stays matte.
          const pbr = surfaceMap(original ?? mm.map, (original ?? mm.map).uuid);
          mm.roughnessMap = pbr;
          mm.metalnessMap = pbr;
          mm.roughness = 1;
          mm.metalness = 1;
          mm.envMapIntensity = 2.2;
        }
        if (look.stars >= 4 || look.boss) {
          mm.emissive.set(look.color);
          mm.emissiveIntensity = 0.08;
        }
        addRimLight(mm, look.stars >= 3 ? look.color : '#ffe2b0', look.stars >= 3 ? 0.55 : 0.32, shading);
        matCache.set(m, mm);
        materials.push(mm);
      }
      return mm;
    };
    o.material = Array.isArray(src) ? src.map(one) : one(src);
  });

  // Normalise to the standard height, then apply the look's height (from the character file).
  const box = new Box3().setFromObject(root);
  const h = Math.max(0.01, box.max.y - box.min.y);
  const s = (BASE_HEIGHT / h) * look.scale;
  root.scale.setScalar(s);
  addOutlines(root, shading);

  const clips = new Map<string, AnimationClip>();
  for (const c of gltf.animations) clips.set(c.name, c);
  return {
    root,
    mixer: new AnimationMixer(root),
    clips,
    height: BASE_HEIGHT * look.scale,
    materials,
    shading,
  };
}

// ------------------------------------------------------------------------- stylised shading

/** Value noise in GLSL, shared by the body shader and the outline shells (so they dissolve alike). */
const NOISE_GLSL = `
float mwHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float mwNoise(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(mwHash(i), mwHash(i + vec3(1,0,0)), f.x), mix(mwHash(i + vec3(0,1,0)), mwHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(mwHash(i + vec3(0,0,1)), mwHash(i + vec3(1,0,1)), f.x), mix(mwHash(i + vec3(0,1,1)), mwHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float mwDissolveField(vec3 p) { return mwNoise(p * 7.0) * 0.72 + mwNoise(p * 19.0) * 0.28; }
`;

/** Chunk markers a shader patch expected but did not find (a three.js upgrade renamed a chunk). */
export const shaderMisses: string[] = [];

/** String replacement on shader source that records a missing marker instead of silently doing nothing. */
class Patch {
  out: string;
  constructor(src: string) {
    this.out = src;
  }
  replace(marker: string, code: string): Patch {
    if (!this.out.includes(marker)) {
      shaderMisses.push(marker);
      console.warn(`[models] shader chunk not found: ${marker}`);
      return this;
    }
    this.out = this.out.replace(marker, code);
    return this;
  }
}

/** The character shader edits on a MeshStandardMaterial program (see addRimLight). */
export function patchCharacterShader(shader: { vertexShader: string; fragmentShader: string }): void {
  shader.vertexShader = new Patch(shader.vertexShader)
    .replace(
      'void main() {',
      'attribute float mwCavity;\nvarying vec3 vMwObj;\nvarying float vMwY;\nvarying float vMwCav;\nvoid main() {',
    )
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMwObj = position;\nvMwCav = mwCavity;')
    .replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvMwY = (modelMatrix * vec4(transformed, 1.0)).y;',
    ).out;
  shader.fragmentShader = new Patch(shader.fragmentShader)
    .replace(
      'void main() {',
      `uniform vec3 rimColor;
uniform float rimStrength;
uniform vec3 mwHitColor;
uniform float mwHitAmt;
uniform vec3 mwHitDir;
uniform float mwDissolve;
uniform vec3 mwEdgeColor;
varying vec3 vMwObj;
varying float vMwY;
varying float vMwCav;
${NOISE_GLSL}
void main() {`,
    )
    .replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      // A fallen body dissolves along a noise field; the edge about to go glows.
      float mwEdge = 0.0;
      if (mwDissolve > 0.0) {
        float mwD = mwDissolveField(vMwObj) - mwDissolve * 1.08;
        if (mwD < 0.0) discard;
        mwEdge = 1.0 - smoothstep(0.0, 0.07, mwD);
      }
      // Painted detail on the flat palette colours: two octaves of cloth / wear mottling,
      // plus grounding occlusion that darkens toward the feet.
      float mwN = mwNoise(vMwObj * 9.0) * 0.65 + mwNoise(vMwObj * 31.0) * 0.35;
      diffuseColor.rgb *= 0.9 + mwN * 0.2;
      diffuseColor.rgb *= mix(0.58, 1.0, smoothstep(0.0, 0.42, vMwY));
      // Baked creases sit in shadow; worn convex edges catch the light.
      // Low-poly forms read convex almost everywhere, so only the sharpest ridges and the real
      // folds count.
      float mwCrease = smoothstep(0.02, 0.45, vMwCav);
      float mwRidge = smoothstep(0.72, 1.0, -vMwCav);
      diffuseColor.rgb *= (1.0 - 0.55 * mwCrease) * (1.0 + 0.3 * mwRidge);`,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (mwNoise(vMwObj * 23.0) - 0.5) * 0.22 - mwRidge * 0.2 + mwCrease * 0.12, 0.12, 1.0);`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      {
        // Micro relief (hammered metal, cloth grain) as a procedural bump in object space,
        // faded out where it would be smaller than a pixel so it never shimmers.
        vec3 mwP = vMwObj * 22.0;
        float mwFade = 1.0 - smoothstep(0.3, 0.8, length(fwidth(mwP)));
        float mwH = mwNoise(mwP) * 0.7 + mwNoise(mwP * 2.3) * 0.3;
        vec3 mwDx = dFdx(-vViewPosition);
        vec3 mwDy = dFdy(-vViewPosition);
        vec3 mwR1 = cross(mwDy, normal);
        vec3 mwR2 = cross(normal, mwDx);
        float mwDet = dot(mwDx, mwR1);
        vec3 mwGrad = sign(mwDet) * (dFdx(mwH) * mwR1 + dFdy(mwH) * mwR2) * 0.0032 * mwFade;
        normal = normalize(abs(mwDet) * normal - mwGrad);
      }`,
    )
    .replace(
      '#include <dithering_fragment>',
      `vec3 mwNrm = normalize(normal);
      float rimF = 1.0 - max(dot(mwNrm, normalize(vViewPosition)), 0.0);
      gl_FragColor.rgb += rimColor * pow(rimF, 2.6) * rimStrength;
      if (mwHitAmt > 0.0) {
        // The side facing the blow lights up most, brightest at its rim.
        float mwSide = smoothstep(-0.3, 0.85, dot(mwNrm, mwHitDir));
        gl_FragColor.rgb += mwHitColor * mwHitAmt * (0.1 + mwSide * (0.28 + pow(rimF, 1.4) * 1.7));
      }
      // Hand-painted highlight on worn edges, so they read even in shadow.
      gl_FragColor.rgb += diffuseColor.rgb * mwRidge * 0.07;
      gl_FragColor.rgb += mwEdgeColor * mwEdge * 2.4;
      #include <dithering_fragment>`,
    ).out;
}

/**
 * Fresnel rim light, painted detail and battle feedback for a character material: lifts
 * silhouettes off the board, shades the baked creases and edges (see bakeCavity), glows on the
 * side a blow lands, and dissolves a fallen body with a glowing edge.
 */
function addRimLight(mat: MeshStandardMaterial, color: string, strength: number, fx: UnitShading): void {
  const rimColor = new Color(color);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.rimColor = { value: rimColor };
    shader.uniforms.rimStrength = { value: strength };
    shader.uniforms.mwHitColor = fx.hitColor;
    shader.uniforms.mwHitAmt = fx.hitAmt;
    shader.uniforms.mwHitDir = fx.hitDir;
    shader.uniforms.mwDissolve = fx.dissolve;
    shader.uniforms.mwEdgeColor = fx.edgeColor;
    patchCharacterShader(shader);
  };
  mat.customProgramCacheKey = () => 'mw-rim4';
}

/**
 * Bake a per-vertex crease (+) / ridge (-) value from the mesh's own shape, once per geometry
 * (instances share geometry): for each vertex, the mean elevation of its neighbours above its
 * tangent plane. Folds, belts and joints come out concave, armour plate edges and knuckles convex.
 * Split vertices on hard edges are welded by position so neighbours across the edge count.
 */
export function bakeCavity(geo: BufferGeometry): void {
  if (geo.getAttribute('mwCavity')) return;
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  if (!pos || !nor) return;
  const n = pos.count;
  const out = new Float32Array(n);
  // Weld split vertices by position.
  const weld = new Map<string, number>();
  const group = new Uint32Array(n);
  const gx: number[] = [];
  const gy: number[] = [];
  const gz: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let g = weld.get(k);
    if (g === undefined) {
      g = gx.length;
      weld.set(k, g);
      gx.push(x);
      gy.push(y);
      gz.push(z);
    }
    group[i] = g;
  }
  const links: Set<number>[] = gx.map(() => new Set<number>());
  const index = geo.getIndex();
  const tris = index ? index.count : n;
  const at = (t: number): number => (index ? index.getX(t) : t);
  for (let t = 0; t + 2 < tris; t += 3) {
    const a = group[at(t)] ?? 0;
    const b = group[at(t + 1)] ?? 0;
    const c = group[at(t + 2)] ?? 0;
    links[a]?.add(b).add(c);
    links[b]?.add(a).add(c);
    links[c]?.add(a).add(b);
  }
  for (let i = 0; i < n; i++) {
    const g = group[i] ?? 0;
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = nor.getX(i);
    const ny = nor.getY(i);
    const nz = nor.getZ(i);
    let sum = 0;
    let cnt = 0;
    for (const o of links[g] ?? []) {
      const dx = (gx[o] ?? 0) - x;
      const dy = (gy[o] ?? 0) - y;
      const dz = (gz[o] ?? 0) - z;
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-6) continue;
      sum += (dx * nx + dy * ny + dz * nz) / len;
      cnt++;
    }
    out[i] = cnt > 0 ? Math.max(-1, Math.min(1, (sum / cnt) * 2.6)) : 0;
  }
  geo.setAttribute('mwCavity', new BufferAttribute(out, 1));
}

/** The ink outline shell's edits on a MeshBasicMaterial program: push out along normals, dissolve with the body. */
export function patchOutlineShader(shader: { vertexShader: string; fragmentShader: string }): void {
  shader.vertexShader = new Patch(shader.vertexShader)
    .replace('void main() {', 'uniform float outlineThickness;\nvarying vec3 vMwObj;\nvoid main() {')
    .replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvMwObj = position;\ntransformed += normalize(normal) * outlineThickness;',
    ).out;
  shader.fragmentShader = new Patch(shader.fragmentShader)
    .replace('void main() {', `uniform float mwDissolve;\nvarying vec3 vMwObj;\n${NOISE_GLSL}\nvoid main() {`)
    .replace(
      '#include <clipping_planes_fragment>',
      // Go slightly ahead of the body, so no ink rim hangs around a vanishing edge.
      '#include <clipping_planes_fragment>\nif (mwDissolve > 0.0 && mwDissolveField(vMwObj) < mwDissolve * 1.08 + 0.05 * smoothstep(0.0, 0.1, mwDissolve)) discard;',
    ).out;
}

const OUTLINE_COLOR = new Color('#1a120c');
/** Outline thickness in world units. */
const OUTLINE_WORLD = 0.016;

/**
 * Inverted-hull ink outline for every visible mesh (skinned bodies and bone-attached props):
 * a back-face copy pushed out along its normals. Gives the crisp, readable silhouettes of
 * modern stylised games without a post-process pass. It dissolves with the body.
 */
function addOutlines(root: Object3D, fx: UnitShading): void {
  root.updateMatrixWorld(true);
  const meshes: Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof Mesh && o.visible && !(o.userData as { outline?: boolean }).outline)
      meshes.push(o as Mesh);
  });
  const ws = new Vector3();
  for (const m of meshes) {
    m.getWorldScale(ws);
    const thickness = OUTLINE_WORLD / Math.max(1e-4, (Math.abs(ws.x) + Math.abs(ws.y) + Math.abs(ws.z)) / 3);
    const mat = new MeshBasicMaterial({ color: OUTLINE_COLOR, side: BackSide });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.outlineThickness = { value: thickness };
      shader.uniforms.mwDissolve = fx.dissolve;
      patchOutlineShader(shader);
    };
    mat.customProgramCacheKey = () => 'mw-outline2';
    let hull: Mesh;
    if (m instanceof SkinnedMesh) {
      const sm = new SkinnedMesh(m.geometry, mat);
      sm.bind(m.skeleton, m.bindMatrix);
      sm.bindMode = m.bindMode;
      hull = sm;
    } else hull = new Mesh(m.geometry, mat);
    hull.position.copy(m.position);
    hull.quaternion.copy(m.quaternion);
    hull.scale.copy(m.scale);
    hull.frustumCulled = false;
    hull.castShadow = false;
    (hull.userData as { outline?: boolean }).outline = true;
    m.parent?.add(hull);
  }
}
