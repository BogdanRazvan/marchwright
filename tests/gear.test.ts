import { existsSync, readFileSync } from 'node:fs';
import {
  AnimationClip,
  AnimationMixer,
  Bone,
  Group,
  NumberKeyframeTrack,
  Quaternion,
  QuaternionKeyframeTrack,
  VectorKeyframeTrack,
} from 'three';
import { describe, expect, it } from 'vitest';
import { BODY_PROPS, EXTRA_PROPS, extraProp, HORSE_CLIPS, look3d, SEAT_CLIP } from '../src/art/look3d';
import { contentDb } from '../src/content';
import { LOWER_BODY, MountRig, nodeName, seated, seatTracks, trackBone } from '../src/render3d/mount';

/** A GLB's JSON chunk. */
function glbJson(path: string): { animations?: { name: string }[]; nodes?: { name?: string }[] } {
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
    // Both thighs turned, and mirrored: their spreads are opposite.
    const [l, r] = thighs.map((t) => t.quaternion);
    expect(l!.angleTo(new Quaternion())).toBeGreaterThan(0.3);
    expect(l!.angleTo(r!)).toBeGreaterThan(0.3);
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
    const step = (sec: number): void => {
      for (let t = 0; t < sec; t += 0.05) {
        mixer.update(0.05);
        rig.update();
      }
    };
    return { rig, running, step };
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
    const { rig, running, step } = make();
    rig.flinch(1);
    step(0.2);
    expect(running(HORSE_CLIPS.hitLeft)).toBe(true);
    step(1.2);
    expect(running(HORSE_CLIPS.idle)).toBe(true);
    rig.die();
    rig.gait(2.4);
    step(0.5);
    expect(running(HORSE_CLIPS.gallop)).toBe(false);
    rig.revive();
    step(0.5);
    expect(running(HORSE_CLIPS.idle)).toBe(true);
  });
});
