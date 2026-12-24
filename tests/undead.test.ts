import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { composeFrame } from '../src/art/sprites/compose';
import { curvedPart } from '../src/art/sprites/kit/weapons';
import { contentDb } from '../src/content';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Barrow Host is drawn as the dead, not as people in grave colours (spec 0131). */
const host = Object.values(contentDb.units).filter((u) => u.faction === 'barrow');
const kit = (id: string) => SPRITE_DEFS[id]?.kit;

describe('the Barrow Host as undead', () => {
  it('every unit has a dead body', () => {
    expect(host.length).toBe(32);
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
    // The Gravedigger was the Bone Archer with a shovel at 0.17.
    // The act bosses are drawn at twice the size.
    const close = sameBodies(host.filter((u) => SPRITE_DEFS[u.id]!.size.w === 88).map((u) => u.id));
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
