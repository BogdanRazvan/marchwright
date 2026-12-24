import { describe, expect, it } from 'vitest';
import { buildContentIndex } from '../src/core/content';
import { config } from '../src/content/config';
import { contentDb } from '../src/content';
import { battle, ctx, eventsOf, setup, uidOf } from './helpers';

/** The Northmen rune line (spec 0040): Rune Carver, Runemaster, Galdr Elder, and the rune effect. */
const units = ctx.content.db.units;
const mana = { bonus: { flat: { startingMana: 1000 } } };
const tough = { bonus: { pct: { maxHp: 2000 } } };

describe('rune line roster', () => {
  it('is one unique Mystic line of the Northmen, range 3, ending at 3 stars, offered in runs', () => {
    expect(units.rune_carver?.evolvesInto).toEqual(['runemaster']);
    expect(units.runemaster?.evolvesInto).toEqual(['galdr_elder']);
    expect(units.galdr_elder?.evolvesInto).toEqual([]);
    for (const id of ['rune_carver', 'runemaster', 'galdr_elder']) {
      const u = units[id];
      expect([u?.faction, u?.class, u?.stats.range, u?.unlocked], id).toEqual([
        'northmen',
        'mystic',
        3,
        true,
      ]);
    }
    expect(units.rune_carver?.cost).toBe(3);
  });
});

describe('Carve Runes', () => {
  it('carves its runes on free cells beside the target, on the side facing him', () => {
    const r = battle([setup('rune_carver', 3, 4, mana)], [setup('t_archer', 3, 1, tough)]);
    const first = eventsOf(r, 'runePlaced')[0]!.tick;
    const placed = eventsOf(r, 'runePlaced').filter((e) => e.tick === first);
    expect(placed).toHaveLength(2);
    for (const p of placed) expect(p.cell.y).toBe(2);
  });

  it('an enemy that walks onto a rune is rooted and hurt', () => {
    const r = battle([setup('rune_carver', 3, 6, mana)], [setup('t_mover', 3, 3, tough)]);
    const mover = uidOf(r, 't_mover', 'enemy');
    const stepped = eventsOf(r, 'runeEnded').find((e) => e.how === 'stepped');
    expect(stepped).toBeDefined();
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === mover && e.status === 'root' && e.tick === stepped?.tick,
      ),
    ).toBe(true);
  });

  it('a rune nobody steps on bursts when its time runs out, chilling the enemies next to it', () => {
    // An archer in reach stands still, so nobody steps on the runes beside it.
    const r = battle([setup('rune_carver', 3, 4, mana)], [setup('t_archer', 3, 1, tough)]);
    const dummy = uidOf(r, 't_archer', 'enemy');
    const placed = eventsOf(r, 'runePlaced')[0]!;
    const burst = eventsOf(r, 'runeEnded').find((e) => e.how === 'burst');
    expect(burst?.tick).toBe(placed.untilTick);
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === dummy && e.status === 'frost' && e.tick === burst?.tick,
      ),
    ).toBe(true);
  });

  it('a dragged enemy sets off the runes it is dragged across', () => {
    // The archer stands still; the Rune Carver carves beside it, then the Whaler drags it down the column.
    const r = battle(
      [setup('rune_carver', 3, 3, mana), setup('whaler', 3, 7, mana)],
      [setup('t_archer', 3, 0, tough)],
    );
    const archer = uidOf(r, 't_archer', 'enemy');
    const drags = new Set(
      eventsOf(r, 'unitMoved')
        .filter((e) => e.uid === archer && e.forced)
        .map((e) => e.tick),
    );
    const stepped = eventsOf(r, 'runeEnded').filter((e) => e.how === 'stepped');
    expect(stepped.length).toBeGreaterThan(0);
    expect(stepped.every((e) => drags.has(e.tick))).toBe(true);
  });

  it('runes fade when their carver dies', () => {
    const frail = { bonus: { flat: { startingMana: 1000 }, pct: { maxHp: -97 } } };
    const r = battle([setup('rune_carver', 3, 4, frail)], [setup('t_archer', 3, 1, tough)]);
    expect(eventsOf(r, 'runePlaced').length).toBeGreaterThan(0);
    expect(eventsOf(r, 'runeEnded').every((e) => e.how === 'faded')).toBe(true);
  });

  it('Runemaster: gains mana each time one of his runes goes off', () => {
    const r = battle([setup('runemaster', 3, 4, mana)], [setup('t_archer', 3, 1, tough)]);
    const me = uidOf(r, 'runemaster');
    const burst = eventsOf(r, 'runeEnded').find((e) => e.how === 'burst');
    expect(burst).toBeDefined();
    expect(eventsOf(r, 'mana').some((e) => e.uid === me && e.tick === burst?.tick)).toBe(true);
  });

  it('Runemaster: the gust throws a fighter back, and it steps on a rune walking back to the fight', () => {
    // Runes beside a fighter standing still were never stepped on (2026-12-01); the gust fixes that.
    const r = battle(
      [setup('runemaster', 3, 6, mana), setup('t_dummy', 3, 4, tough)],
      [setup('t_mover', 3, 3, tough)],
    );
    const mover = uidOf(r, 't_mover', 'enemy');
    const pushed = eventsOf(r, 'unitMoved').find((e) => e.uid === mover && e.forced);
    expect(pushed).toBeDefined();
    const placed = eventsOf(r, 'runePlaced').filter((e) => e.tick === pushed?.tick);
    expect(placed.length).toBe(3);
    const stepped = eventsOf(r, 'runeEnded').find((e) => e.how === 'stepped');
    expect(stepped).toBeDefined();
    expect(placed.some((e) => e.id === stepped?.id)).toBe(true);
  });

  it('Galdr Elder: when one rune is stepped on, all the others burst at once', () => {
    const r = battle([setup('galdr_elder', 3, 6, mana)], [setup('t_mover', 3, 3, tough)]);
    const stepped = eventsOf(r, 'runeEnded').find((e) => e.how === 'stepped');
    expect(stepped).toBeDefined();
    const bursts = eventsOf(r, 'runeEnded').filter((e) => e.how === 'burst' && e.tick === stepped?.tick);
    expect(bursts).toHaveLength(3);
  });

  it('content check: a rune needs step effects (an empty burst is a trap that fades, spec 0153)', () => {
    const u = contentDb.units.rune_carver!;
    const ability = contentDb.abilities[u.ability]!;
    const step = ability.steps[0]!;
    const rune = step.effects[0]!;
    if (rune.type !== 'rune') throw new Error('expected a rune');
    const bad = {
      ...contentDb,
      abilities: {
        ...contentDb.abilities,
        [ability.id]: { ...ability, steps: [{ ...step, effects: [{ ...rune, step: [] }] }] },
      },
    };
    expect(() => buildContentIndex(bad, config)).toThrow('rune needs step effects');
  });
});
