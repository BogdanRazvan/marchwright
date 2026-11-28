/**
 * The stylised horse: the Quaternius horse (CC0) reshaped to sit beside the chibi KayKit figures
 * (a bigger head, a shorter neck, short sturdy legs, a fuller barrel), smooth-shaded, painted in
 * the mount's coat with darker points and a lighter back, and dressed in a saddle and a saddle
 * blanket. Everything is one skinned mesh with vertex colours: one draw and one outline per horse.
 *
 * The model's bind space: +z is up, its head points to -y, x runs across; a horse is ~0.05 tall.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  EllipseCurve,
  ExtrudeGeometry,
  Matrix4,
  MeshStandardMaterial,
  PropertyBinding,
  Shape,
  SkinnedMesh,
  SphereGeometry,
  Vector3,
  type Bone,
  type Object3D,
  type Skeleton,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Mount } from '../art/look3d';
import { COAT_PARTS, MANE_PARTS } from './mount';

const bone = (gltfName: string): string => PropertyBinding.sanitizeNodeName(gltfName);

/**
 * Bone scales applied to each horse (uniform; the clips only rotate and move bones). The legs are
 * not scaled: the hooves hang on IK bones of their own, so the whole horse is squashed instead
 * (`HORSE_BUILD` in models.ts).
 */
export const HORSE_BONES: Readonly<Record<string, number>> = {
  [bone('Head')]: 1.75,
  [bone('Neck1')]: 0.82,
};

/** Mesh thickening around each bone's axis, so the legs, hooves and neck read sturdy. */
const THICKEN: Readonly<Record<string, number>> = {
  [bone('IKFrontLeg.L')]: 1.5,
  [bone('IKFrontLeg.R')]: 1.5,
  [bone('IKBackLeg.L')]: 1.5,
  [bone('IKBackLeg.R')]: 1.5,
  [bone('FF.L')]: 1.45,
  [bone('FF.R')]: 1.45,
  [bone('FFB.L')]: 1.45,
  [bone('FFB.R')]: 1.45,
  [bone('FrontUpperLeg.L')]: 1.7,
  [bone('FrontUpperLeg.R')]: 1.7,
  [bone('FrontLowerLeg.L')]: 1.8,
  [bone('FrontLowerLeg.R')]: 1.8,
  [bone('BackUpperLeg.L')]: 1.6,
  [bone('BackUpperLeg.R')]: 1.6,
  [bone('BackLowerLeg.L')]: 1.8,
  [bone('BackLowerLeg.R')]: 1.8,
  [bone('Torso')]: 1.15,
  [bone('Torso2')]: 1.15,
  [bone('Torso3')]: 1.1,
  [bone('Neck1')]: 1.4,
  [bone('Neck2')]: 1.35,
  [bone('Neck3')]: 1.25,
};

/** Where the saddle sits: between these two spine bones (fraction from the first). */
const SADDLE_BETWEEN = [bone('Torso'), bone('Torso2')] as const;
const SADDLE_AT = 0.55;
/** The bone the saddle and its rider ride on. */
export const SADDLE_BONE = bone('Torso');

/** Leather, and the points' (lower legs') share of the mane colour. */
const LEATHER = new Color('#5b3420');
const LEATHER_DARK = new Color('#3a2115');
const POINTS = 0.75;

/** The horse's one material: its parts' colours ride along as vertex colours. */
export const HORSE_MATERIAL = new MeshStandardMaterial({
  name: 'Horse',
  vertexColors: true,
  roughness: 0.62,
  metalness: 0,
});

/** A part's colour in this mount's coat and mane, keeping its lightness relative to the main coat. */
export function horseColour(mat: MeshStandardMaterial, mount: Mount, main: Color): Color {
  const own = mat.color.clone();
  const target = COAT_PARTS.has(mat.name) ? mount.coat : MANE_PARTS.has(mat.name) ? mount.mane : null;
  if (!target) return own;
  const base = COAT_PARTS.has(mat.name) ? main : own;
  const ratio = (c: Color): number => (c.r + c.g + c.b) / 3;
  return new Color(target).multiplyScalar(ratio(own) / Math.max(1e-4, ratio(base)));
}

interface BoneAxis {
  readonly head: Vector3;
  readonly dir: Vector3;
}

/**
 * Each bone's joint and direction in bind space. A bone points along its own +y (the rig's
 * convention): toward the child that lies most along it (the next bone of the chain, or its end
 * node).
 */
function boneAxes(skeleton: Skeleton): BoneAxis[] {
  return skeleton.bones.map((b: Bone, i) => {
    const world = skeleton.boneInverses[i]!.clone().invert();
    const head = new Vector3().setFromMatrixPosition(world);
    let along: Vector3 | null = null;
    for (const c of b.children) {
      const p = c.position;
      const len = p.length();
      if (len > 0 && p.y / len > 0.7 && (!along || p.y > along.y)) along = p;
    }
    const tail = (along ?? new Vector3(0, 1, 0)).clone().applyMatrix4(world);
    const dir = tail.sub(head);
    return { head, dir: dir.lengthSq() > 0 ? dir.normalize() : new Vector3(0, 0, 1) };
  });
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** What `buildHorse` returns: the geometry, and the saddle's top in the saddle bone's frame. */
export interface HorseShape {
  readonly geometry: BufferGeometry;
  readonly seat: Vector3;
}

const shapes = new Map<string, HorseShape>();

/**
 * The merged, reshaped and dressed geometry for a mount's colours (cached: every horse of the same
 * colours shares it). `parts` are the model's skinned parts, all on one skeleton.
 */
export function buildHorse(parts: readonly SkinnedMesh[], mount: Mount): HorseShape | null {
  const key = `${mount.coat}:${mount.mane}:${mount.cloth}:${mount.trim}`;
  const known = shapes.get(key);
  if (known) return known;
  const first = parts[0];
  if (!first) return null;
  const skeleton = first.skeleton;
  const axes = boneAxes(skeleton);
  const sculpt = axes.map((_, i) => THICKEN[skeleton.bones[i]!.name] ?? 1);
  const at = (name: string): BoneAxis | undefined => axes[skeleton.bones.findIndex((b) => b.name === name)];
  const knee = at(bone('FrontLowerLeg.L'))?.head.z ?? 0.012;

  const mats = parts.map((p) => p.material as MeshStandardMaterial);
  const main = mats.find((m) => m.name === 'Main')?.color ?? new Color('#8a4a20');
  const mane = mats.find((m) => MANE_PARTS.has(m.name));
  const maneColour = mane ? horseColour(mane, mount, main) : new Color('#111111');

  const pieces: BufferGeometry[] = [];
  for (const [i, p] of parts.entries()) {
    // Smooth shading: weld the flat-shaded corners, then let normals average across them.
    const flat = p.geometry.clone();
    flat.deleteAttribute('normal');
    const g = mergeVertices(flat, 1e-7);
    const pos = g.getAttribute('position');
    const si = g.getAttribute('skinIndex');
    const sw = g.getAttribute('skinWeight');
    const u = new Vector3();
    const out = new Vector3();
    const tmp = new Vector3();
    for (let v = 0; v < pos.count; v++) {
      u.fromBufferAttribute(pos, v);
      out.set(0, 0, 0);
      let total = 0;
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(v, k);
        if (w <= 0) continue;
        const b = si.getComponent(v, k);
        const f = sculpt[b] ?? 1;
        const axis = axes[b];
        if (f === 1 || !axis) {
          out.addScaledVector(u, w);
        } else {
          // Push away from the bone's axis line.
          const along = tmp.copy(u).sub(axis.head).dot(axis.dir);
          const foot = tmp.copy(axis.dir).multiplyScalar(along).add(axis.head);
          out.addScaledVector(foot.clone().add(u.clone().sub(foot).multiplyScalar(f)), w);
        }
        total += w;
      }
      if (total > 0) pos.setXYZ(v, out.x / total, out.y / total, out.z / total);
    }
    g.computeVertexNormals();

    // Colour: the part's own (in the mount's coat), lighter along the back, darker under the belly,
    // and the coat turning to the mane's colour down the legs (a bay's black points).
    const c = horseColour(mats[i]!, mount, main);
    const coat = COAT_PARTS.has(mats[i]!.name);
    const rgb = new Float32Array(pos.count * 3);
    const col = new Color();
    for (let v = 0; v < pos.count; v++) {
      const z = pos.getZ(v);
      col.copy(c);
      if (coat) {
        col.multiplyScalar(0.84 + 0.26 * smooth(0.02, 0.04, z));
        col.lerp(maneColour, POINTS * smooth(knee * 1.1, knee * 0.45, z));
      }
      rgb.set([col.r, col.g, col.b], v * 3);
    }
    g.setAttribute('color', new BufferAttribute(rgb, 3));
    pieces.push(g);
  }

  // The saddle and blanket, rigid on the saddle bone.
  const a = at(SADDLE_BETWEEN[0]);
  const b = at(SADDLE_BETWEEN[1]);
  const saddleBone = skeleton.bones.findIndex((x) => x.name === SADDLE_BONE);
  let seat = new Vector3();
  if (a && b && saddleBone >= 0) {
    const y = a.head.y + (b.head.y - a.head.y) * SADDLE_AT;
    const section = barrel(pieces, mats, y);
    const tack = buildTack(section, y, mount, first.geometry, saddleBone);
    pieces.push(tack.geometry);
    seat = tack.seat.applyMatrix4(skeleton.boneInverses[saddleBone]!);
  }
  const geometry = mergeGeometries(pieces);
  if (!geometry) return null;
  const shape = { geometry, seat };
  shapes.set(key, shape);
  return shape;
}

interface Section {
  /** Half-width, top, bottom and centre height of the barrel at the saddle. */
  readonly half: number;
  readonly top: number;
  readonly bottom: number;
}

/** The barrel's cross-section near `y`, from the (reshaped) coat. */
function barrel(
  pieces: readonly BufferGeometry[],
  mats: readonly MeshStandardMaterial[],
  y: number,
): Section {
  let half = 0;
  let top = -Infinity;
  let bottom = Infinity;
  pieces.forEach((g, i) => {
    if (!COAT_PARTS.has(mats[i]!.name)) return;
    const pos = g.getAttribute('position');
    for (let v = 0; v < pos.count; v++) {
      if (Math.abs(pos.getY(v) - y) > 0.0018) continue;
      const z = pos.getZ(v);
      // Only the barrel: above the elbows, below the withers' crest.
      if (z < 0.014) continue;
      half = Math.max(half, Math.abs(pos.getX(v)));
      top = Math.max(top, z);
      bottom = Math.min(bottom, z);
    }
  });
  if (!Number.isFinite(top)) return { half: 0.0075, top: 0.032, bottom: 0.016 };
  return { half, top, bottom };
}

/** An elliptical band over the back: angles from the top (radians) each side, thickness, length. */
function band(rx: number, rz: number, spread: number, thick: number, length: number): BufferGeometry {
  const shape = new Shape();
  const start = Math.PI / 2 - spread;
  const end = Math.PI / 2 + spread;
  const outer = new EllipseCurve(0, 0, rx + thick, rz + thick, start, end, false, 0);
  const inner = new EllipseCurve(0, 0, rx, rz, end, start, true, 0);
  shape.setFromPoints([...outer.getPoints(10), ...inner.getPoints(10)]);
  const g = new ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
  // Shape plane (x across, y up) extruded along +z: turn it so up is +z and the length runs along y.
  g.applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2));
  g.translate(0, length / 2, 0);
  g.deleteAttribute('uv');
  return g;
}

/** Paint a geometry one colour, or per vertex where `trim` gives one. */
function paint(g: BufferGeometry, c: Color, trim?: (x: number, y: number, z: number) => Color | null): void {
  const pos = g.getAttribute('position');
  const rgb = new Float32Array(pos.count * 3);
  for (let v = 0; v < pos.count; v++) {
    const t = trim?.(pos.getX(v), pos.getY(v), pos.getZ(v)) ?? c;
    rgb.set([t.r, t.g, t.b], v * 3);
  }
  g.setAttribute('color', new BufferAttribute(rgb, 3));
}

/**
 * Saddle blanket (in the mount's cloth, with a trim) and a leather saddle with a pommel and a
 * raised cantle, all weighted fully to the saddle bone. Returns the geometry (indexed, with the
 * horse's attributes) and the seat's top point in bind space.
 */
function buildTack(
  s: Section,
  y: number,
  mount: Mount,
  like: BufferGeometry,
  saddleBone: number,
): { geometry: BufferGeometry; seat: Vector3 } {
  // A little proud of the coat (the barrel is boxier than an ellipse).
  const cz = (s.top + s.bottom) / 2;
  const rz = (s.top - s.bottom) / 2 + 0.0004;
  const rx = s.half * 1.08 + 0.0002;
  const parts: BufferGeometry[] = [];
  if (mount.cloth) {
    const cloth = new Color(mount.cloth);
    const trimColour = mount.trim ? new Color(mount.trim) : cloth.clone().multiplyScalar(0.55);
    const blanket = band(rx, rz, 1.75, 0.00035, 0.0135);
    paint(blanket, cloth, (x, _y, z) => {
      // The lowest edge of each flank is trimmed.
      const angle = Math.atan2(z / rz, x / rx);
      const fromTop = Math.abs(angle - Math.PI / 2);
      return fromTop > 1.5 ? trimColour : null;
    });
    parts.push(blanket);
  }
  const seatBand = band(rx + 0.00035, rz + 0.00035, 0.75, 0.0007, 0.0072);
  paint(seatBand, LEATHER);
  parts.push(seatBand);
  // A pommel at the front, a cantle behind: the seat dips between them.
  const pommel = new SphereGeometry(0.0011, 8, 6);
  pommel.scale(1.2, 0.8, 1);
  pommel.translate(0, -0.0036, rz + 0.0014);
  paint(pommel, LEATHER_DARK);
  pommel.deleteAttribute('uv');
  parts.push(pommel);
  const cantle = band(rx + 0.0011, rz + 0.0011, 0.55, 0.0009, 0.0012);
  cantle.translate(0, 0.0032, 0);
  // A gilded rider's cantle is rimmed in its trim.
  paint(cantle, mount.trim ? new Color(mount.trim) : LEATHER_DARK);
  parts.push(cantle);
  // The skirt under the seat, hanging lower down the flanks.
  const skirt = band(rx + 0.0005, rz + 0.0005, 1.2, 0.0003, 0.0048);
  paint(skirt, LEATHER);
  parts.push(skirt);
  for (const g of parts) g.translate(0, y, cz);
  const merged = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
  if (!merged) throw new Error('tack did not merge');
  // Welded and smooth-shaded, like the coat: soft leather and cloth, and few vertices.
  merged.deleteAttribute('normal');
  const geometry = mergeVertices(merged, 1e-7);
  geometry.computeVertexNormals();
  // Weighted fully to the saddle bone, in the same attribute formats as the horse's own.
  const n = geometry.getAttribute('position').count;
  const srcIndex = like.getAttribute('skinIndex');
  const srcWeight = like.getAttribute('skinWeight');
  const IndexArray = (srcIndex.array as Uint16Array).constructor as Uint16ArrayConstructor;
  const WeightArray = (srcWeight.array as Float32Array).constructor as Float32ArrayConstructor;
  const one = srcWeight.normalized ? (srcWeight.array instanceof Uint8Array ? 255 : 65535) : 1;
  const idx = new IndexArray(n * 4);
  const wts = new WeightArray(n * 4);
  for (let v = 0; v < n; v++) {
    idx[v * 4] = saddleBone;
    wts[v * 4] = one;
  }
  geometry.setAttribute('skinIndex', new BufferAttribute(idx, 4, srcIndex.normalized));
  geometry.setAttribute('skinWeight', new BufferAttribute(wts, 4, srcWeight.normalized));
  return { geometry, seat: new Vector3(0, y, cz + rz + 0.0012) };
}

/**
 * Replace the model's parts with the one reshaped, dressed mesh and scale its bones. Returns the
 * seat's top in the saddle bone's frame, or null if the parts could not be merged (they are then
 * kept as they are).
 */
export function dressHorse(horse: Object3D, mount: Mount): Vector3 | null {
  const parts: SkinnedMesh[] = [];
  horse.traverse((o) => {
    if (o instanceof SkinnedMesh) parts.push(o as SkinnedMesh);
  });
  const first = parts[0];
  if (!first?.parent) return null;
  const shape = buildHorse(parts, mount);
  if (!shape) {
    console.warn('[horse] parts did not merge; drawing them separately');
    return null;
  }
  const mesh = new SkinnedMesh(shape.geometry, HORSE_MATERIAL);
  mesh.name = 'Horse';
  mesh.position.copy(first.position);
  mesh.quaternion.copy(first.quaternion);
  mesh.scale.copy(first.scale);
  first.parent.add(mesh);
  mesh.bind(first.skeleton, first.bindMatrix);
  mesh.bindMode = first.bindMode;
  for (const p of parts) p.removeFromParent();
  for (const b of first.skeleton.bones) {
    const s = HORSE_BONES[b.name];
    if (s) b.scale.setScalar(s);
  }
  return shape.seat.clone();
}
