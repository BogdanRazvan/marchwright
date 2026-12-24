import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { composeFrame } from '../src/art/sprites/compose';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Templars have their own bodies, and the holy light grows with each star (spec 0140). */
const engines = ['ballista', 'catapult', 'trebuchet'];
const people = characters.filter(
  (c) => c.faction === 'templars' && SPRITE_DEFS[c.id] && !engines.includes(c.id),
);
const def = (id: string) => SPRITE_DEFS[id]!;
const riders = ['scout', 'knight', 'knight_brother'];

/** Pixels of gold and holy light in the first idle frame. */
const lightOf = (id: string): number => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => parts.get(p.part)!.rows)
    .flatMap((row) => [...row])
    .filter((ch) => ['gold', 'trimTemplars'].includes(d.keys[ch]?.ramp ?? '')).length;
};

describe('the Templars', () => {
  it('every person has a Templar body', () => {
    expect(people.length).toBe(18);
    for (const u of people) expect(['knight', 'yeoman', 'cleric'], u.id).toContain(def(u.id).kit?.build);
  });

  it('no two on foot share a body: they differ with their weapons left out', () => {
    // The boss is drawn at twice the size, a rider on a wider frame.
    expect(sameBodies(people.filter((u) => def(u.id).size.w === 88).map((u) => u.id))).toEqual([]);
  });

  it('the riders sit three different horses', () => {
    const horses = riders.map((id) => {
      const d = def(id);
      expect(d.kit?.mounted, id).toBe(true);
      const f = composeFrame(d, 'idle', 0);
      // The horse alone: below the rider's belt.
      return f.rgba.slice(74 * f.w * 4);
    });
    for (const [a, b] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ] as const) {
      let either = 0;
      let differ = 0;
      const [p, q] = [horses[a]!, horses[b]!];
      for (let i = 0; i < p.length; i += 4) {
        if (!p[i + 3] && !q[i + 3]) continue;
        either++;
        const gap =
          Math.abs(p[i]! - q[i]!) + Math.abs(p[i + 1]! - q[i + 1]!) + Math.abs(p[i + 2]! - q[i + 2]!);
        if (!p[i + 3] || !q[i + 3] || gap > 90) differ++;
      }
      expect(differ / either, `${riders[a]}|${riders[b]}`).toBeGreaterThan(0.33);
    }
  });

  it('a third star shines more than the first', () => {
    for (const [first, third] of [
      ['squire', 'crusader'],
      ['scout', 'knight_brother'],
      ['monk', 'cardinal'],
      ['oathsworn', 'holy_champion'],
      ['ballista', 'trebuchet'],
    ] as const)
      expect(lightOf(third), third).toBeGreaterThan(lightOf(first));
  });

  it('a shield raised to guard leaves the face in sight', () => {
    for (const id of ['squire', 'marshal', 'oathsworn', 'paladin', 'holy_champion']) {
      const d = def(id);
      const f = composeFrame(d, 'guard', 2);
      const eye = [255, 255, 255];
      // The whites of both eyes, each beside its dark pupil.
      let eyes = 0;
      for (let y = 14; y < 38; y++)
        for (let x = 12; x < 38; x++) {
          const i = (y * f.w + x) * 4;
          const white = eye.every((v, n) => f.rgba[i + n] === v);
          if (white && f.rgba[i + 4]! < 40 && f.rgba[i + 5]! < 40) eyes++;
        }
      expect(eyes, id).toBeGreaterThanOrEqual(2);
    }
  });

  it('the siege engines are drawn as engines, and wear the badge in every pose they fight in (spec 0141)', () => {
    for (const id of engines) {
      const d = def(id);
      expect(d.kit?.build, id).toBe('engine');
      for (const role of ['idle', 'run', 'attack', 'cast', 'hit'] as const)
        for (const f of d.anims[role].frames)
          expect(
            f.parts.some((p) => p.part === 'sig_templar_badge'),
            `${id} ${role}`,
          ).toBe(true);
    }
  });

  it('every frame of an engine and of a rider can be drawn, to the last of its fall (spec 0141)', () => {
    for (const id of [...engines, ...riders]) {
      const d = def(id);
      for (const [role, a] of Object.entries(d.anims))
        a.frames.forEach((_, i) => {
          const f = composeFrame(d, role as keyof typeof d.anims, i);
          expect(
            f.rgba.some((v) => v > 0),
            `${id} ${role}[${i}]`,
          ).toBe(true);
        });
    }
  });
});
