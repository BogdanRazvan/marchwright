import { describe, expect, it } from 'vitest';
import { look3d } from '../src/art/look3d';
import { humanClipFor } from '../src/art/human';
import { contentDb } from '../src/content';

const units = Object.values(contentDb.units);

describe('Quaternius humans (spec 0021)', () => {
  it('robots stay on KayKit bodies; most other units are humans', () => {
    for (const u of units.filter((x) => x.faction === 'robots')) {
      expect(look3d(u).human, u.id).toBeNull();
    }
    const people = units.filter((x) => x.faction !== 'robots');
    const humans = people.filter((u) => look3d(u).human !== null);
    expect(humans.length / people.length).toBeGreaterThan(0.6);
  });

  it('a hooded human has no hair and no separate helmet', () => {
    for (const u of units) {
      const h = look3d(u).human;
      if (!h?.hood) continue;
      expect(h.outfit, u.id).toBe('Ranger');
      expect(
        h.gear.some((g) => /Helmet|Hat/.test(g)),
        u.id,
      ).toBe(false);
    }
  });

  it('only male humans wear beards, and tints are hex colours', () => {
    for (const u of units) {
      const h = look3d(u).human;
      if (!h) continue;
      if (h.beard) expect(h.sex, u.id).toBe('Male');
      for (const c of [h.skin, h.cloth, h.hairColor]) expect(c, u.id).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it('every clip job maps to a library animation', () => {
    for (const job of [
      'idle',
      'run',
      'attack',
      'attack2',
      'attack3',
      'cast',
      'hit',
      'death',
      'dodge',
      'victory',
    ]) {
      expect(humanClipFor(job, false, false)).toMatch(/^[A-Z]/);
    }
    expect(humanClipFor('attack', false, true)).toBe('Spell_Simple_Shoot');
    expect(humanClipFor('attack', true, false)).toBe('Pistol_Shoot');
  });
});
