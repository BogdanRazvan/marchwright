import { describe, expect, it } from 'vitest';
import { FACTION_LOOKS, HAND_DRAWN } from '../src/art/factionLooks';
import { SPRITE_DEFS } from '../src/art/sprites';
import { contentDb } from '../src/content';

/** Each faction has its own look (spec 0034). */
const units = Object.values(contentDb.units).filter((u) => FACTION_LOOKS[u.faction] !== undefined);
const kitOf = (id: string) => SPRITE_DEFS[id]?.kit;

describe('faction looks', () => {
  it('every faction has a signature', () => {
    for (const t of Object.values(contentDb.traits).filter((x) => x.kind === 'faction'))
      expect(FACTION_LOOKS[t.id], t.id).toBeDefined();
  });

  it('every sprite outside the hand-drawn pilots says what it is made of', () => {
    for (const u of units) if (!HAND_DRAWN.has(u.id)) expect(kitOf(u.id), u.id).toBeDefined();
  });

  it('no unit wears what its faction never wears', () => {
    for (const u of units) {
      const k = kitOf(u.id);
      if (!k) continue;
      const broken = FACTION_LOOKS[u.faction]!.never.filter((r) => r.test(k)).map((r) => r.label);
      expect(broken, u.id).toEqual([]);
    }
  });

  it("a faction's marks are its own: no other faction shows them", () => {
    for (const u of units) {
      const k = kitOf(u.id);
      if (!k) continue;
      for (const [faction, look] of Object.entries(FACTION_LOOKS)) {
        if (faction === u.faction) continue;
        const borrowed = look.marks.filter((r) => r.test(k)).map((r) => `${faction}: ${r.label}`);
        expect(borrowed, u.id).toEqual([]);
      }
    }
  });

  it('every unit shows a mark of its faction, except summons and the pending list', () => {
    for (const u of units) {
      const k = kitOf(u.id);
      if (!k || u.pool === 'summon') continue;
      const look = FACTION_LOOKS[u.faction]!;
      const shows = look.marks.some((r) => r.test(k));
      // A pending unit that now shows a mark leaves the list.
      expect(shows, u.id).toBe(!look.pending.includes(u.id));
    }
  });
});
