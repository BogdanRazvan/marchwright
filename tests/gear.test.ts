import { existsSync, readFileSync } from 'node:fs';
import {
  AnimationClip,
  AnimationMixer,
  Bone,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  NumberKeyframeTrack,
  Quaternion,
  QuaternionKeyframeTrack,
  Skeleton,
  SkinnedMesh,
  Vector3,
  VectorKeyframeTrack,
} from 'three';
import { describe, expect, it } from 'vitest';
import {
  BODY_PROPS,
  EXTRA_PROPS,
  type ExtraProp,
  extraProp,
  HORSE_CLIPS,
  HORSE_STRIDE,
  look3d,
  SEAT_CLIP,
} from '../src/art/look3d';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { contentDb } from '../src/content';
import { dressHorse, horseColour } from '../src/render3d/horse';
import {
  COAT_PARTS,
  figureMesh,
  LOWER_BODY,
  MANE_PARTS,
  MountRig,
  nodeName,
  seated,
  seatTracks,
  trackBone,
} from '../src/render3d/mount';

/** A GLB's JSON chunk. */
function glbJson(path: string): {
  animations?: { name: string }[];
  nodes?: { name?: string }[];
  materials?: { name?: string }[];
} {
  const b = readFileSync(new URL(`../public/models/${path}`, import.meta.url));
  const len = b.readUInt32LE(12);
  return JSON.parse(b.subarray(20, 20 + len).toString()) as ReturnType<typeof glbJson>;
}
const clipNames = (path: string): Set<string> => new Set((glbJson(path).animations ?? []).map((a) => a.name));
const has = (path: string): boolean => existsSync(new URL(`../public/models/${path}`, import.meta.url));

const looks = Object.values(contentDb.units).map((u) => [u.id, look3d(u)] as const);

describe('extra gear and mounts (spec 0005)', () => {
  it('every prop a look names is its body gear, gear another body carries, or an extra weapon', () => {
    const anyBody = new Set(Object.values(BODY_PROPS).flat());
    for (const [id, l] of looks)
      for (const p of l.props) expect(anyBody.has(p) || extraProp(p) !== null, `${id} ${p}`).toBe(true);
  });

  it('ships every extra weapon and the horse with their licences', () => {
    // Gear built from a shape (the jingasa) or borrowed from another body (the sword) has no file.
    for (const p of Object.values(EXTRA_PROPS) as ExtraProp[])
      if (p.file) expect(has(`kaykit-weapons/${p.file}.glb`), p.file).toBe(true);
      else if (p.fromBody) expect(has(`kaykit/${p.fromBody.body}.glb`), p.fromBody.body).toBe(true);
      else expect(p.shape, 'a prop with no file is built from a shape or borrowed from a body').toBeDefined();
    expect(has('kaykit-weapons/LICENSE-weapons-bits.txt')).toBe(true);
    expect(has('quaternius/Horse.glb')).toBe(true);
    expect(has('quaternius/LICENSE-horse.txt')).toBe(true);
  });

  it('the horse has every clip the battle view plays, and the riders their seat', () => {
    const horse = clipNames('quaternius/Horse.glb');
    for (const c of Object.values(HORSE_CLIPS)) if (c) expect(horse.has(c), c).toBe(true);
    for (const [id, l] of looks)
      if (l.mount) expect(clipNames(`kaykit/${l.body}.glb`).has(SEAT_CLIP), `${id} ${l.body}`).toBe(true);
  });

  it('the horse shares no node name with a rider body, so one mixer drives both', () => {
    const horse = new Set((glbJson('quaternius/Horse.glb').nodes ?? []).map((n) => nodeName(n.name ?? '')));
    const bodies = new Set(looks.filter(([, l]) => l.mount).map(([, l]) => l.body));
    for (const body of bodies)
      for (const n of glbJson(`kaykit/${body}.glb`).nodes ?? [])
        expect(horse.has(nodeName(n.name ?? '')), `${body} ${n.name}`).toBe(false);
  });

  it('the templar riders ride, the bowmen carry bows and the scout a spear', () => {
    const l = (id: string) => look3d(contentDb.units[id]!);
    for (const id of ['scout', 'knight', 'knight_brother']) expect(l(id).mount?.animal, id).toBe('Horse');
    expect(l('scout').props).toContain('Spear');
    expect(l('foot_archer').props).toContain('Bow');
    expect(l('longbowmen').props).toContain('Longbow');
    expect(l('crossbowmen').props).toContain('2H_Crossbow');
    // A rider sits its idle while the horse runs.
    for (const id of ['scout', 'knight', 'knight_brother'])
      expect(l(id).clips.run, id).toBe(l(id).clips.idle);
  });
});

describe('seated clips', () => {
  const q = [0, 0, 0, 1];
  const clip = new AnimationClip('Swing', 1.2, [
    new QuaternionKeyframeTrack('chest.quaternion', [0, 1], [...q, ...q]),
    new QuaternionKeyframeTrack('upperlegl.quaternion', [0, 1], [...q, ...q]),
    new VectorKeyframeTrack('hips.position', [0, 1], [0, 1, 0, 0, 1.1, 0]),
  ]);
  const seat = [
    new QuaternionKeyframeTrack('upperlegl.quaternion', [0], [0.5, 0, 0, 0.866]),
    new VectorKeyframeTrack('hips.position', [0], [0, 0.4, 0]),
  ];

  it('reads the loaded bone names (three drops the dots)', () => {
    expect(nodeName('upperleg.l')).toBe('upperlegl');
    expect(LOWER_BODY.has('upperlegl')).toBe(true);
    expect(trackBone('upperlegl.quaternion')).toBe('upperlegl');
  });

  it('keep the upper body, hold the seat below the waist, and keep their length', () => {
    const out = seated(clip, seat);
    expect(out.name).toBe('Swing');
    expect(out.duration).toBe(1.2);
    expect(out.tracks.map((t) => t.name).sort()).toEqual([
      'chest.quaternion',
      'hips.position',
      'upperlegl.quaternion',
    ]);
    expect(out.tracks.find((t) => t.name === 'hips.position')?.values[1]).toBeCloseTo(0.4);
  });

  it('seat a rig from the chair pose: thighs lowered and spread, one key per lower bone', () => {
    const root = new Group();
    const hips = new Bone();
    hips.name = 'hips';
    root.add(hips);
    const thighs = (['l', 'r'] as const).map((s) => {
      const thigh = new Bone();
      thigh.name = nodeName(`upperleg.${s}`);
      hips.add(thigh);
      return thigh;
    });
    const chair = new AnimationClip(SEAT_CLIP, 1, [
      new VectorKeyframeTrack('hips.position', [0], [0, 0.5, 0]),
    ]);
    const tracks = seatTracks(root, chair);
    expect(tracks.every((t) => t.times.length === 1)).toBe(true);
    expect(tracks.find((t) => t.name === 'hips.position')?.values[1]).toBe(0.5);
    // The chair's thighs point ahead (+z); seated, each points down and out to its own side
    // (+x is the figure's left).
    const thigh = (side: 'l' | 'r'): Vector3 => {
      const v = tracks.find((t) => t.name === `${nodeName(`upperleg.${side}`)}.quaternion`)!.values;
      return new Vector3(0, 0, 1).applyQuaternion(new Quaternion().fromArray(v, 0));
    };
    expect(thigh('l').y).toBeLessThan(-0.3);
    expect(thigh('r').y).toBeLessThan(-0.3);
    expect(thigh('l').x).toBeGreaterThan(0.2);
    expect(thigh('r').x).toBeLessThan(-0.2);
    // The rig is handed back as it was.
    for (const t of thighs) expect(t.quaternion.angleTo(new Quaternion())).toBe(0);
    expect(hips.position.y).toBe(0);
  });
});

describe('horse model', () => {
  it('has the coat and mane parts the colours are matched by', () => {
    const parts = new Set((glbJson('quaternius/Horse.glb').materials ?? []).map((m) => m.name));
    for (const p of [...COAT_PARTS, ...MANE_PARTS]) expect(parts.has(p), p).toBe(true);
  });

  it('colours the coat part in the coat, the mane part in the mane, and leaves other parts be', () => {
    const main = new MeshStandardMaterial({ name: 'Main', color: '#804020' });
    const hair = new MeshStandardMaterial({ name: 'Hair', color: '#101010' });
    const other = new MeshStandardMaterial({ name: 'Saddle', color: '#202020' });
    const mount = { animal: 'Horse', coat: '#e0e0e0', mane: '#c0b0a0', cloth: null, trim: null } as const;
    expect(horseColour(main, mount, main.color).getHexString()).toBe('e0e0e0');
    expect(horseColour(hair, mount, main.color).getHexString()).toBe('c0b0a0');
    expect(horseColour(other, mount, main.color).equals(other.color)).toBe(true);
    // No colours given: the model's own.
    const own = { ...mount, coat: null, mane: null };
    expect(horseColour(main, own, main.color).equals(main.color)).toBe(true);
    expect(horseColour(hair, own, main.color).equals(hair.color)).toBe(true);
  });

  it('dresses the real model: tack on, hooves and nostrils dark, forelock and mane in the mane colour', async () => {
    const bytes = readFileSync(new URL('../public/models/quaternius/Horse.glb', import.meta.url));
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const gltf = await new GLTFLoader().parseAsync(buffer, '');
    const horse = cloneSkinned(gltf.scene);
    const mount = {
      animal: 'Horse',
      coat: '#ffffff',
      mane: '#ffffff',
      cloth: '#ff0000',
      trim: null,
    } as const;
    const seat = dressHorse(horse, mount);
    const meshes: SkinnedMesh[] = [];
    horse.traverse((o) => {
      if (o instanceof SkinnedMesh) meshes.push(o as SkinnedMesh);
    });
    expect(meshes.map((m) => m.name)).toEqual(['HorseBody']);
    const mesh = meshes[0]!;
    const g = mesh.geometry;
    const pos = g.getAttribute('position');
    const col = g.getAttribute('color');
    const bones = mesh.skeleton.bones.map((b) => b.name);
    const near = (v: number, hex: string): boolean =>
      `#${new Color(col.getX(v), col.getY(v), col.getZ(v)).getHexString()}` === hex;
    let hooves = 0;
    let nostrils = 0;
    let red = 0;
    let lightHead = 0;
    for (let v = 0; v < pos.count; v++) {
      if (near(v, '#2a221d')) {
        hooves++;
        // Only at the bottom of the legs (the model is ~6.9 tall, its knees at ~1.7).
        expect(pos.getZ(v)).toBeLessThan(1);
      }
      if (near(v, '#141110')) {
        nostrils++;
        // At the nose, down the face: never up at the poll.
        expect(pos.getZ(v)).toBeLessThan(6);
      }
      if (near(v, '#ff0000')) red++;
      // The poll (ears, forelock): all in the (white) coat and mane colours, none dark.
      if (pos.getZ(v) > 6.5) {
        lightHead++;
        expect(col.getX(v)).toBeGreaterThan(0.8);
      }
    }
    expect(hooves, 'hooves').toBeGreaterThan(30);
    expect(nostrils, 'nostrils').toBeGreaterThan(0);
    expect(red, 'blanket').toBeGreaterThan(20);
    expect(lightHead, 'forelock').toBeGreaterThan(0);
    // The seat is on the back, well up the horse (bind space: z up).
    const torso = bones.indexOf('Torso');
    const bind = seat!.clone().applyMatrix4(mesh.skeleton.boneInverses[torso]!.clone().invert());
    expect(bind.z).toBeGreaterThan(0.6 * 6.9);
  });

  it("becomes one smooth, vertex-coloured mesh on the same skeleton, coat in the mount's colours", () => {
    const bone = new Bone();
    bone.name = 'Body';
    const skeleton = new Skeleton([bone]);
    const part = (name: string, color: string, z: number): SkinnedMesh => {
      const g = new BufferGeometry();
      // A flat-shaded triangle: each corner given twice, as a hard-edged export would.
      const p = [0, 0, z, 0.001, 0, z, 0, 0.001, z];
      g.setAttribute('position', new BufferAttribute(new Float32Array([...p, ...p]), 3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array(18).fill(1), 3));
      g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(24), 4));
      g.setAttribute('skinWeight', new BufferAttribute(new Float32Array(24).fill(0.25), 4));
      g.setIndex([0, 1, 2, 3, 4, 5]);
      const m = new SkinnedMesh(g, new MeshStandardMaterial({ name, color }));
      m.bind(skeleton);
      return m;
    };
    const horse = new Group();
    const holder = new Group();
    horse.add(holder);
    holder.add(bone, part('Main', '#804020', 0.035), part('Hair', '#101010', 0.04));
    dressHorse(horse, { animal: 'Horse', coat: '#fefefe', mane: null, cloth: null, trim: null });
    const meshes: SkinnedMesh[] = [];
    horse.traverse((o) => {
      if (o instanceof SkinnedMesh) meshes.push(o as SkinnedMesh);
    });
    expect(meshes).toHaveLength(1);
    const [mesh] = meshes;
    expect(mesh!.skeleton).toBe(skeleton);
    expect((mesh!.material as MeshStandardMaterial).vertexColors).toBe(true);
    // The doubled corners are welded: 3 vertices a part.
    const color = mesh!.geometry.getAttribute('color');
    expect(color.count).toBe(6);
    // The coat part took the (white) coat, the mane part kept its own near-black.
    expect(Math.min(color.getX(0), color.getY(0), color.getZ(0))).toBeGreaterThan(0.7);
    expect(Math.max(color.getX(3), color.getY(3), color.getZ(3))).toBeLessThan(0.05);
  });

  it('is dressed in a saddle and blanket on its saddle bone, with the seat on top', () => {
    const names = ['Body', 'Torso', 'Shoulders'].map(nodeName);
    const bones = names.map((n) => {
      const b = new Bone();
      b.name = n;
      return b;
    });
    bones[0]!.add(bones[1]!);
    bones[1]!.add(bones[2]!);
    // Spine along -y at z = 0.03, as in the model.
    bones[1]!.position.set(0, 0.006, 0.03);
    bones[2]!.position.set(0, -0.008, 0);
    bones[0]!.updateMatrixWorld(true);
    const skeleton = new Skeleton(bones);
    // A coat "barrel": a ring of points around the spine.
    const pts: number[] = [];
    for (let a = 0; a < 16; a++)
      for (const y of [-0.004, 0, 0.004])
        pts.push(
          Math.cos((a / 16) * Math.PI * 2) * 0.007,
          y,
          0.024 + Math.sin((a / 16) * Math.PI * 2) * 0.008,
        );
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(pts.length), 3));
    g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array((pts.length / 3) * 4), 4));
    g.setAttribute('skinWeight', new BufferAttribute(new Float32Array((pts.length / 3) * 4).fill(0.25), 4));
    g.setIndex([...Array(pts.length / 3 - 2).keys()].flatMap((i) => [i, i + 1, i + 2]));
    const coat = new SkinnedMesh(g, new MeshStandardMaterial({ name: 'Main', color: '#804020' }));
    coat.bind(skeleton);
    const horse = new Group();
    horse.add(bones[0]!, coat);
    const mount = { animal: 'Horse', coat: null, mane: null, cloth: '#2f4a6b', trim: '#d9a845' } as const;
    const seat = dressHorse(horse, mount)!;
    const mesh = horse.children.find((o) => o instanceof SkinnedMesh) as SkinnedMesh;
    const n = mesh.geometry.getAttribute('position').count;
    // The tack is added, light (well under a thousand vertices), and weighted to the saddle bone.
    expect(n).toBeGreaterThan(48);
    expect(n).toBeLessThan(1000);
    const si = mesh.geometry.getAttribute('skinIndex');
    const sw = mesh.geometry.getAttribute('skinWeight');
    const saddle = skeleton.bones.findIndex((b) => b.name === nodeName('Torso'));
    // Every tack vertex (all but the 48 welded coat points) hangs wholly on the saddle bone.
    let tack = 0;
    for (let v = 0; v < n; v++)
      if (
        si.getX(v) === saddle &&
        sw.getX(v) === 1 &&
        sw.getY(v) === 0 &&
        sw.getZ(v) === 0 &&
        sw.getW(v) === 0
      )
        tack++;
    expect(tack).toBe(n - 48);
    // The seat, in the saddle bone's frame. Along: 28% of the way from Torso (y 0.006) to Shoulders
    // (y -0.002). Up: on top of the blanket, the barrel's top (0.032) plus clearance and seat, which
    // scale with the horse's height (0.032 here, so u = 0.032 / 0.048). The bone is at (0, 0.006, 0.03).
    const u = 0.032 / 0.048;
    expect(seat.x).toBeCloseTo(0, 6);
    expect(seat.y).toBeCloseTo(0.006 - 0.008 * 0.28 - 0.006, 6);
    expect(seat.z).toBeCloseTo(0.032 + 0.0004 * u + 0.0012 * u - 0.03, 6);
  });

  it("measures a rider's height by body and headgear, not by a weapon held up", () => {
    const root = new Group();
    const head = new Bone();
    head.name = 'head';
    const hand = new Bone();
    hand.name = nodeName('handslot.r');
    root.add(head, hand);
    const helmet = new Mesh();
    head.add(helmet);
    const spear = new Mesh();
    hand.add(spear);
    expect(figureMesh(new SkinnedMesh())).toBe(true);
    expect(figureMesh(helmet)).toBe(true);
    expect(figureMesh(spear)).toBe(false);
  });
});
describe('MountRig', () => {
  /** Every job a clip: the rig's optional idle variants and shies are covered too. */
  const FULL = {
    idle: 'Idle',
    idleShift: 'IdleShift',
    idleLow: 'IdleLow',
    walk: 'Walk',
    gallop: 'Gallop',
    death: 'Death',
    hitLeft: 'HitLeft',
    hitRight: 'HitRight',
  } as const;
  const clip = (name: string, len: number): AnimationClip =>
    new AnimationClip(name, len, [new NumberKeyframeTrack('Body.position[x]', [0, len], [0, 1])]);
  const make = (seed = 0) => {
    const root = new Group();
    const body = new Bone();
    body.name = 'Body';
    root.add(body);
    const mixer = new AnimationMixer(root);
    const clips = new Map<string, AnimationClip>(Object.values(FULL).map((n) => [n, clip(n, 1)]));
    const rig = new MountRig(mixer, clips, root, 1, seed, FULL);
    const running = (name: string): boolean => {
      const a = mixer.existingAction(clips.get(name)!, root);
      return !!a && a.isRunning() && a.getEffectiveWeight() > 0.5;
    };
    const weight = (name: string): number => {
      const a = mixer.existingAction(clips.get(name)!, root);
      return a?.isScheduled() && a.enabled ? a.getEffectiveWeight() : 0;
    };
    const standing = (): boolean => [FULL.idle, FULL.idleShift, FULL.idleLow].some((n) => running(n));
    const step = (sec: number): void => {
      for (let t = 0; t < sec; t += 0.05) {
        mixer.update(0.05);
        rig.update();
      }
    };
    return { root, body, rig, mixer, clips, running, weight, standing, step };
  };

  it('stands, walks or gallops with the travel speed', () => {
    const { rig, running, standing, step } = make();
    step(0.1);
    expect(standing()).toBe(true);
    rig.gait(0.3);
    step(0.4);
    expect(running(FULL.walk)).toBe(true);
    expect(standing()).toBe(false);
    rig.gait(2.4);
    step(0.4);
    expect(running(FULL.gallop)).toBe(true);
    rig.gait(0);
    step(0.5);
    expect(standing()).toBe(true);
  });

  it('sets off above a small speed and stops only near zero, so an easing turn never flickers', () => {
    const { rig, running, standing, step } = make();
    rig.gait(0.1);
    step(0.3);
    expect(standing()).toBe(true);
    rig.gait(0.3);
    step(0.3);
    expect(running(FULL.walk)).toBe(true);
    rig.gait(0.1);
    step(0.3);
    expect(running(FULL.walk)).toBe(true);
    rig.gait(0.02);
    step(0.4);
    expect(standing()).toBe(true);
  });

  it('shifts its weight or lowers its head now and then while it stands', () => {
    const { running, step } = make(3);
    let varied = false;
    for (let i = 0; i < 40 && !varied; i++) {
      step(0.5);
      varied = running(FULL.idleShift) || running(FULL.idleLow);
    }
    expect(varied).toBe(true);
  });

  it('flinches and returns to its stance, falls when the rider dies and stands up on a revive', () => {
    const { rig, running, weight, standing, step } = make();
    rig.flinch(1);
    step(0.2);
    expect(running(FULL.hitLeft)).toBe(true);
    step(1.2);
    expect(standing()).toBe(true);
    rig.die();
    rig.gait(2.4);
    step(0.5);
    expect(running(FULL.death)).toBe(true);
    expect(running(FULL.gallop)).toBe(false);
    // Dead: blows no longer move it.
    rig.flinch(1);
    step(0.1);
    expect(running(FULL.hitLeft)).toBe(false);
    rig.revive();
    step(0.5);
    expect(running(FULL.idle)).toBe(true);
    expect(weight(FULL.death)).toBe(0);
  });

  it('only shies while standing, and a step forward cuts a flinch short', () => {
    const { rig, running, weight, step } = make();
    rig.gait(2.4);
    step(0.3);
    rig.flinch(-1);
    step(0.1);
    expect(running(FULL.hitRight)).toBe(false);
    rig.gait(0);
    step(0.4);
    rig.flinch(-1);
    step(0.1);
    expect(running(FULL.hitRight)).toBe(true);
    rig.gait(0.3);
    step(0.4);
    expect(weight(FULL.hitRight)).toBe(0);
    expect(running(FULL.walk)).toBe(true);
  });

  it('keeps the rider in the saddle as the horse moves, throws it off when it dies, seats it on a revive', () => {
    const { root, body, rig, step } = make();
    const rider = new Group();
    root.add(rider);
    body.position.set(0, 1, 0);
    rider.position.set(0, 1.5, 0);
    rig.carry(rider, body);
    // The saddle bone rises and pitches: the rider follows, without the bone's scale.
    body.position.y = 1.2;
    body.rotation.x = 0.1;
    body.scale.set(1, 0.5, 1);
    step(0.05);
    // The seat point rides the bone (half as far above it, as the bone is squashed); the rider
    // itself keeps its own scale.
    expect(rider.position.y).toBeCloseTo(1.2 + 0.25 * Math.cos(0.1), 3);
    expect(rider.scale.y).toBe(1);
    expect(rider.quaternion.angleTo(new Quaternion())).toBeCloseTo(0.1, 2);
    rig.die();
    step(0.6);
    // On the ground, a little behind, upright.
    expect(rider.position.y).toBeCloseTo(0, 5);
    expect(rider.position.z).toBeLessThan(0);
    expect(rider.quaternion.angleTo(new Quaternion())).toBeCloseTo(0, 5);
    rig.revive();
    step(0.05);
    expect(rider.position.y).toBeCloseTo(1.2 + 0.25 * Math.cos(0.1), 3);
  });

  it("turns the rider with the saddle bone, not with the horse's squash", () => {
    const { root, rig, step } = make();
    // A squashed horse node under the root, and the saddle bone under it.
    const squash = new Group();
    squash.scale.set(1.2, 0.8, 0.9);
    root.add(squash);
    const saddle = new Bone();
    saddle.position.set(0, 1, 0);
    squash.add(saddle);
    const rider = new Group();
    root.add(rider);
    rider.position.set(0, 1.2, 0);
    rig.carry(rider, saddle);
    saddle.rotation.x = 0.3;
    step(0.05);
    expect(rider.quaternion.angleTo(saddle.quaternion)).toBeCloseTo(0, 6);
    // The seat point still rides the squashed body.
    const expected = new Vector3(0, 0.5, 0).applyQuaternion(saddle.quaternion).add(new Vector3(0, 1, 0));
    expected.multiply(squash.scale);
    expect(rider.position.distanceTo(expected)).toBeLessThan(1e-6);
  });

  it('changes gait in step: the front-left touchdown lines up across walk and gallop', () => {
    const { rig, mixer, clips, step } = make();
    rig.gait(0.3);
    step(0.3);
    const walk = mixer.existingAction(clips.get(FULL.walk)!, undefined)!;
    const phase = walk.time / walk.getClip().duration;
    rig.gait(2);
    const gallop = mixer.existingAction(clips.get(FULL.gallop)!, undefined)!;
    const expected = (((phase - HORSE_STRIDE.walk + HORSE_STRIDE.gallop) % 1) + 1) % 1;
    expect(gallop.time / gallop.getClip().duration).toBeCloseTo(expected, 6);
  });

  it('gallops from 0.6 cells a second and walks again only below 0.5', () => {
    const { rig, running, step } = make();
    rig.gait(0.65);
    step(0.4);
    expect(running(FULL.gallop)).toBe(true);
    rig.gait(0.55);
    step(0.4);
    expect(running(FULL.gallop)).toBe(true);
    rig.gait(0.45);
    step(0.4);
    expect(running(FULL.walk)).toBe(true);
  });

  it('idles the same for the same seed (a replay), differently for another', () => {
    const phase = (seed: number): number => {
      const { rig, step } = make();
      rig.reseed(seed);
      step(0.05);
      return rig.idlePhase();
    };
    expect(phase(7)).toBe(phase(7));
    expect(phase(7)).not.toBe(phase(8));
  });

  it('falls with only its death playing, an idle variant mid-fade included', () => {
    const { rig, weight, running, step } = make(3);
    // Stand until a variant takes over, then die mid-crossfade.
    for (let i = 0; i < 40 && !(running(FULL.idleShift) || running(FULL.idleLow)); i++) step(0.25);
    rig.die();
    step(0.3);
    for (const name of Object.values(FULL)) if (name !== FULL.death) expect(weight(name), name).toBe(0);
  });

  it("rides the game's horse, which has no idle variants or shies: it keeps to its idle", () => {
    const root = new Group();
    const body = new Bone();
    body.name = 'Body';
    root.add(body);
    const mixer = new AnimationMixer(root);
    const names = Object.values(HORSE_CLIPS).filter((n): n is NonNullable<typeof n> => n !== null);
    const clips = new Map<string, AnimationClip>(names.map((n) => [n, clip(n, 1)]));
    const rig = new MountRig(mixer, clips, root, 1, 5);
    const idle = mixer.existingAction(clips.get(HORSE_CLIPS.idle)!, root)!;
    rig.flinch(1);
    for (let t = 0; t < 4; t += 0.05) {
      mixer.update(0.05);
      rig.update();
    }
    expect(idle.isRunning() && idle.getEffectiveWeight()).toBe(1);
    rig.die();
    mixer.update(0.5);
    rig.update();
    expect(mixer.existingAction(clips.get(HORSE_CLIPS.death)!, root)!.isRunning()).toBe(true);
  });
});
