import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { composeFrame } from '../src/art/sprites/compose';
import { curvedPart } from '../src/art/sprites/kit/weapons';
import { contentDb } from '../src/content';
import { characters } from '../src/content/characters';

/** The Barrow Host is drawn as the dead, not as people in grave colours (spec 0131). */
const host = Object.values(contentDb.units).filter((u) => u.faction === 'barrow');
const kit = (id: string) => SPRITE_DEFS[id]?.kit;

describe('the Barrow Host as undead', () => {
  it('every unit has a dead body', () => {
    expect(host.length).toBe(30);
    for (const u of host) expect(['skeleton', 'ghost', 'rot'], u.id).toContain(kit(u.id)?.build);
  });

  it('each star looks different from the one before it', () => {
    for (const u of characters.filter((c) => c.faction === 'barrow'))
      for (const next of u.upgrade) {
        const a = SPRITE_DEFS[u.id]!;
        const b = SPRITE_DEFS[next]!;
        const idle = (d: typeof a) => composeFrame(d, 'idle', 0).rgba.join();
        expect(idle(a), `${u.id} > ${next}`).not.toBe(idle(b));
      }
  });

  it('no two share a body: they differ with their weapons left out', () => {
    // The columns of the head, trunk and legs. The Gravedigger was the Bone Archer with a shovel at 0.17.
    const [left, right] = [12, 34];
    const frames = host.map((u) => ({ id: u.id, f: composeFrame(SPRITE_DEFS[u.id]!, 'idle', 0, 'player') }));
    const close: string[] = [];
    frames.forEach((a, n) => {
      for (const b of frames.slice(n + 1)) {
        let either = 0;
        let differ = 0;
        for (let y = 0; y < a.f.h; y++)
          for (let x = left; x < right; x++) {
            const i = (y * a.f.w + x) * 4;
            const [p, q] = [a.f.rgba.subarray(i, i + 4), b.f.rgba.subarray(i, i + 4)];
            if (!p[3] && !q[3]) continue;
            either++;
            const gap = Math.abs(p[0]! - q[0]!) + Math.abs(p[1]! - q[1]!) + Math.abs(p[2]! - q[2]!);
            if (!p[3] || !q[3] || gap > 90) differ++;
          }
        if (differ / either < 0.33) close.push(`${a.id}|${b.id} ${(differ / either).toFixed(2)}`);
      }
    });
    expect(close).toEqual([]);
  });

  it('archers carry bone bows; the reapers carry scythes', () => {
    for (const id of ['bone_archer', 'deadeye', 'wraith_archer', 'risen_archer'])
      expect(kit(id)?.weapon).toBe('bonebow');
    for (const id of ['banshee', 'death_knight', 'ossuary_keeper']) expect(kit(id)?.weapon).toBe('scythe');
    expect(kit('keening_queen')?.weapon).toBe('greatscythe');
  });

  it('a ghost has clear air between its shroud and the ground', () => {
    for (const u of host.filter((h) => kit(h.id)?.build === 'ghost')) {
      const def = SPRITE_DEFS[u.id]!;
      const f = composeFrame(def, 'idle', 3);
      const filled = (y: number): number =>
        Array.from({ length: f.w }, (_, x) => f.rgba[(y * f.w + x) * 4 + 3]).filter(Boolean).length;
      // Only small wisps reach the ground line, far narrower than a body.
      expect(filled(def.anchor.y - 2), u.id).toBeLessThan(16);
    }
  });

  it('a curved weapon keeps its size at any angle', () => {
    for (const kind of ['scythe', 'greatscythe', 'sickle'] as const) {
      const area = (angle: number): number =>
        curvedPart(kind, angle, 'w').part.rows.join('').replaceAll('.', '').length;
      for (const angle of [30, 58, 90, 140, 270])
        expect(area(angle) / area(0), `${kind} ${angle}`).toBeCloseTo(1, 0);
    }
  });
});
