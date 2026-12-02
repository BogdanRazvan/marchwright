import { InterpolateDiscrete, Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { MACHINE_CLIPS, type Clips } from '../src/art/look3d';
import { bakeAmmo, bakeMachine, bendWeight, piecesOf } from '../src/forge/machines/bake';
import { machine, machineProblems, MACHINE_IDS, releaseFraction } from '../src/forge/machines/index';
import { livingPoses, motionLength, restHeight, sweepRadius } from '../src/forge/machines/kinematics';
import { REQUIRED_BONES } from '../src/forge/machines/types';
import { contactOf, cockedOf } from '../src/render3d/clipTiming';
import { ammoGeometry, buildMachine, machineClipDuration, machineRelease } from '../src/render3d/machines';
import { PIXEL } from '../src/render3d/pixel';

const FIRING = ['attack', 'attack2', 'attack3', 'cast'] as const;
const STILL = ['idle', 'run', 'guard', 'dodge', 'dodgeRight', 'dodgeBack', 'victory'] as const;
const scaleOf = (id: (typeof MACHINE_IDS)[number]): number => {
  const m = machine(id);
  return m.model.rig.footprint / (2 * sweepRadius(m.model, livingPoses(m)));
};

describe('machine rigs (spec 0047)', () => {
  for (const id of MACHINE_IDS) {
    const m = machine(id);

    it(`${id}: one root, known parents, no loops, the bones it must have, sound motions`, () => {
      expect(machineProblems(m)).toEqual([]);
      const names = m.model.rig.bones.map((b) => b.name);
      for (const b of REQUIRED_BONES[id]) expect(names).toContain(b);
    });

    it(`${id}: no mesh spans two bones but a bend, whose weight runs from one bone to the other`, () => {
      for (const g of piecesOf(m.model)) {
        const first = g.parts[0];
        if (!first) continue;
        if ('bend' in first.follow) {
          expect(g.parts.length).toBe(1);
          const { a, b } = first.follow;
          expect(bendWeight(a, b, a)).toBe(1);
          expect(bendWeight(a, b, b)).toBe(0);
          const mid: [number, number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
          expect(bendWeight(a, b, mid)).toBeCloseTo(0.5, 6);
        } else {
          const bone = first.follow.bone;
          for (const p of g.parts) expect('bone' in p.follow && p.follow.bone, g.key).toBe(bone);
        }
      }
      for (const piece of bakeMachine(m.model)) {
        if (!piece.weights) continue;
        for (const w of piece.weights) {
          expect(w).toBeGreaterThanOrEqual(0);
          expect(w).toBeLessThanOrEqual(1);
        }
      }
    });

    it(`${id}: every job has a motion; the still ones hold the rest pose`, () => {
      for (const job of Object.keys(MACHINE_CLIPS) as (keyof Clips)[])
        expect(m.motions[job], job).toBeDefined();
      for (const job of STILL) for (const k of m.motions[job].keys) expect(k.pose, job).toEqual({});
    });

    it(`${id}: each shot lets go inside its motion, hides the ammo there and reloads by the end`, () => {
      for (const job of FIRING) {
        const motion = m.motions[job];
        expect(motion.release, job).toBeGreaterThan(0);
        expect(motion.release, job).toBeLessThan(motionLength(motion));
        expect(releaseFraction(motion)).toBeCloseTo((motion.release ?? 0) / motionLength(motion), 9);
      }
      // The three attacks differ a little; the ability is slower.
      const lens = (['attack', 'attack2', 'attack3'] as const).map((j) => motionLength(m.motions[j]));
      expect(new Set(lens).size).toBe(3);
      expect(motionLength(m.motions.cast)).toBeGreaterThan(Math.max(...lens));
    });

    it(`${id}: bakes the same every time, within 60k triangles`, () => {
      const a = bakeMachine(m.model);
      const b = bakeMachine(m.model);
      const tris = a.reduce((s, p) => s + p.indices.length / 3, 0);
      expect(tris).toBeLessThanOrEqual(60000);
      expect(a.length).toBe(b.length);
      a.forEach((p, i) => expect(p.positions).toEqual(b[i]?.positions));
    });

    it(`${id}: the ammo bakes alone, centred, for the projectile`, () => {
      const ammo = bakeAmmo(m.model);
      const all = bakeMachine(m.model).filter((p) => p.bone === 'ammo');
      expect(ammo.indices.length).toBe(all.reduce((s, p) => s + p.indices.length, 0));
      let cx = 0;
      for (let i = 0; i < ammo.positions.length; i += 3) cx = Math.max(cx, Math.abs(ammo.positions[i] ?? 0));
      expect(cx).toBeLessThan(0.3);
      const g = ammoGeometry(id);
      g.computeBoundingSphere();
      expect(g.boundingSphere?.radius ?? 0).toBeLessThan(0.3);
      expect(g.boundingSphere?.radius ?? 0).toBeGreaterThan(0.02);
    });

    it(`${id}: strings and slings stay at least two art pixels thick`, () => {
      const s = scaleOf(id);
      for (const p of m.model.parts) {
        if (!('bend' in p.follow)) continue;
        const { a, b } = p.follow;
        const r = (p.shape.box[3] - p.shape.box[0] - Math.abs(a[0] - b[0])) / 2;
        expect(2 * r * s).toBeGreaterThanOrEqual(2 * PIXEL.worldPerPixel);
      }
    });
  }

  it('each fits its cell at every turn and through every living motion, growing by star', () => {
    const fp = MACHINE_IDS.map((id) => machine(id).model.rig.footprint);
    expect(fp).toEqual([...fp].sort((a, b) => a - b));
    expect(new Set(fp).size).toBe(3);
    for (const id of MACHINE_IDS) {
      const m = machine(id);
      expect(2 * sweepRadius(m.model, livingPoses(m)) * scaleOf(id)).toBeLessThanOrEqual(1);
    }
    const heights = MACHINE_IDS.map((id) => restHeight(machine(id).model) * scaleOf(id));
    expect(heights[2]).toBe(Math.max(...heights));
  });
});

describe('machines in the scene (spec 0047)', () => {
  it('builds a node tree whose clips name only its nodes, the ammo hidden by a stepped scale', () => {
    for (const id of MACHINE_IDS) {
      const built = buildMachine(id, MACHINE_CLIPS);
      const names = new Set<string>();
      built.root.traverse((o) => names.add(o.name));
      for (const clip of built.clips.values())
        for (const t of clip.tracks)
          expect(names.has(t.name.split('.')[0] ?? ''), `${id} ${t.name}`).toBe(true);
      const fire = built.clips.get(MACHINE_CLIPS.attack);
      const hide = fire?.tracks.find((t) => t.name === 'machine_ammo.scale');
      expect(hide?.getInterpolation()).toBe(InterpolateDiscrete);
      expect(built.clips.size).toBe(new Set(Object.values(MACHINE_CLIPS)).size);
    }
  });

  it('aim turns only the top: the base keeps the yaw it started with', () => {
    const built = buildMachine('catapult', MACHINE_CLIPS);
    built.aim(Math.PI);
    built.aim(Math.PI + 0.7);
    expect(built.root.rotation.y).toBeCloseTo(Math.PI, 9);
    let aim: Object3D | undefined;
    built.root.traverse((o) => {
      if (o.name === 'machine_aim') aim = o;
    });
    expect(aim?.rotation.y).toBeCloseTo(0.7, 9);
    expect(aim?.children.map((c) => c.name)).toContain('machine_turret');
  });

  it('clip lengths and release timing come from the machine motions', () => {
    const look = { machine: 'trebuchet' as const, clips: MACHINE_CLIPS };
    const m = machine('trebuchet');
    expect(machineClipDuration('trebuchet', MACHINE_CLIPS, MACHINE_CLIPS.attack)).toBe(
      motionLength(m.motions.attack),
    );
    expect(machineClipDuration('trebuchet', MACHINE_CLIPS, 'Nope')).toBe(0);
    expect(contactOf(look, MACHINE_CLIPS.attack)).toBeCloseTo(releaseFraction(m.motions.attack), 9);
    expect(cockedOf(look, MACHINE_CLIPS.attack)).toBeCloseTo(0.7 * releaseFraction(m.motions.attack), 9);
    expect(machineRelease('trebuchet', MACHINE_CLIPS, MACHINE_CLIPS.idle)).toBe(0.4);
    // People keep the measured table.
    expect(contactOf({ machine: null, clips: MACHINE_CLIPS }, '1H_Melee_Attack_Chop')).toBe(0.55);
  });
});

describe('a machine unit (spec 0047)', () => {
  it('is drawn by the machine rig whatever the sculpt toggle says, rigid, framed by its size', async () => {
    const { createUnitModel, setSculpt, clipDuration } = await import('../src/render3d/models');
    const { contentDb } = await import('../src/content');
    const { look3d } = await import('../src/art/look3d');
    const someone = Object.values(contentDb.units).find((u) => u.faction === 'templars');
    if (!someone) throw new Error('no templar');
    const look = {
      ...look3d(someone),
      machine: 'ballista' as const,
      clips: MACHINE_CLIPS,
      figure: null,
      human: null,
    };
    setSculpt(false);
    try {
      const m = createUnitModel(look);
      expect(m.rigid).toBe(true);
      expect(m.aim).toBeTypeOf('function');
      expect(m.root.name).toBe('machine');
      expect(m.frame ?? 0).toBeGreaterThanOrEqual(m.height);
      expect(clipDuration(look.body, MACHINE_CLIPS.attack, look)).toBe(
        motionLength(machine('ballista').motions.attack),
      );
    } finally {
      setSculpt(true);
    }
  });
});
