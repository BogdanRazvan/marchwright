/**
 * Paper puppets (spec 0020): a character built from flat cardboard pieces hung on the KayKit
 * skeleton, so every clip drives it. Each piece is a polygon from the character file, extruded into
 * a thin card (painted front, cardboard edge), layered by drawing order and attached to its bone.
 *
 * The drawing faces right; in the model it lies in the y-z plane (forward +z, up +y), with the
 * pieces stacked along x. A puppet is shown side-on: `puppetFacer` turns the model so its forward
 * points to the camera's right or left, flipping over like a card when the unit turns.
 */
import {
  AnimationMixer,
  BufferAttribute,
  Color,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Shape,
  Vector2,
  type AnimationClip,
  type Bone,
  type BufferGeometry,
  type Object3D,
  type Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PUPPET_FEET_Y, PUPPET_HIPS_Y, puppetPoints, type Puppet } from '../art/puppet';
import { nodeName } from './mount';

/** Card thickness and the gap between layers, in drawing units. */
const CARD = 5;
const LAYER = 1.4;
/** The cardboard of every edge. */
const EDGE = '#cdb68c';

const caps = new Map<string, MeshStandardMaterial>();
function capMat(color: string, glow: boolean): MeshStandardMaterial {
  const key = `${color}:${glow ? 1 : 0}`;
  let m = caps.get(key);
  if (!m) {
    m = new MeshStandardMaterial({ color, roughness: 0.95, metalness: 0 });
    // Cut paper is lit plainly: no ink bands or hatching (spec 0017's ink stays on the arena).
    (m.userData as { noInk?: boolean }).noInk = true;
    if (glow) {
      m.name = 'Glow';
      m.emissive.set(color);
      m.emissiveIntensity = 1.4;
    }
    caps.set(key, m);
  }
  return m;
}

/** Merged cards (vertex coloured fronts, cardboard edges) for every non-glowing piece. */
const cardMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
(cardMat.userData as { noInk?: boolean }).noInk = true;

interface Cards {
  readonly bone: string;
  readonly geo: BufferGeometry;
  /** The glow colour for a glowing piece (drawn on its own); null for merged cards. */
  readonly glow: string | null;
  readonly top: number;
}

/** A puppet's cards at scale `k`, built once per puppet and scale (the geometry is shared). */
const cardCache = new WeakMap<Puppet, Map<number, Cards[]>>();
function cardsFor(p: Puppet, k: number): Cards[] {
  let byScale = cardCache.get(p);
  if (!byScale) {
    byScale = new Map();
    cardCache.set(p, byScale);
  }
  const key = Math.round(k * 1e6);
  const known = byScale.get(key);
  if (known) return known;
  const n = p.pieces.length;
  const byBone = new Map<string, { geos: BufferGeometry[]; top: number }>();
  const out: Cards[] = [];
  const edge = new Color(EDGE);
  p.pieces.forEach((piece, i) => {
    const shape = new Shape(
      puppetPoints(piece).map(([x, y]) => new Vector2((x - 100) * k, (PUPPET_FEET_Y - y) * k)),
    );
    const geo = new ExtrudeGeometry(shape, { depth: CARD * k, bevelEnabled: false });
    // Shape x (forward) to model z, extrusion to model -x: the card stands in the y-z plane.
    geo.rotateY(-Math.PI / 2);
    // Later pieces sit nearer the camera (toward -x, see puppetFacer); the stack is centred.
    geo.translate(-(i - n / 2) * LAYER * k, 0, 0);
    geo.computeBoundingBox();
    const top = geo.boundingBox?.max.y ?? 0;
    const color = p.pal[piece.role] ?? '#888888';
    if (piece.glow) {
      out.push({ bone: piece.bone, geo, glow: color, top });
      return;
    }
    // Fronts (group 0) in the piece's colour, edges (group 1) in cardboard.
    const front = new Color(color);
    const count = geo.getAttribute('position').count;
    const col = new Float32Array(count * 3);
    const g1 = geo.groups.find((g) => g.materialIndex === 1);
    for (let v = 0; v < count; v++) {
      const isEdge = g1 ? v >= g1.start && v < g1.start + g1.count : false;
      const c = isEdge ? edge : front;
      col[v * 3] = c.r;
      col[v * 3 + 1] = c.g;
      col[v * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new BufferAttribute(col, 3));
    geo.clearGroups();
    let set = byBone.get(piece.bone);
    if (!set) {
      set = { geos: [], top: 0 };
      byBone.set(piece.bone, set);
    }
    set.geos.push(geo);
    set.top = Math.max(set.top, top);
  });
  for (const [b, set] of byBone) {
    const geo = mergeGeometries(set.geos);
    for (const g of set.geos) g.dispose();
    if (geo) out.push({ bone: b, geo, glow: null, top: set.top });
  }
  byScale.set(key, out);
  return out;
}

function bone(root: Object3D, gltfName: string): Bone | null {
  const name = nodeName(gltfName);
  let found: Bone | null = null;
  root.traverse((o) => {
    if (!found && o.name === name && (o as Bone).isBone) found = o as Bone;
  });
  return found;
}

/**
 * Build the puppet on a freshly cloned model at rest (before it is scaled): hide the model's own
 * meshes, then hang the cards. Returns the puppet's height in model units.
 */
export function buildPuppet(root: Object3D, p: Puppet, idle?: AnimationClip): number {
  // Cards are hung with the skeleton in its idle stance, as drawn (its rest pose is a T-pose, so
  // cards hung there would swing away once a clip lowers the arms).
  const mixer = new AnimationMixer(root);
  const action = idle ? mixer.clipAction(idle) : null;
  action?.play();
  mixer.update(0);
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o instanceof Mesh) o.visible = false;
  });
  const hips = bone(root, 'hips');
  const hipsY = hips ? hips.getWorldPosition(hips.position.clone()).y : 0.9;
  // Drawing units to model units: the drawing's hips meet the skeleton's.
  const k = hipsY / (PUPPET_FEET_Y - PUPPET_HIPS_Y);
  // Cards on the same bone are merged into one mesh (their colours ride in the vertices), so a
  // puppet costs a draw per bone, not per piece; glowing pieces stay apart (their own emissive).
  const parts = cardsFor(p, k);
  let top = 0;
  for (const part of parts) {
    const b = bone(root, part.bone);
    if (!b) continue;
    top = Math.max(top, part.top);
    const mesh = new Mesh(part.geo, part.glow ? capMat(part.glow, true) : cardMat);
    mesh.name = 'puppet';
    mesh.castShadow = true;
    const holder = new Group();
    holder.name = 'puppet-piece';
    holder.add(mesh);
    root.add(holder);
    holder.updateMatrixWorld(true);
    b.attach(holder);
  }
  action?.stop();
  mixer.uncacheRoot(root);
  (root.userData as { puppet?: boolean }).puppet = true;
  return Math.max(0.01, top);
}

/**
 * Keeps a puppet side-on to the camera: given the unit's yaw (where the battle turned it) and the
 * camera's right vector, turn the model so its forward points to screen right or left, and flip over
 * between the two like a card (the depth axis squashes through zero).
 */
export function puppetFacer(root: Object3D): (yaw: number, camRight: Vector3, dt: number) => void {
  let flip = 1;
  return (yaw, right, dt) => {
    const side = Math.sin(yaw) * right.x + Math.cos(yaw) * right.z >= 0 ? 1 : -1;
    flip += (side - flip) * (1 - Math.exp(-18 * Math.max(0, dt)));
    root.rotation.y = Math.atan2(right.x, right.z);
    const s = Math.abs(root.scale.x);
    // Never quite zero: a flat card at zero depth would collapse its normals.
    const f = Math.abs(flip) < 0.04 ? 0.04 * (flip < 0 ? -1 : 1) : flip;
    root.scale.z = s * f;
  };
}
