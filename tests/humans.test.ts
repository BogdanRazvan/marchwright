import { describe, expect, it } from 'vitest';
import { isMachine, look3d } from '../src/art/look3d';
import { hslOf, humanClipFor, SHAPE_SPAN } from '../src/art/human';
import { contentDb } from '../src/content';

// Machines (spec 0047) are not people.
const units = Object.values(contentDb.units).filter((u) => !isMachine(look3d(u)));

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

describe('character engine (spec 0022)', () => {
  const humans = units.flatMap((u) => {
    const h = look3d(u).human;
    return h ? [{ id: u.id, faction: u.faction, h }] : [];
  });

  it('every outfit has two colours that differ', () => {
    for (const { id, h } of humans) {
      expect(h.cloth2.toLowerCase(), id).not.toBe(h.cloth.toLowerCase());
      const [, s, l] = hslOf(h.cloth);
      expect(l, id).toBeGreaterThanOrEqual(0.2);
      expect(s, id).toBeLessThanOrEqual(0.56);
    }
  });

  it('body shapes stay inside their spans and vary within a faction', () => {
    const byFaction = new Map<string, Set<string>>();
    const count = new Map<string, number>();
    for (const { id, faction, h } of humans) {
      count.set(faction, (count.get(faction) ?? 0) + 1);
      for (const k of Object.keys(SHAPE_SPAN) as (keyof typeof SHAPE_SPAN)[]) {
        const [lo, hi] = SHAPE_SPAN[k];
        const v = h.shape[k];
        expect(v, `${id} ${k}`).toBeGreaterThanOrEqual(lo - 1e-9);
        expect(v, `${id} ${k}`).toBeLessThanOrEqual(hi + 1e-9);
      }
      const set = byFaction.get(faction) ?? new Set<string>();
      set.add(`${h.shape.chest}|${h.shape.width}|${h.shape.height}`);
      byFaction.set(faction, set);
    }
    // A small faction (the Northmen's one line, spec 0033) needs every body different instead.
    for (const [f, set] of byFaction)
      expect(set.size, f).toBeGreaterThanOrEqual(Math.min(4, count.get(f) ?? 0));
  });

  it('no two humans of a faction share outfit, colours, hair, skin, shape and gear', () => {
    const seen = new Map<string, string>();
    for (const { id, faction, h } of humans) {
      const k = [
        faction,
        h.outfit,
        h.cloth,
        h.cloth2,
        h.hair,
        h.skin,
        h.shape.chest,
        h.shape.height,
        [...h.gear].sort().join('+'),
      ].join('|');
      expect(seen.get(k), `${id} repeats ${seen.get(k) ?? ''}`).toBeUndefined();
      seen.set(k, id);
    }
  });
});
