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
import { BODY_PROPS, EXTRA_PROPS, extraProp, HORSE_CLIPS, look3d, SEAT_CLIP } from '../src/art/look3d';
import { contentDb } from '../src/content';
import { horseColour, oneMeshHorse } from '../src/render3d/models';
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
    for (const p of Object.values(EXTRA_PROPS))
      expect(has(`kaykit-weapons/${p.file}.glb`), p.file).toBe(true);
    expect(has('kaykit-weapons/LICENSE-weapons-bits.txt')).toBe(true);
    expect(has('quaternius/Horse.glb')).toBe(true);
    expect(has('quaternius/LICENSE-horse.txt')).toBe(true);
  });

  it('the horse has every clip the battle view plays, and the riders their seat', () => {
    const horse = clipNames('quaternius/Horse.glb');
    for (const c of Object.values(HORSE_CLIPS)) expect(horse.has(c), c).toBe(true);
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

  it('recolours the coat keeping each swatch lighter or darker than the main coat', () => {
    const main = new MeshStandardMaterial({ name: 'Main', color: '#804020' });
    const light = new MeshStandardMaterial({ name: 'Main_Light', color: '#c06030' });
    const hooves = new MeshStandardMaterial({ name: 'Hooves', color: '#202020' });
    const mount = { animal: 'Horse', coat: '#e0e0e0', mane: null } as const;
    const lum = (c: Color): number => c.r + c.g + c.b;
    const m = horseColour(main, mount, main.color);
    expect(m.getHexString()).toBe('e0e0e0');
    expect(lum(horseColour(light, mount, main.color))).toBeGreaterThan(lum(m));
    expect(horseColour(hooves, mount, main.color).equals(hooves.color)).toBe(true);
    // No coat given: the model's own colour.
    expect(horseColour(main, { ...mount, coat: null }, main.color).equals(main.color)).toBe(true);
  });

  it('merges its parts into one vertex-coloured mesh on the same skeleton', () => {
    const bone = new Bone();
    bone.name = 'Body';
    const skeleton = new Skeleton([bone]);
    const part = (name: string, color: string): SkinnedMesh => {
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(new Float32Array(9), 3));
      g.setAttribute('normal', new BufferAttribute(new Float32Array(9), 3));
      g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(12), 4));
      g.setAttribute('skinWeight', new BufferAttribute(new Float32Array(12).fill(0.25), 4));
      g.setIndex([0, 1, 2]);
      const m = new SkinnedMesh(g, new MeshStandardMaterial({ name, color }));
      m.bind(skeleton);
      return m;
    };
    const horse = new Group();
    const holder = new Group();
    horse.add(holder);
    holder.add(bone, part('Main', '#804020'), part('Hair', '#101010'));
    oneMeshHorse(horse, { animal: 'Horse', coat: '#fefefe', mane: null });
    const meshes: SkinnedMesh[] = [];
    horse.traverse((o) => {
      if (o instanceof SkinnedMesh) meshes.push(o as SkinnedMesh);
    });
    expect(meshes).toHaveLength(1);
    const [mesh] = meshes;
    expect(mesh!.skeleton).toBe(skeleton);
    expect((mesh!.material as MeshStandardMaterial).vertexColors).toBe(true);
    const color = mesh!.geometry.getAttribute('color');
    expect(color.count).toBe(6);
    // The coat part took the coat colour, the mane part kept its own.
    expect(new Color(color.getX(0), color.getY(0), color.getZ(0)).getHexString()).toBe('fefefe');
    expect(new Color(color.getX(3), color.getY(3), color.getZ(3)).getHexString()).toBe('101010');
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
  const clip = (name: string, len: number): AnimationClip =>
    new AnimationClip(name, len, [new NumberKeyframeTrack('Body.position[x]', [0, len], [0, 1])]);
  const make = () => {
    const root = new Group();
    const body = new Bone();
    body.name = 'Body';
    root.add(body);
    const mixer = new AnimationMixer(root);
    const clips = new Map<string, AnimationClip>(Object.values(HORSE_CLIPS).map((n) => [n, clip(n, 1)]));
    const rig = new MountRig(mixer, clips, root);
    const running = (name: string): boolean => {
      const a = mixer.existingAction(clips.get(name)!, root);
      return !!a && a.isRunning() && a.getEffectiveWeight() > 0.5;
    };
    const weight = (name: string): number => {
      const a = mixer.existingAction(clips.get(name)!, root);
      return a?.enabled ? a.getEffectiveWeight() : 0;
    };
    const step = (sec: number): void => {
      for (let t = 0; t < sec; t += 0.05) {
        mixer.update(0.05);
        rig.update();
      }
    };
    return { rig, running, weight, step };
  };

  it('stands, walks or gallops with the travel speed', () => {
    const { rig, running, step } = make();
    step(0.1);
    expect(running(HORSE_CLIPS.idle)).toBe(true);
    rig.gait(0.8);
    step(0.4);
    expect(running(HORSE_CLIPS.walk)).toBe(true);
    expect(running(HORSE_CLIPS.idle)).toBe(false);
    rig.gait(2.4);
    step(0.4);
    expect(running(HORSE_CLIPS.gallop)).toBe(true);
    rig.gait(0);
    step(0.5);
    expect(running(HORSE_CLIPS.idle)).toBe(true);
  });

  it('flinches and returns to its stance, falls when the rider dies and stands up on a revive', () => {
    const { rig, running, weight, step } = make();
    rig.flinch(1);
    step(0.2);
    expect(running(HORSE_CLIPS.hitLeft)).toBe(true);
    step(1.2);
    expect(running(HORSE_CLIPS.idle)).toBe(true);
    rig.die();
    rig.gait(2.4);
    step(0.5);
    expect(running(HORSE_CLIPS.death)).toBe(true);
    expect(running(HORSE_CLIPS.gallop)).toBe(false);
    // Dead: blows no longer move it.
    rig.flinch(1);
    step(0.1);
    expect(running(HORSE_CLIPS.hitLeft)).toBe(false);
    rig.revive();
    step(0.5);
    expect(running(HORSE_CLIPS.idle)).toBe(true);
    expect(weight(HORSE_CLIPS.death)).toBe(0);
  });

  it('only shies while standing, and a step forward cuts a flinch short', () => {
    const { rig, running, weight, step } = make();
    rig.gait(2.4);
    step(0.3);
    rig.flinch(-1);
    step(0.1);
    expect(running(HORSE_CLIPS.hitRight)).toBe(false);
    rig.gait(0);
    step(0.4);
    rig.flinch(-1);
    step(0.1);
    expect(running(HORSE_CLIPS.hitRight)).toBe(true);
    rig.gait(0.8);
    step(0.4);
    expect(weight(HORSE_CLIPS.hitRight)).toBe(0);
    expect(running(HORSE_CLIPS.walk)).toBe(true);
  });
});
