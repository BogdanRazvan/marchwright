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
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Shape,
  Vector2,
  type AnimationClip,
  type Bone,
  type Object3D,
  type Vector3,
} from 'three';
import { PUPPET_FEET_Y, PUPPET_HIPS_Y, puppetPoints, type Puppet } from '../art/puppet';
import { nodeName } from './mount';

/** Card thickness and the gap between layers, in drawing units. */
const CARD = 5;
const LAYER = 1.4;
/** The cardboard of every edge. */
const EDGE = '#cdb68c';

const edgeMat = new MeshStandardMaterial({ color: EDGE, roughness: 1, metalness: 0 });
(edgeMat.userData as { noInk?: boolean }).noInk = true;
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
  const n = p.pieces.length;
  let top = 0;
  p.pieces.forEach((piece, i) => {
    const b = bone(root, piece.bone);
    if (!b) return;
    const shape = new Shape(
      puppetPoints(piece).map(([x, y]) => new Vector2((x - 100) * k, (PUPPET_FEET_Y - y) * k)),
    );
    const geo = new ExtrudeGeometry(shape, { depth: CARD * k, bevelEnabled: false });
    // Shape x (forward) to model z, extrusion to model -x: the card stands in the y-z plane.
    geo.rotateY(-Math.PI / 2);
    // Later pieces sit nearer the camera (toward -x, see puppetFacer); the stack is centred.
    geo.translate(-(i - n / 2) * LAYER * k, 0, 0);
    geo.computeBoundingBox();
    top = Math.max(top, geo.boundingBox?.max.y ?? 0);
    const color = p.pal[piece.role] ?? '#888888';
    const mesh = new Mesh(geo, [capMat(color, !!piece.glow), edgeMat]);
    mesh.name = 'puppet';
    mesh.castShadow = true;
    const holder = new Group();
    holder.name = 'puppet-piece';
    holder.add(mesh);
    root.add(holder);
    holder.updateMatrixWorld(true);
    b.attach(holder);
  });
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
