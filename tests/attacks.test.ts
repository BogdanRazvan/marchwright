import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { attackClips, isMachine, look3d, pickAttack, type Body } from '../src/art/look3d';
import { hasTiming } from '../src/render3d/clipTiming';
import { contentDb } from '../src/content';

/** Animation names stored in a KayKit body's GLB (its JSON chunk). */
const clipsOf = (() => {
  const cache = new Map<Body, Set<string>>();
  return (body: Body): Set<string> => {
    let set = cache.get(body);
    if (!set) {
      const b = readFileSync(`public/models/kaykit/${body}.glb`);
      const len = b.readUInt32LE(12);
      const json = JSON.parse(b.subarray(20, 20 + len).toString('utf8')) as {
        animations?: { name?: string }[];
      };
      set = new Set((json.animations ?? []).map((a) => a.name ?? ''));
      cache.set(body, set);
    }
    return set;
  };
})();

const units = Object.values(contentDb.units);

describe('three attack animations', () => {
  it('every unit has three different attacks, all on its body and all timed', () => {
    for (const u of units) {
      const l = look3d(u);
      const attacks = attackClips(l.clips);
      expect(new Set(attacks).size, u.id).toBe(3);
      // A machine's clips are the forge's own, timed by their release (spec 0047).
      if (isMachine(l)) continue;
      for (const clip of attacks) {
        expect(clipsOf(l.body).has(clip), `${u.id}: ${clip} on ${l.body}`).toBe(true);
        expect(hasTiming(clip), `${u.id}: ${clip} timing`).toBe(true);
      }
    }
  });

  it('picks each attack about a third of the time', () => {
    const clips = look3d(units[0]!).clips;
    const counts = new Map<string, number>();
    let n = 0;
    for (let uid = 1; uid <= 40; uid++)
      for (let tick = 0; tick < 1500; tick += 3) {
        const c = pickAttack(clips, uid, tick);
        counts.set(c, (counts.get(c) ?? 0) + 1);
        n++;
      }
    expect(counts.size).toBe(3);
    for (const c of counts.values()) expect(Math.abs(c / n - 1 / 3)).toBeLessThan(0.02);
  });

  it('is the same pick for the same unit and tick (replays match)', () => {
    const clips = look3d(units[0]!).clips;
    expect(pickAttack(clips, 7, 123)).toBe(pickAttack(clips, 7, 123));
  });
});
