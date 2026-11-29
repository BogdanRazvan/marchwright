import { describe, expect, it } from 'vitest';
import { look3d } from '../src/art/look3d';
import { SCULPT_PILOT } from '../src/art/sculpt';
import { contentDb } from '../src/content';
import { bake } from '../src/forge/bake';
import { meshParts } from '../src/forge/mesher';
import { modelFigure } from '../src/forge/model';
import { lengthOf, motionsFor, stanceOf, type Stance } from '../src/forge/motion';
import { BONES, PARENT, rigFor } from '../src/forge/rig';
import { capsule, place, sphere } from '../src/forge/sdf';

describe('forge mesher (spec 0024)', () => {
  it('meshes a sphere within a fraction of a cell, every face outward', () => {
    const m = meshParts(
      [
        { shape: place(sphere(0.5), [0, 1, 0]), k: 0 },
        { shape: capsule([0.3, 1, 0], [1, 1.2, 0], 0.1, 0.05), k: 0.08 },
      ],
      0.02,
    );
    let err = 0;
    for (let i = 0; i < m.positions.length / 3; i++) {
      const x = m.positions[i * 3] ?? 0;
      const y = (m.positions[i * 3 + 1] ?? 0) - 1;
      const z = m.positions[i * 3 + 2] ?? 0;
      if (x < 0.2) err = Math.max(err, Math.abs(Math.hypot(x, y, z) - 0.5));
    }
    expect(err).toBeLessThan(0.005);
    // Signed volume is positive only when the faces wind outward.
    let vol = 0;
    const p = (i: number): [number, number, number] => [
      m.positions[i * 3] ?? 0,
      m.positions[i * 3 + 1] ?? 0,
      m.positions[i * 3 + 2] ?? 0,
    ];
    for (let t = 0; t < m.indices.length; t += 3) {
      const [a, b, c] = [p(m.indices[t] ?? 0), p(m.indices[t + 1] ?? 0), p(m.indices[t + 2] ?? 0)];
      vol +=
        (a[0] * (b[1] * c[2] - b[2] * c[1]) -
          a[1] * (b[0] * c[2] - b[2] * c[0]) +
          a[2] * (b[0] * c[1] - b[1] * c[0])) /
        6;
    }
    expect(vol).toBeGreaterThan((4 / 3) * Math.PI * 0.125 * 0.95);
  });
});

describe('forge rig and motion (spec 0024)', () => {
  it('every bone but the root has a parent listed before it', () => {
    BONES.forEach((b, i) => {
      const p = PARENT[b];
      if (b === 'root') expect(p).toBeNull();
      else expect(BONES.indexOf(p ?? 'root')).toBeLessThan(i);
    });
  });

  it('a longer-legged build stands taller', () => {
    const base = { head: 0.5, legs: 1.5, torso: 1.2, arms: 1, bulk: 1, hips: 1, hunch: 0 };
    expect(rigFor({ ...base, legs: 2.3 }, false).headCentre[1]).toBeGreaterThan(
      rigFor(base, false).headCentre[1] + 0.1,
    );
  });

  it('every stance has every move; loops end where they start', () => {
    for (const stance of ['blade', 'heavy', 'pole', 'caster', 'archer', 'gunner', 'fist'] as Stance[])
      for (const shield of [false, true]) {
        const m = motionsFor(stance, shield);
        for (const [job, motion] of Object.entries(m)) {
          expect(lengthOf(motion), `${stance} ${job}`).toBeGreaterThan(0.3);
          const ts = motion.keys.map((k) => k.t);
          expect(
            [...ts].sort((a, b) => a - b),
            `${stance} ${job}`,
          ).toEqual(ts);
          if (motion.loop)
            expect(motion.keys[0]?.pose, `${stance} ${job}`).toEqual(
              motion.keys[motion.keys.length - 1]?.pose,
            );
        }
      }
    expect(stanceOf(['1H_Wand', 'Spellbook'])).toBe('caster');
    expect(stanceOf(['1H_Axe', 'Rectangle_Shield'])).toBe('blade');
    expect(stanceOf(['Crossbow'])).toBe('gunner');
  });
});

describe('forged pilots (spec 0024)', () => {
  for (const id of SCULPT_PILOT) {
    it(`${id}: one closed, painted, skinned mesh standing on the floor`, () => {
      const def = contentDb.units[id];
      const look = def ? look3d(def) : null;
      if (!look?.figure || !look.human) throw new Error(`${id} has no figure`);
      const baked = bake(modelFigure({ figure: look.figure, human: look.human, props: look.props }));
      const n = baked.positions.length / 3;
      expect(baked.colors.length).toBe(n * 3);
      expect(baked.indices.length / 3).toBeLessThan(80000);
      for (const i of baked.indices) expect(i).toBeLessThan(n);
      let miny = Infinity;
      let maxy = -Infinity;
      for (let i = 0; i < n; i++) {
        let w = 0;
        for (let k = 0; k < 4; k++) {
          w += baked.skinWeight[i * 4 + k] ?? 0;
          expect(baked.skinIndex[i * 4 + k] ?? 0).toBeLessThan(BONES.length);
        }
        expect(w).toBeCloseTo(1, 4);
        miny = Math.min(miny, baked.positions[i * 3 + 1] ?? 0);
        maxy = Math.max(maxy, baked.positions[i * 3 + 1] ?? 0);
      }
      expect(miny).toBeGreaterThanOrEqual(-0.005);
      expect(miny).toBeLessThan(0.02);
      expect(maxy).toBeGreaterThan(1.5);
    }, 30000);
  }
});
