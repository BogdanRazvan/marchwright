import { describe, expect, it } from 'vitest';
import { SPRITE_DEFS } from '../src/art/sprites';
import { composeFrame } from '../src/art/sprites/compose';
import { characters } from '../src/content/characters';
import { sameBodies } from './spriteBodies';

/** The Frostborn have their own bodies, and the frost takes more of them with each star (spec 0139). */
const born = characters.filter((c) => c.faction === 'northmen');
const def = (id: string) => SPRITE_DEFS[id]!;

/** Pixels of the frost ramp's keys in the first idle frame. */
const iceOf = (id: string): number => {
  const d = def(id);
  const parts = new Map(d.parts.map((p) => [p.id, p]));
  return d.anims.idle.frames[0]!.parts.flatMap((p) => parts.get(p.part)!.rows)
    .flatMap((row) => [...row])
    .filter((ch) => ['frost', 'skinFrost'].includes(d.keys[ch]?.ramp ?? '')).length;
};

describe('the Frostborn', () => {
  it('every unit has a Frostborn body', () => {
    expect(born.length).toBe(19);
    for (const u of born) expect(['warrior', 'maiden', 'seer'], u.id).toContain(def(u.id).kit?.build);
  });

  it('no two share a body: they differ with their weapons left out', () => {
    // The boss is drawn at twice the size.
    expect(sameBodies(born.filter((u) => def(u.id).size.w === 88).map((u) => u.id))).toEqual([]);
  });

  it('a third star carries more ice than the first', () => {
    for (const [first, third] of [
      ['raider', 'frostbane'],
      ['ice_priest', 'fimbul_king'],
      ['shieldmaiden', 'brynhild'],
    ] as const)
      expect(iceOf(third), third).toBeGreaterThan(iceOf(first));
  });

  it('a thrown harpoon leaves the hand and comes back', () => {
    for (const id of ['harpooner', 'whaler', 'sea_wolf_jarl']) {
      const { attack } = def(id).anims;
      /** How much of the canvas the figure and what it holds cover. */
      const drawn = (i: number): number => {
        const f = composeFrame(def(id), 'attack', i);
        let n = 0;
        for (let k = 0; k < f.w * f.h; k++) if (f.rgba[k * 4 + 3] && !f.bare[k]) n++;
        return n;
      };
      const contact = attack.contact as number;
      const last = attack.frames.length - 1;
      expect(drawn(contact - 1) - drawn(contact), id).toBeGreaterThan(20);
      expect(drawn(last) - drawn(contact), id).toBeGreaterThan(20);
      expect(composeFrame(def(id), 'attack', last).rgba.join(), id).toBe(
        composeFrame(def(id), 'idle', 0).rgba.join(),
      );
    }
  });
});
