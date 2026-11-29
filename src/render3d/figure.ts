/**
 * Builds a character's figure (spec 0016, `src/art/figure.ts`) on a KayKit model: borrows body
 * parts from other bodies (every KayKit figure shares one rig), sets the bone proportions, swaps
 * the chibi head for one built from primitives, and lays garb over the body. Everything is built
 * once per model; the only per frame work is the hunch (`figurePose`).
 *
 * Built pieces are rigid meshes on bones. The head is built in the head bone's frame (y up, +z
 * the face, the neck at y = 0, the crown near y = 1); garb is built in the model's rest pose and
 * then attached to its bone, so it follows the bone from there.
 */
import {
  AnimationMixer,
  Box3,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  SphereGeometry,
  BoxGeometry,
  BufferAttribute,
  ConeGeometry,
  TorusGeometry,
  Vector3,
  type AnimationClip,
  type Bone,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Figure, Garb, Head } from '../art/figure';
import type { Body } from '../art/look3d';
import { nodeName } from './mount';
import { GRIM } from './palette';

// ------------------------------------------------------------------------- colour grade

/** A hex colour through the grim grade. */
export function grimHex(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  let r = ((n >> 16) & 255) / 255;
  let g = ((n >> 8) & 255) / 255;
  let b = (n & 255) / 255;
  const grey = r * 0.3 + g * 0.59 + b * 0.11;
  r = (grey + (r - grey) * GRIM.sat) * GRIM.light;
  g = (grey + (g - grey) * GRIM.sat) * GRIM.light;
  b = (grey + (b - grey) * GRIM.sat) * GRIM.light;
  r = Math.min(1, r * (1 + GRIM.warm));
  b = b * (1 - GRIM.warm);
  const h = (v: number): string =>
    Math.round(Math.max(0, Math.min(1, v)) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** A hex colour scaled in lightness (k < 1 darker). */
function shade(hex: string, k: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const f = (v: number): string =>
    Math.round(Math.max(0, Math.min(255, v * k)))
      .toString(16)
      .padStart(2, '0');
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

// ------------------------------------------------------------------------- primitives

/** Unit primitives, shared by every figure (scaled per piece), so creases are baked once each. */
const GEO = {
  sphere: new SphereGeometry(1, 16, 12),
  /** Upper half of a sphere (a cap). */
  dome: new SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  /** A sphere open at the front (+z): hoods, coifs. */
  shell: new SphereGeometry(1, 18, 12, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, 0, Math.PI * 0.78),
  box: new BoxGeometry(1, 1, 1),
  /** Radius 1, height 1, pointing up (+y), base at y = -0.5. */
  cone: new ConeGeometry(1, 1, 12),
  cyl: new CylinderGeometry(1, 1, 1, 14),
  /** Wider at the bottom: skirts, robes, collars (top radius 0.6, bottom 1). */
  flare: new CylinderGeometry(0.6, 1, 1, 16, 1, true),
  /** Ring of radius 1, tube 0.14. */
  ring: new TorusGeometry(1, 0.14, 8, 22),
  /** Back half of a flare (a neck guard, a short cape). */
  halfFlare: new CylinderGeometry(0.75, 1, 1, 12, 1, true, Math.PI / 2, Math.PI),
} as const;

interface MatOpts {
  readonly metal?: number;
  readonly rough?: number;
  readonly glow?: boolean;
  readonly side2?: boolean;
}

/**
 * Materials by colour and finish, kept for the page's life (a few dozen): the dresser clones them
 * per unit, and unit materials are not disposed elsewhere either.
 */
const mats = new Map<string, MeshStandardMaterial>();
function mat(color: string, o: MatOpts = {}): MeshStandardMaterial {
  const key = `${color}:${o.metal ?? 0}:${o.rough ?? 0.8}:${o.glow ? 1 : 0}:${o.side2 ? 1 : 0}`;
  let m = mats.get(key);
  if (!m) {
    const c = o.glow ? color : grimHex(color);
    m = new MeshStandardMaterial({
      color: c,
      metalness: o.metal ?? 0,
      roughness: o.rough ?? 0.8,
      ...(o.side2 ? { side: DoubleSide } : {}),
    });
    if (o.glow) {
      m.name = 'Glow';
      m.emissive.set(color);
      m.emissiveIntensity = 1.6;
      m.toneMapped = false;
    }
    mats.set(key, m);
  }
  return m;
}

type V3 = readonly [number, number, number];

/** One piece: a primitive scaled to `s`, at `p`, turned by `r` (Euler XYZ). */
function piece(
  parent: Object3D,
  geo: BufferGeometry,
  m: MeshStandardMaterial,
  p: V3,
  s: V3,
  r: V3 = [0, 0, 0],
  ink = true,
): Mesh {
  const mesh = new Mesh(geo, m);
  mesh.position.set(...p);
  mesh.scale.set(...s);
  mesh.rotation.set(...r);
  mesh.name = 'figure';
  if (!ink) (mesh.userData as { noInk?: boolean }).noInk = true;
  parent.add(mesh);
  return mesh;
}

// ------------------------------------------------------------------------- merging

/** One material per finish for merged pieces (their colours ride in the vertices). */
const finishes = new Map<string, MeshStandardMaterial>();

/**
 * Each figure's finished groups (head, hat, garb pieces), kept pristine: built and merged once, then
 * cloned (sharing geometry) for every other model of that figure. The library builds about 150
 * portraits, and a battle rebuilds units, so this keeps model building cheap.
 */
const built = new WeakMap<Figure, Map<string, Group>>();

/** A clone of the figure's group `label`, built by `make` the first time. */
function once(f: Figure, label: string, make: () => Group): Group {
  let byFigure = built.get(f);
  if (!byFigure) {
    byFigure = new Map();
    built.set(f, byFigure);
  }
  let g = byFigure.get(label);
  if (!g) {
    g = make();
    byFigure.set(label, g);
  }
  return g.clone();
}

/**
 * Merge the pieces of a group into one mesh per finish (metalness, roughness, sides, ink), the
 * colour of each piece written into its vertices. Glowing pieces stay apart (their own emissive).
 */
function mergePieces(g: Group): void {
  const pieces = g.children.filter(
    (c): c is Mesh => c instanceof Mesh && c.name === 'figure' && (c.material as Material).name !== 'Glow',
  );
  {
    const sets = new Map<string, { mat: MeshStandardMaterial; geos: BufferGeometry[]; ink: boolean }>();
    for (const c of pieces) {
      const m = c.material as MeshStandardMaterial;
      const ink = !(c.userData as { noInk?: boolean }).noInk;
      const key = `${m.metalness}:${m.roughness}:${m.side}:${ink ? 1 : 0}`;
      let set = sets.get(key);
      if (!set) {
        let fm = finishes.get(key);
        if (!fm) {
          fm = new MeshStandardMaterial({
            vertexColors: true,
            metalness: m.metalness,
            roughness: m.roughness,
            side: m.side,
          });
          finishes.set(key, fm);
        }
        set = { mat: fm, geos: [], ink };
        sets.set(key, set);
      }
      c.updateMatrix();
      const geo = c.geometry.clone();
      // A shared primitive may already carry baked creases; the merge bakes its own.
      geo.deleteAttribute('mwCavity');
      geo.applyMatrix4(c.matrix);
      const n = geo.getAttribute('position').count;
      const col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        col[i * 3] = m.color.r;
        col[i * 3 + 1] = m.color.g;
        col[i * 3 + 2] = m.color.b;
      }
      geo.setAttribute('color', new BufferAttribute(col, 3));
      set.geos.push(geo);
    }
    for (const c of pieces) c.removeFromParent();
    for (const set of sets.values()) {
      const geo = mergeGeometries(set.geos);
      for (const part of set.geos) part.dispose();
      if (!geo) continue;
      const mesh = new Mesh(geo, set.mat);
      mesh.name = 'figure';
      if (!set.ink) (mesh.userData as { noInk?: boolean }).noInk = true;
      g.add(mesh);
    }
  }
}

// ------------------------------------------------------------------------- bones and parts

/** A bone by its glTF name (three.js drops the dot: `upperarm.l` loads as `upperarml`). */
function bone(root: Object3D, gltfName: string): Bone | null {
  const name = nodeName(gltfName);
  let found: Bone | null = null;
  root.traverse((o) => {
    if (!found && o.name === name && (o as Bone).isBone) found = o as Bone;
  });
  return found;
}

/** Mesh node names of a body's parts (the hooded rogue's limbs are the rogue's). */
function partNames(body: Body, part: 'torso' | 'arms' | 'legs'): string[] {
  const p = body === 'Rogue_Hooded' ? 'Rogue' : body;
  if (part === 'torso') return [`${p}_Body`];
  if (part === 'arms') return [`${p}_ArmLeft`, `${p}_ArmRight`];
  return [`${p}_LegLeft`, `${p}_LegRight`];
}

/** A skinned copy of `src` bound to the bones of the same names under `root`. */
function rebind(src: SkinnedMesh, root: Object3D): SkinnedMesh | null {
  const bones: Bone[] = [];
  for (const b of src.skeleton.bones) {
    const t = bone(root, b.name);
    if (!t) return null;
    bones.push(t);
  }
  const copy = new SkinnedMesh(src.geometry, src.material);
  copy.name = src.name;
  copy.position.copy(src.position);
  copy.quaternion.copy(src.quaternion);
  copy.scale.copy(src.scale);
  copy.bind(
    new Skeleton(
      bones,
      src.skeleton.boneInverses.map((m) => m.clone()),
    ),
    src.bindMatrix.clone(),
  );
  return copy;
}

/** Swap the figure's own torso, arms or legs for another body's. */
function borrowParts(root: Object3D, own: Body, f: Figure, bodies: ReadonlyMap<Body, GLTF>): void {
  for (const part of ['torso', 'arms', 'legs'] as const) {
    const from = f.parts?.[part];
    if (!from || from === own) continue;
    const src = bodies.get(from);
    if (!src) continue;
    const ownNames = partNames(own, part);
    const srcNames = partNames(from, part);
    ownNames.forEach((name, i) => {
      const mine = root.getObjectByName(name);
      const theirs = src.scene.getObjectByName(srcNames[i] ?? '');
      if (!mine || !theirs || !mine.parent) return;
      const parent = mine.parent;
      const meshes: SkinnedMesh[] = [];
      theirs.traverse((o: Object3D) => {
        if ((o as SkinnedMesh).isSkinnedMesh) meshes.push(o as SkinnedMesh);
      });
      const copies = meshes.map((m) => rebind(m, root));
      if (copies.some((c) => !c)) return;
      mine.removeFromParent();
      if (theirs instanceof SkinnedMesh) {
        const c = copies[0];
        if (c) parent.add(c);
        return;
      }
      const g = new Group();
      g.name = theirs.name;
      g.position.copy(theirs.position);
      g.quaternion.copy(theirs.quaternion);
      g.scale.copy(theirs.scale);
      for (const c of copies) if (c) g.add(c);
      parent.add(g);
    });
  }
}

/**
 * Bone proportions. Scales are uniform wherever a joint bends a lot (no shear), and each child
 * undoes its parent's scale so only the meant part grows: hips scale the pelvis, bulk the chest,
 * and the head, arms and legs are set on their own bones. Hands undo the arm scale so held
 * weapons keep their size.
 */
function applyBuild(root: Object3D, f: Figure): void {
  const b = f.build;
  const set = (name: string, x: number, y = x, z = x): void => {
    bone(root, name)?.scale.set(x, y, z);
  };
  set('hips', b.hips);
  // The spine runs straight up from the hips: stretching it along its length is shear free.
  // KayKit torsos are barrels: the waist is drawn in (the chest undoes it, then takes its bulk).
  set('spine', WAIST / b.hips, b.torso / b.hips, WAIST / b.hips);
  set('chest', b.bulk / WAIST, b.bulk / b.torso, b.bulk / WAIST);
  set('head', b.head / b.bulk);
  for (const s of ['l', 'r']) {
    set(`upperarm.${s}`, b.arms / b.bulk);
    // KayKit fists are mitts: smaller hands, held gear kept at its size.
    set(`hand.${s}`, HAND / b.arms);
    set(`handslot.${s}`, 1 / HAND);
    // Most of the length goes in the thigh; the shin takes less, so the foot (tilted off the
    // shin's axis) is barely stretched, and the foot shrinks back what it is.
    const shin = Math.pow(b.legs, 0.5);
    set(`upperleg.${s}`, 1 / b.hips, b.legs / b.hips, 1 / b.hips);
    set(`lowerleg.${s}`, 1, shin / b.legs, 1);
    set(`foot.${s}`, 0.82 / Math.sqrt(shin));
  }
}

/** Waist width on a figure (the KayKit torso is drawn in a little). */
const WAIST = 0.8;
/** Hand size on a figure. */
const HAND = 0.78;

/** Hide the model's own head (and a skeleton's eyes and jaw). */
function hideOwnHead(root: Object3D): void {
  const drop: Object3D[] = [];
  root.traverse((o) => {
    if (/_(Head|Head_Hooded|Skull|Eyes|Jaw)(_\d+)?$/.test(o.name) && !(o as Bone).isBone) drop.push(o);
  });
  for (const o of drop) o.removeFromParent();
}

// ------------------------------------------------------------------------- the head

/** Headwear soft enough to wobble on a spring. */
const SOFT_HATS: ReadonlySet<string> = new Set(['pointed', 'widebrim', 'mitre', 'feather', 'eboshi']);

/** Cranium radii (x, y, z) and centre height per shape, in head units. */
const CRANIUM: Readonly<Record<Head['shape'], { r: V3; y: number }>> = {
  round: { r: [0.4, 0.44, 0.42], y: 0.5 },
  long: { r: [0.33, 0.53, 0.4], y: 0.54 },
  square: { r: [0.42, 0.44, 0.4], y: 0.5 },
  gaunt: { r: [0.32, 0.5, 0.37], y: 0.52 },
  broad: { r: [0.49, 0.4, 0.44], y: 0.47 },
  skull: { r: [0.38, 0.44, 0.42], y: 0.52 },
  bot: { r: [0.42, 0.42, 0.42], y: 0.48 },
  dome: { r: [0.44, 0.44, 0.44], y: 0.5 },
  lamp: { r: [0.36, 0.42, 0.36], y: 0.5 },
};

/** Build a head (in head units) under the head bone. */
function buildHead(headBone: Object3D, h: Head, f: Figure): void {
  headBone.add(once(f, 'head', () => makeHead(h)));
  if (SOFT_HATS.has(h.headwear ?? 'none')) headBone.add(once(f, 'hat', () => makeHat(h)));
}

/** The head (without a soft hat), in head units: y up, +z the face, the neck at y = 0. */
function makeHead(h: Head): Group {
  const g = new Group();
  g.name = 'figure-head';
  const shape = CRANIUM[h.shape];
  const [rx, ry, rz] = shape.r;
  const cy = shape.y;
  const robot = h.shape === 'bot' || h.shape === 'dome' || h.shape === 'lamp';
  const skin = mat(h.skin, robot ? { metal: 0.7, rough: 0.45 } : { rough: 0.85 });
  const dark = mat('#120c0a', { rough: 0.9 });
  const hairM = mat(h.hairColor ?? '#2a2018', { rough: 0.95 });
  const fz = rz * 0.93; // the face's front
  const eyeY = cy + 0.03;

  // Neck and cranium.
  piece(
    g,
    GEO.cyl,
    robot ? mat('#2a2a2e', { metal: 0.6, rough: 0.5 }) : skin,
    [0, 0.02, -0.02],
    [0.15, 0.32, 0.15],
  );
  if (h.shape === 'bot') piece(g, GEO.box, skin, [0, cy, 0], [rx * 2, ry * 1.8, rz * 1.9]);
  else if (h.shape === 'lamp') {
    piece(g, GEO.cyl, skin, [0, cy, 0], [rx, ry * 1.9, rx]);
    piece(g, GEO.ring, skin, [0, cy + ry * 0.95, 0], [rx * 1.05, rx * 1.05, rx * 1.4], [Math.PI / 2, 0, 0]);
  } else if (h.shape === 'dome') {
    piece(g, GEO.cyl, mat('#2d2a28', { metal: 0.6, rough: 0.5 }), [0, cy - 0.12, 0], [rx, 0.22, rz]);
    piece(
      g,
      GEO.dome,
      mat('#9fd6e8', { metal: 0.2, rough: 0.15 }),
      [0, cy - 0.02, 0],
      [rx * 0.98, ry, rz * 0.98],
    );
  } else piece(g, GEO.sphere, skin, [0, cy, 0], [rx, ry, rz]);
  const bony = h.shape === 'skull';
  if (h.shape === 'square') piece(g, GEO.box, skin, [0, cy - 0.2, 0.04], [rx * 1.8, 0.3, rz * 1.6]);
  if (h.shape === 'gaunt') {
    // Hollow cheeks and a long chin.
    piece(g, GEO.sphere, mat(shade(h.skin, 0.72)), [0, cy - 0.2, fz * 0.55], [0.24, 0.12, 0.16]);
    piece(g, GEO.cone, skin, [0, cy - 0.38, fz * 0.45], [0.12, 0.16, 0.1], [Math.PI, 0, 0]);
  }

  // Jaw.
  if (h.jaw === 'strong') piece(g, GEO.box, skin, [0, cy - 0.27, 0.05], [rx * 1.3, 0.2, rz * 1.2]);
  if (h.jaw === 'heavy') piece(g, GEO.box, skin, [0, cy - 0.28, 0.06], [rx * 1.5, 0.24, rz * 1.3]);
  if (h.jaw === 'pointed')
    piece(g, GEO.cone, skin, [0, cy - 0.38, 0.12], [0.14, 0.22, 0.12], [Math.PI, 0, 0]);
  if (bony) {
    // Teeth and a jaw of bare bone.
    piece(g, GEO.box, skin, [0, cy - 0.34, 0.12], [rx * 1.2, 0.14, rz * 1.1]);
    for (const x of [-0.12, -0.04, 0.04, 0.12])
      piece(g, GEO.box, dark, [x, cy - 0.27, fz * 0.88], [0.04, 0.07, 0.02], [0, 0, 0], false);
  }

  // Nose.
  const noseY = cy - 0.06;
  if (h.nose === 'small') piece(g, GEO.sphere, skin, [0, noseY, fz], [0.055, 0.06, 0.06]);
  if (h.nose === 'broad') piece(g, GEO.sphere, skin, [0, noseY, fz], [0.11, 0.08, 0.08]);
  if (h.nose === 'hook')
    piece(g, GEO.cone, skin, [0, noseY, fz + 0.06], [0.06, 0.2, 0.07], [Math.PI / 2 + 0.5, 0, 0]);
  if (h.nose === 'long')
    piece(g, GEO.cone, skin, [0, noseY + 0.02, fz + 0.1], [0.06, 0.28, 0.06], [Math.PI / 2 + 0.15, 0, 0]);
  if (h.nose === 'snout')
    piece(g, GEO.cyl, skin, [0, noseY - 0.04, fz + 0.06], [0.12, 0.2, 0.1], [Math.PI / 2, 0, 0]);
  if (bony) piece(g, GEO.cone, dark, [0, noseY, fz * 0.97], [0.05, 0.08, 0.03], [0, 0, 0], false);

  // Brow.
  const brow = h.brow ?? 0;
  if (brow > 0)
    piece(
      g,
      GEO.box,
      mat(shade(h.skin, 0.82)),
      [0, eyeY + 0.08, fz * 0.9],
      [rx * 1.3, 0.05 + 0.06 * brow, 0.1 + 0.05 * brow],
      [-0.15, 0, 0],
    );

  // Eyes.
  const eyeX = Math.min(0.14, rx * 0.4);
  const eyeC = h.eyeColor ?? '#ffcf6a';
  const glow = mat(eyeC, { glow: true });
  // Sunken sockets under the brow: the hard stare of a face lit from above.
  const socket = mat(shade(h.skin, 0.42), { rough: 1 });
  const white = mat('#d9cdb4', { rough: 0.4 });
  const eye = (x: number, kind: NonNullable<Head['eyes']>): void => {
    if (kind === 'dots' || kind === 'slits')
      piece(
        g,
        GEO.sphere,
        socket,
        [x, eyeY + 0.005, fz - 0.035],
        [0.1, 0.065, 0.05],
        [0, 0, x > 0 ? -0.12 : 0.12],
        false,
      );
    if (kind === 'dots') {
      piece(g, GEO.sphere, white, [x, eyeY, fz - 0.005], [0.035, 0.026, 0.02], [0, 0, 0], false);
      piece(g, GEO.sphere, dark, [x, eyeY, fz + 0.008], [0.017, 0.02, 0.012], [0, 0, 0], false);
    }
    if (kind === 'slits')
      piece(g, GEO.box, dark, [x, eyeY, fz + 0.004], [0.1, 0.02, 0.02], [0, 0, x > 0 ? -0.18 : 0.18], false);
    if (kind === 'glow') piece(g, GEO.sphere, glow, [x, eyeY, fz], [0.05, 0.04, 0.03], [0, 0, 0], false);
    if (kind === 'hollow') {
      piece(g, GEO.sphere, dark, [x, eyeY, fz - 0.04], [0.085, 0.08, 0.05], [0, 0, 0], false);
      if (h.eyeColor)
        piece(g, GEO.sphere, glow, [x, eyeY, fz - 0.01], [0.025, 0.025, 0.02], [0, 0, 0], false);
    }
  };
  const eyes = h.eyes ?? (bony ? 'hollow' : 'dots');
  if (eyes === 'patch') {
    eye(eyeX, 'dots');
    piece(g, GEO.cyl, dark, [-eyeX, eyeY, fz], [0.08, 0.02, 0.08], [Math.PI / 2, 0, 0], false);
    piece(
      g,
      GEO.ring,
      dark,
      [0, eyeY + 0.04, 0],
      [rx * 1.03, rz * 1.03, 0.3],
      [Math.PI / 2 - 0.25, 0, 0],
      false,
    );
  } else if (eyes === 'visor')
    piece(g, GEO.box, glow, [0, eyeY, fz + 0.01], [rx * 1.5, 0.08, 0.05], [0, 0, 0], false);
  else if (eyes === 'lens') {
    piece(g, GEO.cyl, dark, [0, eyeY, fz], [0.15, 0.06, 0.15], [Math.PI / 2, 0, 0]);
    piece(g, GEO.cyl, glow, [0, eyeY, fz + 0.035], [0.1, 0.02, 0.1], [Math.PI / 2, 0, 0], false);
  } else {
    eye(-eyeX, eyes);
    eye(eyeX, eyes);
  }

  // A hard, thin mouth (a mask or beard covers it when worn).
  if (!robot && !bony)
    piece(
      g,
      GEO.box,
      mat(shade(h.skin, 0.38)),
      [0, cy - 0.2, fz * 0.93],
      [0.13, 0.016, 0.03],
      [0, 0, 0],
      false,
    );

  // Ears.
  if (h.ears === 'pointed')
    for (const s of [-1, 1])
      piece(
        g,
        GEO.cone,
        skin,
        [s * rx * 0.95, eyeY, -0.02],
        [0.05, 0.26, 0.07],
        [0, 0, -s * (Math.PI / 2 - 0.5)],
      );
  if (h.ears === 'big')
    for (const s of [-1, 1]) piece(g, GEO.sphere, skin, [s * rx, eyeY - 0.04, 0], [0.05, 0.12, 0.09]);

  // Scar: a pale weal across one eye.
  if (h.scar)
    piece(
      g,
      GEO.box,
      mat('#8a4a40'),
      [eyeX * 0.9, eyeY, fz + 0.005],
      [0.03, 0.26, 0.02],
      [0, 0, 0.35],
      false,
    );

  buildHair(g, h, hairM, rx, ry, rz, cy);
  buildBeard(g, h, hairM, rx, rz, cy, fz);
  buildMask(g, h, rx, ry, rz, cy, fz, eyeY);
  if (!SOFT_HATS.has(h.headwear ?? 'none')) buildHeadwear(g, h, rx, ry, rz, cy, fz);
  mergePieces(g);
  return g;
}

/**
 * A soft hat on its own pivot at the crown, named like a KayKit hat so the bone layer (bodyRig.ts)
 * wobbles it.
 */
function makeHat(h: Head): Group {
  const { r, y: cy } = CRANIUM[h.shape];
  const [rx, ry, rz] = r;
  const base = cy + ry * 0.55;
  const hat = new Group();
  hat.name = 'Figure_Hat';
  hat.position.y = base;
  const inner = new Group();
  inner.position.y = -base;
  hat.add(inner);
  buildHeadwear(inner, h, rx, ry, rz, cy, rz * 0.93);
  mergePieces(inner);
  return hat;
}

function buildHair(
  g: Group,
  h: Head,
  m: MeshStandardMaterial,
  rx: number,
  ry: number,
  rz: number,
  cy: number,
): void {
  const hair = h.hair ?? 'bald';
  if (hair === 'bald') return;
  // A cap over the crown and the back, tipped back so the forehead shows.
  const cap = (k = 1.06): void => {
    piece(g, GEO.dome, m, [0, cy - 0.02, -0.03], [rx * k, ry * 1.02, rz * k], [-0.42, 0, 0]);
  };
  if (hair === 'tonsure') {
    piece(g, GEO.ring, m, [0, cy + ry * 0.3, -0.02], [rx * 0.98, rz * 0.98, 0.9], [Math.PI / 2 - 0.2, 0, 0]);
    return;
  }
  if (hair === 'shaved') {
    piece(
      g,
      GEO.dome,
      mat(shade(h.hairColor ?? '#2a2018', 1.3)),
      [0, cy, -0.02],
      [rx * 1.02, ry, rz * 1.02],
      [-0.4, 0, 0],
    );
    return;
  }
  cap();
  if (hair === 'long') piece(g, GEO.box, m, [0, cy - 0.32, -rz * 0.7], [rx * 1.8, 0.75, 0.16]);
  if (hair === 'topknot') {
    piece(g, GEO.sphere, m, [0, cy + ry * 1.0, -0.04], [0.11, 0.1, 0.11]);
    piece(g, GEO.cyl, m, [0, cy + ry * 1.15, -0.06], [0.04, 0.18, 0.04], [-0.3, 0, 0]);
  }
  if (hair === 'mohawk')
    piece(g, GEO.box, m, [0, cy + ry * 0.9, -0.05], [0.07, 0.26, rz * 1.9], [-0.15, 0, 0]);
  if (hair === 'braid') {
    piece(g, GEO.cyl, m, [0, cy - 0.3, -rz * 0.95], [0.06, 0.6, 0.06], [0.2, 0, 0]);
    piece(g, GEO.sphere, m, [0, cy - 0.62, -rz * 1.05], [0.07, 0.09, 0.07]);
  }
  if (hair === 'wild')
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      piece(
        g,
        GEO.cone,
        m,
        [Math.cos(a) * rx * 0.8, cy + ry * 0.55 + Math.sin(a * 2) * 0.05, Math.sin(a) * rz * 0.7 - 0.06],
        [0.09, 0.32, 0.09],
        [Math.sin(a) * 0.9 - 0.2, 0, -Math.cos(a) * 0.9],
      );
    }
  if (hair === 'bun') piece(g, GEO.sphere, m, [0, cy + 0.1, -rz * 1.05], [0.15, 0.14, 0.13]);
  if (hair === 'mane') piece(g, GEO.sphere, m, [0, cy - 0.2, -rz * 0.6], [rx * 1.35, 0.55, 0.4]);
}

function buildBeard(
  g: Group,
  h: Head,
  m: MeshStandardMaterial,
  rx: number,
  rz: number,
  cy: number,
  fz: number,
): void {
  const beard = h.beard ?? 'none';
  if (beard === 'none') return;
  const chinY = cy - 0.32;
  if (beard === 'stubble')
    piece(
      g,
      GEO.sphere,
      mat(shade(h.hairColor ?? '#2a2018', 1.25)),
      [0, cy - 0.2, 0.04],
      [rx * 0.98, 0.2, rz * 0.95],
    );
  if (beard === 'full') piece(g, GEO.sphere, m, [0, chinY, fz * 0.5], [rx * 0.9, 0.24, 0.26]);
  if (beard === 'long') {
    piece(g, GEO.sphere, m, [0, chinY + 0.04, fz * 0.5], [rx * 0.85, 0.2, 0.24]);
    piece(g, GEO.cone, m, [0, chinY - 0.28, fz * 0.62], [0.2, 0.5, 0.14], [Math.PI - 0.15, 0, 0]);
  }
  if (beard === 'goatee')
    piece(g, GEO.cone, m, [0, chinY - 0.06, fz * 0.8], [0.07, 0.2, 0.06], [Math.PI - 0.1, 0, 0]);
  if (beard === 'mustache' || beard === 'goatee' || beard === 'forked')
    for (const s of [-1, 1])
      piece(g, GEO.box, m, [s * 0.08, cy - 0.14, fz + 0.01], [0.14, 0.04, 0.05], [0, -s * 0.3, s * 0.45]);
  if (beard === 'braided') {
    piece(g, GEO.sphere, m, [0, chinY + 0.03, fz * 0.5], [rx * 0.8, 0.18, 0.22]);
    for (let i = 0; i < 3; i++)
      piece(g, GEO.sphere, m, [0, chinY - 0.14 - i * 0.11, fz * 0.66], [0.07, 0.07, 0.07]);
    piece(
      g,
      GEO.ring,
      mat('#b08a3a', { metal: 0.8, rough: 0.3 }),
      [0, chinY - 0.48, fz * 0.66],
      [0.06, 0.06, 0.06],
      [Math.PI / 2, 0, 0],
    );
  }
  if (beard === 'forked')
    for (const s of [-1, 1])
      piece(
        g,
        GEO.cone,
        m,
        [s * 0.09, chinY - 0.2, fz * 0.62],
        [0.08, 0.42, 0.08],
        [Math.PI - 0.1, 0, s * 0.25],
      );
}

function buildMask(
  g: Group,
  h: Head,
  rx: number,
  ry: number,
  rz: number,
  cy: number,
  fz: number,
  eyeY: number,
): void {
  const mask = h.mask ?? 'none';
  if (mask === 'none') return;
  const c = h.maskColor ?? '#2a2a2a';
  const dark = mat('#100a08');
  if (mask === 'cloth')
    piece(g, GEO.sphere, mat(c, { side2: true }), [0, cy - 0.2, 0.06], [rx * 1.05, 0.24, rz * 1.02]);
  if (mask === 'beak') {
    const leather = mat(c, { rough: 0.6 });
    piece(g, GEO.sphere, leather, [0, cy - 0.04, 0.05], [rx * 1.04, ry * 0.75, rz * 1.04]);
    piece(g, GEO.cone, leather, [0, cy - 0.16, fz + 0.24], [0.11, 0.6, 0.12], [Math.PI / 2 + 0.45, 0, 0]);
    for (const s of [-1, 1]) {
      piece(
        g,
        GEO.cyl,
        mat('#1c1a18', { metal: 0.6, rough: 0.3 }),
        [s * 0.13, eyeY, fz + 0.02],
        [0.08, 0.04, 0.08],
        [Math.PI / 2, 0, 0],
      );
      piece(
        g,
        GEO.cyl,
        mat('#c9b26a', { glow: true }),
        [s * 0.13, eyeY, fz + 0.045],
        [0.05, 0.01, 0.05],
        [Math.PI / 2, 0, 0],
        false,
      );
    }
  }
  if (mask === 'oni') {
    const red = mat(c, { rough: 0.5 });
    piece(g, GEO.sphere, red, [0, cy - 0.05, fz * 0.42], [rx * 0.95, ry * 0.85, rz * 0.62]);
    for (const s of [-1, 1]) {
      piece(
        g,
        GEO.cone,
        mat('#e8dcc0'),
        [s * 0.16, cy + 0.32, fz * 0.55],
        [0.05, 0.2, 0.05],
        [0.3, 0, -s * 0.35],
      );
      piece(g, GEO.box, dark, [s * 0.13, eyeY, fz * 1.05], [0.12, 0.04, 0.03], [0, 0, s * 0.3], false);
    }
    piece(g, GEO.box, mat('#e8dcc0'), [0, cy - 0.27, fz * 1.02], [0.24, 0.05, 0.04], [0, 0, 0], false);
  }
  if (mask === 'iron' || mask === 'grille') {
    const iron = mat(c, { metal: 0.85, rough: 0.35 });
    piece(g, GEO.sphere, iron, [0, cy - 0.02, fz * 0.4], [rx * 1.0, ry * 0.95, rz * 0.66]);
    if (mask === 'iron')
      piece(g, GEO.box, dark, [0, eyeY, fz * 1.04], [rx * 1.3, 0.04, 0.05], [0, 0, 0], false);
    else
      for (const x of [-0.14, -0.07, 0, 0.07, 0.14])
        piece(g, GEO.box, dark, [x, cy - 0.12, fz * 1.02], [0.025, 0.24, 0.04], [0, 0, 0], false);
  }
  if (mask === 'veil')
    piece(g, GEO.box, mat(c, { side2: true }), [0, cy - 0.12, fz + 0.03], [rx * 1.8, 0.62, 0.02]);
  if (mask === 'bone') {
    piece(g, GEO.sphere, mat('#d9cfb8'), [0, cy + 0.08, fz * 0.52], [rx * 0.98, ry * 0.55, rz * 0.6]);
    for (const s of [-1, 1])
      piece(g, GEO.sphere, dark, [s * 0.13, eyeY, fz * 1.03], [0.07, 0.06, 0.03], [0, 0, 0], false);
  }
  if (mask === 'menpo') {
    const lac = mat(c, { metal: 0.3, rough: 0.45 });
    piece(g, GEO.sphere, lac, [0, cy - 0.22, fz * 0.45], [rx * 0.95, 0.22, rz * 0.62]);
    for (const s of [-1, 1])
      piece(
        g,
        GEO.box,
        mat('#d8d0c0'),
        [s * 0.09, cy - 0.16, fz * 1.06],
        [0.13, 0.03, 0.03],
        [0, 0, s * 0.4],
        false,
      );
  }
}

function buildHeadwear(g: Group, h: Head, rx: number, ry: number, rz: number, cy: number, fz: number): void {
  const wear = h.headwear ?? 'none';
  if (wear === 'none') return;
  const c = h.headwearColor ?? '#3a2c22';
  const cloth = mat(c, { side2: true });
  const metal = mat(c, { metal: 0.85, rough: 0.35 });
  const top = cy + ry;
  if (wear === 'hood' || wear === 'cowl') {
    piece(g, GEO.shell, cloth, [0, cy + 0.02, -0.02], [rx * 1.32, ry * 1.25, rz * 1.32], [-0.2, 0, 0]);
    piece(g, GEO.cone, cloth, [0, cy + 0.3, -rz * 1.05], [0.16, 0.42, 0.12], [-1.9, 0, 0]);
    if (wear === 'cowl') piece(g, GEO.flare, cloth, [0, -0.02, -0.03], [0.62, 0.32, 0.55]);
  }
  if (wear === 'kabuto') {
    piece(g, GEO.dome, metal, [0, cy + 0.06, -0.02], [rx * 1.16, ry * 0.95, rz * 1.16]);
    piece(g, GEO.halfFlare, metal, [0, cy - 0.06, -0.02], [rx * 1.45, 0.3, rz * 1.45], [0, Math.PI, 0]);
    piece(
      g,
      GEO.box,
      mat('#c9a24a', { metal: 0.9, rough: 0.3 }),
      [0, top + 0.02, fz * 0.75],
      [0.06, 0.34, 0.03],
      [-0.25, 0, 0],
    );
    for (const s of [-1, 1])
      piece(
        g,
        GEO.box,
        mat('#c9a24a', { metal: 0.9, rough: 0.3 }),
        [s * 0.14, top - 0.02, fz * 0.8],
        [0.05, 0.3, 0.03],
        [-0.3, 0, -s * 0.6],
      );
  }
  if (wear === 'greathelm') {
    piece(g, GEO.cyl, metal, [0, cy + 0.02, 0], [rx * 1.15, 0.98, rz * 1.15]);
    piece(g, GEO.box, mat('#0d0a08'), [0, cy + 0.06, rz * 1.17], [rx * 1.6, 0.05, 0.03], [0, 0, 0], false);
    piece(g, GEO.box, metal, [0, cy - 0.1, rz * 1.2], [0.05, 0.4, 0.04]);
  }
  if (wear === 'crown' || wear === 'laurel' || wear === 'circlet') {
    const gold = wear === 'laurel' ? mat(c) : mat(c, { metal: 0.9, rough: 0.3 });
    const y = wear === 'circlet' ? cy + 0.12 : cy + ry * 0.55;
    piece(
      g,
      GEO.ring,
      gold,
      [0, y, 0],
      [rx * 1.03, rz * 1.03, wear === 'crown' ? 1.0 : 0.6],
      [Math.PI / 2, 0, 0],
    );
    if (wear === 'crown')
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        piece(g, GEO.cone, gold, [Math.sin(a) * rx, y + 0.1, Math.cos(a) * rz], [0.05, 0.18, 0.05]);
      }
    if (wear === 'laurel')
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        piece(
          g,
          GEO.sphere,
          gold,
          [Math.sin(a) * rx * 1.05, y + 0.02, Math.cos(a) * rz * 1.05],
          [0.06, 0.03, 0.04],
          [0, a, 0.6],
        );
      }
    if (wear === 'circlet')
      piece(
        g,
        GEO.sphere,
        mat('#7fd0ff', { glow: true }),
        [0, y, fz + 0.02],
        [0.04, 0.05, 0.03],
        [0, 0, 0],
        false,
      );
  }
  if (wear === 'widebrim') {
    piece(g, GEO.cyl, cloth, [0, cy + ry * 0.62, 0], [rx * 2.2, 0.04, rz * 2.2]);
    piece(g, GEO.cyl, cloth, [0, cy + ry * 0.9, 0], [rx * 0.95, 0.3, rz * 0.95]);
    piece(
      g,
      GEO.ring,
      mat(shade(c, 0.5)),
      [0, cy + ry * 0.7, 0],
      [rx * 0.98, rz * 0.98, 0.6],
      [Math.PI / 2, 0, 0],
    );
  }
  if (wear === 'pointed') {
    piece(g, GEO.cyl, cloth, [0, cy + ry * 0.55, 0], [rx * 1.9, 0.035, rz * 1.9]);
    piece(g, GEO.cone, cloth, [0, cy + ry * 1.3, -0.12], [rx * 1.0, 0.95, rz * 1.0], [-0.35, 0, 0.12]);
  }
  if (wear === 'mitre') {
    piece(g, GEO.cyl, cloth, [0, cy + ry * 0.62, 0], [rx * 1.02, 0.14, rz * 1.02]);
    piece(g, GEO.cone, cloth, [0, cy + ry * 1.35, 0], [rx * 0.95, 0.75, 0.16]);
    piece(
      g,
      GEO.box,
      mat('#c9a24a', { metal: 0.9, rough: 0.3 }),
      [0, cy + ry * 1.25, 0.15],
      [0.05, 0.4, 0.02],
      [0, 0, 0],
      false,
    );
  }
  if (wear === 'eboshi')
    piece(g, GEO.cyl, mat('#141210'), [0, cy + ry * 1.05, -0.12], [0.24, 0.55, 0.22], [-0.45, 0, 0]);
  if (wear === 'turban') {
    for (let i = 0; i < 3; i++)
      piece(
        g,
        GEO.ring,
        cloth,
        [0, cy + ry * 0.45 + i * 0.1, -0.02],
        [rx * (1.12 - i * 0.12), rz * (1.12 - i * 0.12), 0.8],
        [Math.PI / 2 - 0.1, 0, 0],
      );
    piece(
      g,
      GEO.sphere,
      mat('#d63a3a', { glow: true }),
      [0, cy + ry * 0.55, fz + 0.08],
      [0.05, 0.06, 0.03],
      [0, 0, 0],
      false,
    );
  }
  if (wear === 'antlers' || wear === 'horns') {
    const horn = mat(c);
    for (const s of [-1, 1]) {
      if (wear === 'horns') {
        piece(g, GEO.cone, horn, [s * rx * 0.85, cy + ry * 0.55, 0], [0.08, 0.42, 0.08], [0, 0, -s * 0.9]);
        piece(g, GEO.cone, horn, [s * rx * 1.35, cy + ry * 0.95, 0], [0.05, 0.3, 0.05], [0, 0, -s * 0.1]);
      } else {
        piece(g, GEO.cyl, horn, [s * rx * 0.7, top + 0.15, -0.05], [0.035, 0.5, 0.035], [0, 0, -s * 0.5]);
        piece(g, GEO.cyl, horn, [s * rx * 1.05, top + 0.42, -0.05], [0.03, 0.35, 0.03], [0, 0, -s * 0.05]);
        piece(g, GEO.cyl, horn, [s * rx * 1.25, top + 0.26, 0.04], [0.025, 0.25, 0.025], [0.4, 0, -s * 1.1]);
      }
    }
  }
  if (wear === 'feather') {
    piece(g, GEO.dome, cloth, [0, cy + 0.08, 0], [rx * 1.08, ry * 0.8, rz * 1.08]);
    piece(g, GEO.cone, mat('#c8c0b0'), [rx * 0.6, top + 0.12, -0.15], [0.06, 0.6, 0.02], [-0.6, 0, -0.35]);
  }
  if (wear === 'coif')
    piece(
      g,
      GEO.shell,
      mat(c, { metal: 0.75, rough: 0.55, side2: true }),
      [0, cy - 0.02, -0.01],
      [rx * 1.12, ry * 1.12, rz * 1.12],
    );
  if (wear === 'bandana') {
    piece(g, GEO.dome, cloth, [0, cy + 0.06, -0.02], [rx * 1.07, ry * 0.9, rz * 1.07], [-0.2, 0, 0]);
    for (const s of [-1, 1])
      piece(g, GEO.box, cloth, [s * 0.06, cy + 0.1, -rz * 1.1], [0.06, 0.28, 0.02], [0.4, 0, s * 0.3]);
  }
  if (wear === 'skullcap') piece(g, GEO.dome, cloth, [0, cy + 0.1, -0.02], [rx * 1.06, ry * 0.75, rz * 1.06]);
  if (wear === 'antenna') {
    piece(g, GEO.cyl, metal, [rx * 0.4, top + 0.25, 0], [0.025, 0.5, 0.025]);
    piece(
      g,
      GEO.sphere,
      mat('#ff5a3a', { glow: true }),
      [rx * 0.4, top + 0.52, 0],
      [0.06, 0.06, 0.06],
      [0, 0, 0],
      false,
    );
  }
  if (wear === 'crest') piece(g, GEO.box, metal, [0, top + 0.08, -0.05], [0.06, 0.24, rz * 2.1]);
  if (wear === 'halo')
    piece(
      g,
      GEO.ring,
      mat(c, { glow: true }),
      [0, top + 0.22, -0.05],
      [rx * 0.9, rz * 0.9, 0.5],
      [Math.PI / 2 - 0.15, 0, 0],
      false,
    );
}

// ------------------------------------------------------------------------- garb

interface Frame {
  /** Rest positions in the model's space. */
  readonly hips: Vector3;
  readonly chest: Vector3;
  readonly neck: Vector3;
  readonly shoulder: readonly [Vector3, Vector3];
  readonly elbow: readonly [Vector3, Vector3];
  readonly knee: readonly [Vector3, Vector3];
  /** Torso half width and half depth. */
  readonly w: number;
  readonly d: number;
}

function worldOf(root: Object3D, name: string): Vector3 {
  return bone(root, name)?.getWorldPosition(new Vector3()) ?? new Vector3();
}

/** Build one garb piece in the model's rest space, then hang it on `on`. */
function hang(root: Object3D, f: Figure, label: string, on: string, build: (g: Group) => void): void {
  const b = bone(root, on);
  if (!b) return;
  const g = once(f, `${label}@${on}`, () => {
    const made = new Group();
    made.name = 'figure-garb';
    build(made);
    mergePieces(made);
    return made;
  });
  root.add(g);
  g.updateMatrixWorld(true);
  b.attach(g);
}

function buildGarb(root: Object3D, f: Figure, fr: Frame): void {
  f.garb.forEach((item, i) => garbPiece(root, f, `${i}:${item.piece}`, item, fr));
}

function garbPiece(root: Object3D, f: Figure, key: string, item: Garb, fr: Frame): void {
  const c = item.color;
  const cloth = mat(c, { side2: true });
  const metal = mat(c, { metal: 0.85, rough: 0.38 });
  const leather = mat(c, { rough: 0.7 });
  const { hips, chest, neck, w, d } = fr;
  const legTop = hips.y - 0.04;
  switch (item.piece) {
    case 'robe':
    case 'skirt': {
      const bottom = item.piece === 'robe' ? 0.06 : (fr.knee[0].y + hips.y) / 2 - 0.05;
      const h = legTop - bottom + 0.12;
      hang(root, f, key, 'hips', (g) =>
        piece(g, GEO.flare, cloth, [0, bottom + h / 2, 0], [w * 1.25, h, d * 1.35]),
      );
      return;
    }
    case 'loincloth':
    case 'apron': {
      const len = item.piece === 'apron' ? hips.y - fr.knee[0].y + 0.1 : (hips.y - fr.knee[0].y) * 0.8;
      hang(root, f, key, 'hips', (g) => {
        piece(g, GEO.box, cloth, [0, hips.y - len / 2 + 0.05, d * 1.12], [w * 0.95, len, 0.02]);
        if (item.piece === 'loincloth')
          piece(g, GEO.box, cloth, [0, hips.y - len / 2 + 0.05, -d * 1.12], [w * 0.95, len, 0.02]);
      });
      return;
    }
    case 'tassets':
      hang(root, f, key, 'hips', (g) => {
        for (const x of [-0.6, 0, 0.6])
          piece(g, GEO.box, metal, [x * w, hips.y - 0.08, d * 1.08], [w * 0.55, 0.22, 0.04], [0.15, 0, 0]);
      });
      return;
    case 'tabard':
      hang(root, f, key, 'chest', (g) => {
        const top = neck.y - 0.08;
        const len = top - (fr.knee[0].y + hips.y) / 2;
        for (const s of [1, -1])
          piece(g, GEO.box, cloth, [0, top - len / 2, s * d * 1.15], [w * 1.05, len, 0.03], [s * 0.05, 0, 0]);
      });
      return;
    case 'pauldrons':
    case 'spikedPauldrons':
      fr.shoulder.forEach((p, i) => {
        hang(root, f, key, i === 0 ? 'upperarm.l' : 'upperarm.r', (g) => {
          piece(
            g,
            GEO.dome,
            metal,
            [p.x, p.y + 0.02, p.z],
            [w * 0.36, w * 0.28, d * 0.75],
            [0, 0, (i === 0 ? -1 : 1) * 0.35],
          );
          if (item.piece === 'spikedPauldrons')
            piece(
              g,
              GEO.cone,
              mat('#cfc6b4', { metal: 0.6, rough: 0.4 }),
              [p.x * 1.05, p.y + w * 0.3, p.z],
              [0.05, 0.18, 0.05],
              [0, 0, (i === 0 ? -1 : 1) * 0.4],
            );
        });
      });
      return;
    case 'mantle':
      hang(root, f, key, 'chest', (g) =>
        piece(
          g,
          GEO.ring,
          mat(c, { rough: 1 }),
          [0, neck.y - 0.06, 0],
          [w * 0.8, d * 0.95, 0.6],
          [Math.PI / 2, 0, 0],
        ),
      );
      return;
    case 'collar':
    case 'gorget':
      hang(root, f, key, 'chest', (g) =>
        piece(
          g,
          GEO.flare,
          item.piece === 'gorget' ? metal : cloth,
          [0, neck.y + 0.03, -0.02],
          [w * 0.62, 0.22, d * 0.75],
          [Math.PI, 0, 0],
        ),
      );
      return;
    case 'shoulderCape':
      hang(root, f, key, 'chest', (g) =>
        piece(g, GEO.halfFlare, cloth, [0, neck.y - 0.3, -0.02], [w * 1.35, 0.55, d * 1.6], [0, Math.PI, 0]),
      );
      return;
    case 'scarf':
      hang(root, f, key, 'chest', (g) => {
        piece(g, GEO.ring, cloth, [0, neck.y - 0.03, 0], [w * 0.55, d * 0.7, 0.45], [Math.PI / 2, 0, 0]);
        piece(g, GEO.box, cloth, [w * 0.35, neck.y - 0.3, d * 0.95], [0.12, 0.5, 0.03], [0, 0, 0.15]);
      });
      return;
    case 'sash':
      hang(root, f, key, 'chest', (g) =>
        piece(g, GEO.ring, cloth, [0, chest.y + 0.02, 0], [w * 1.05, d * 1.15, 0.35], [Math.PI / 2, 0.7, 0]),
      );
      return;
    case 'belt':
      hang(root, f, key, 'hips', (g) => {
        piece(g, GEO.ring, leather, [0, hips.y + 0.05, 0], [w * 1.02, d * 1.1, 0.35], [Math.PI / 2, 0, 0]);
        piece(
          g,
          GEO.box,
          mat('#b89a50', { metal: 0.9, rough: 0.3 }),
          [0, hips.y + 0.05, d * 1.12],
          [0.09, 0.08, 0.03],
        );
        piece(g, GEO.box, leather, [w * 0.75, hips.y - 0.04, d * 0.6], [0.12, 0.14, 0.08]);
      });
      return;
    case 'bandolier':
      hang(root, f, key, 'chest', (g) => {
        piece(
          g,
          GEO.ring,
          leather,
          [0, chest.y - 0.02, 0],
          [w * 1.05, d * 1.18, 0.3],
          [Math.PI / 2, -0.75, 0],
        );
        for (const t of [-0.25, 0, 0.25])
          piece(
            g,
            GEO.box,
            mat('#8a7a5a', { metal: 0.6, rough: 0.4 }),
            [t * w * 1.2, chest.y + 0.02 - t * w, d * 1.15],
            [0.06, 0.09, 0.05],
          );
      });
      return;
    case 'chains':
      hang(root, f, key, 'chest', (g) => {
        for (const t of [0, 1])
          piece(
            g,
            GEO.ring,
            mat(c, { metal: 0.9, rough: 0.4 }),
            [0, chest.y - 0.05 - t * 0.12, 0],
            [w * 1.05, d * 1.2, 0.25],
            [Math.PI / 2 + 0.3, 0, t ? 0.2 : -0.2],
          );
      });
      return;
    case 'beads':
      hang(root, f, key, 'chest', (g) => {
        piece(
          g,
          GEO.ring,
          mat(c),
          [0, neck.y - 0.12, d * 0.35],
          [w * 0.6, d * 0.95, 0.25],
          [Math.PI / 2 + 0.45, 0, 0],
        );
        piece(g, GEO.sphere, mat(c), [0, neck.y - 0.32, d * 1.0], [0.06, 0.06, 0.05]);
      });
      return;
    case 'quiver':
      hang(root, f, key, 'chest', (g) => {
        piece(g, GEO.cyl, leather, [w * 0.35, chest.y, -d * 1.25], [0.1, 0.55, 0.1], [0, 0, 0.45]);
        for (const x of [-0.03, 0.03])
          piece(
            g,
            GEO.cyl,
            mat('#d8d0b8'),
            [w * 0.35 - 0.13 + x, chest.y + 0.32, -d * 1.25],
            [0.015, 0.2, 0.015],
            [0, 0, 0.45],
          );
      });
      return;
    case 'banner':
      hang(root, f, key, 'chest', (g) => {
        piece(g, GEO.cyl, mat('#2a1e16'), [0, neck.y + 0.35, -d * 1.3], [0.02, 1.2, 0.02]);
        piece(g, GEO.box, cloth, [0.15, neck.y + 0.6, -d * 1.3], [0.28, 0.5, 0.015]);
      });
      return;
    case 'bracers':
      for (const s of ['l', 'r'] as const)
        hang(root, f, key, `lowerarm.${s}`, (g) => {
          const e = fr.elbow[s === 'l' ? 0 : 1];
          const out = s === 'l' ? 1 : -1;
          piece(g, GEO.cyl, metal, [e.x + out * 0.1, e.y, e.z], [0.09, 0.16, 0.09], [0, 0, Math.PI / 2]);
        });
      return;
    case 'greaves':
      for (const s of ['l', 'r'] as const)
        hang(root, f, key, `lowerleg.${s}`, (g) => {
          const k = fr.knee[s === 'l' ? 0 : 1];
          piece(g, GEO.cyl, metal, [k.x, k.y - 0.1, k.z + 0.02], [0.1, 0.2, 0.1]);
          piece(g, GEO.sphere, metal, [k.x, k.y, k.z + 0.06], [0.07, 0.06, 0.05]);
        });
      return;
    case 'pipes':
      hang(root, f, key, 'chest', (g) => {
        for (const s of [-1, 1]) {
          piece(g, GEO.cyl, metal, [s * w * 0.45, chest.y + 0.08, -d * 1.2], [0.06, 0.5, 0.06]);
          piece(
            g,
            GEO.cyl,
            mat('#ff7a2a', { glow: true }),
            [s * w * 0.45, chest.y + 0.34, -d * 1.2],
            [0.045, 0.02, 0.045],
            [0, 0, 0],
            false,
          );
        }
      });
      return;
    case 'plating':
      hang(root, f, key, 'chest', (g) =>
        piece(g, GEO.box, metal, [0, chest.y, d * 1.05], [w * 1.4, 0.32, 0.06], [-0.08, 0, 0]),
      );
      return;
    case 'rivets':
      hang(root, f, key, 'chest', (g) => {
        for (const x of [-0.5, 0.5])
          for (const y of [-0.1, 0.08])
            piece(g, GEO.sphere, metal, [x * w, chest.y + y, d * 1.08], [0.035, 0.035, 0.025]);
      });
      return;
    case 'satchel':
      hang(root, f, key, 'hips', (g) => {
        piece(g, GEO.box, leather, [-w * 0.95, hips.y - 0.02, d * 0.2], [0.1, 0.18, 0.22]);
      });
      return;
    case 'horn':
      hang(root, f, key, 'hips', (g) =>
        piece(g, GEO.cone, mat(c), [w * 0.95, hips.y + 0.02, -d * 0.2], [0.06, 0.32, 0.06], [0.2, 0, 1.2]),
      );
      return;
    case 'lantern':
      hang(root, f, key, 'hips', (g) => {
        piece(
          g,
          GEO.box,
          mat('#2a2420', { metal: 0.7, rough: 0.4 }),
          [-w * 1.0, hips.y - 0.14, d * 0.4],
          [0.1, 0.14, 0.1],
        );
        piece(
          g,
          GEO.sphere,
          mat(c, { glow: true }),
          [-w * 1.0, hips.y - 0.14, d * 0.4],
          [0.045, 0.06, 0.045],
          [0, 0, 0],
          false,
        );
      });
      return;
    case 'tome':
      hang(root, f, key, 'hips', (g) => {
        piece(g, GEO.box, leather, [w * 0.95, hips.y - 0.08, d * 0.5], [0.07, 0.2, 0.16]);
        piece(
          g,
          GEO.ring,
          mat('#8a8070', { metal: 0.8, rough: 0.4 }),
          [w * 0.95, hips.y + 0.05, d * 0.5],
          [0.04, 0.04, 0.3],
        );
      });
      return;
    case 'vials':
      hang(root, f, key, 'hips', (g) => {
        for (const t of [-0.3, 0, 0.3])
          piece(
            g,
            GEO.cyl,
            mat(c, { glow: true }),
            [t * w, hips.y - 0.02, d * 1.15],
            [0.03, 0.1, 0.03],
            [0, 0, 0],
            false,
          );
      });
      return;
  }
}

// ------------------------------------------------------------------------- whole figure

/**
 * Build `f` on a freshly cloned KayKit model (`root`, at its rest pose, before it is scaled).
 * `bodies` holds the loaded models parts are borrowed from.
 */
export function buildFigure(root: Object3D, own: Body, f: Figure, bodies: ReadonlyMap<Body, GLTF>): void {
  borrowParts(root, own, f, bodies);
  applyBuild(root, f);
  root.updateMatrixWorld(true);
  const headBone = bone(root, 'head');
  if (f.head !== 'own' && headBone) {
    hideOwnHead(root);
    buildHead(headBone, f.head, f);
  }
  root.updateMatrixWorld(true);
  const ul = worldOf(root, 'upperarm.l');
  const ur = worldOf(root, 'upperarm.r');
  const chest = worldOf(root, 'chest');
  const hips = worldOf(root, 'hips');
  const neck = worldOf(root, 'head');
  const fr: Frame = {
    hips,
    chest,
    neck,
    shoulder: [ul, ur],
    elbow: [worldOf(root, 'lowerarm.l'), worldOf(root, 'lowerarm.r')],
    knee: [worldOf(root, 'lowerleg.l'), worldOf(root, 'lowerleg.r')],
    w: Math.max(0.2, Math.abs(ul.x - ur.x) * 0.6),
    d: 0.26 * f.build.bulk,
  };
  buildGarb(root, f, fr);
  (root.userData as { hunch?: number }).hunch = f.build.hunch;
}

const qa = new Quaternion();
const qr = new Quaternion();
const qb = new Quaternion();

/**
 * A figure's longer legs reach below the floor (the clips pin the hips where the KayKit legs
 * end). Lift the armature (`Rig`, which no clip moves) so the feet rest on y = 0 in the idle pose.
 */
export function standOnGround(root: Object3D, idle: AnimationClip | undefined): void {
  const rig = root.getObjectByName('Rig');
  if (!rig) return;
  const mixer = new AnimationMixer(root);
  const action = idle ? mixer.clipAction(idle) : null;
  action?.play();
  mixer.update(0);
  root.updateMatrixWorld(true);
  const box = new Box3();
  root.traverse((o) => {
    if (!(o instanceof SkinnedMesh) || !o.visible) return;
    o.skeleton.update();
    box.expandByObject(o, true);
  });
  action?.stop();
  mixer.uncacheRoot(root);
  if (Number.isFinite(box.min.y)) rig.position.y -= box.min.y;
  root.updateMatrixWorld(true);
}

/** A figure's own posture over the clips: `apply` after each mixer update, `restore` before. */
export interface FigurePose {
  readonly apply: () => void;
  readonly restore: () => void;
}

/**
 * The hunch, put on the spine after each mixer update: a forward lean about the model's own x
 * axis, with the head tipped back up to keep the gaze level. Returns null for an upright figure.
 * `restore` hands the bones back their bare clip pose, so a clip that starts binds that (not the
 * lean). Safe on a frame where no clip wrote a bone: `apply` then takes back last frame's lean.
 */
export function figurePose(root: Object3D): FigurePose | null {
  const hunch = (root.userData as { hunch?: number }).hunch ?? 0;
  if (hunch < 1e-3) return null;
  const spine = bone(root, 'spine');
  const head = bone(root, 'head');
  if (!spine || !head) return null;
  const joint = (b: Bone, angle: number) => {
    const chain: Object3D[] = [];
    for (let p = b.parent; p && p !== root; p = p.parent) chain.unshift(p);
    return { b, angle, chain, last: new Quaternion(), before: new Quaternion(), set: false };
  };
  const joints = [joint(spine, hunch), joint(head, -hunch * 0.7)];
  const restore = (): void => {
    for (const j of joints) {
      if (j.set && j.b.quaternion.equals(j.last)) j.b.quaternion.copy(j.before);
      j.set = false;
    }
  };
  const apply = (): void => {
    restore();
    for (const j of joints) {
      j.before.copy(j.b.quaternion);
      // P⁻¹ · R · P · q, with P the parent's rotation in the model's frame.
      qa.identity();
      for (const o of j.chain) qa.multiply(o.quaternion);
      qr.setFromAxisAngle(AXIS_X, j.angle);
      qb.copy(qa).invert().multiply(qr).multiply(qa);
      j.b.quaternion.premultiply(qb);
      j.last.copy(j.b.quaternion);
      j.set = true;
    }
  };
  return { apply, restore };
}

const AXIS_X = new Vector3(1, 0, 0);
