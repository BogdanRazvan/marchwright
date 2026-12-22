import { describe, expect, it } from 'vitest';
import {
  buildContentIndex,
  buildTree,
  ContentError,
  intoTree,
  recipeFor,
  recipeKey,
} from '../src/core/content';
import { BATTLE_STYLES, type BattleStyle } from '../src/core/defs';
import { describe as describeText } from '../src/core/text';
import { contentDb, createGameCtx } from '../src/content';
import { config } from '../src/content/config';
import { components } from '../src/content/items';

const ctx = createGameCtx();

describe('content', () => {
  it('validates', () => {
    expect(() => createGameCtx()).not.toThrow();
  });

  it('has the act 1 roster: six lines each for the first three factions, nine for the Barrow Host (spec 0052), six for the Elves', () => {
    const commons = Object.values(contentDb.units).filter((u) => u.pool === 'player' && u.stars === 1);
    const per = (f: string): number => commons.filter((u) => u.faction === f).length;
    expect([per('templars'), per('empire'), per('northmen'), per('barrow'), per('elves')]).toEqual([
      6, 6, 6, 9, 6,
    ]);
    // The Deepforge Dwarves (spec 0112): seven lines, all the way to 3 stars.
    expect(per('dwarves')).toBe(7);
    // The Sun Sultanate (spec 0114): six lines.
    expect(per('sultanate')).toBe(6);
    // The Coven (spec 0115): five lines.
    expect(per('coven')).toBe(5);
    // The Legion (spec 0116) and the Orc Warbands (spec 0117): six lines each.
    expect([per('legion'), per('orcs')]).toEqual([6, 6]);
    // The Grand Carnival (spec 0119): six lines.
    expect(per('circus')).toBe(6);
    // The Moonbound (spec 0120): six lines.
    expect(per('moonbound')).toBe(6);
    // The Dragon Cult (spec 0122): six lines.
    expect(per('cult')).toBe(6);
    // The Mirror Order (spec 0123): six lines.
    expect(per('mirror')).toBe(6);
    // The Living Library (spec 0124): six lines.
    expect(per('library')).toBe(6);
    // The Hourglass Monks (spec 0125): six lines.
    expect(per('hourglass')).toBe(6);
    // The Dreamwalkers (spec 0126): six lines.
    expect(per('dream')).toBe(6);
    // The Chess Court (spec 0127): six lines.
    expect(per('chess')).toBe(6);
    // The Bramble Pact (spec 0128) and The Unlit (spec 0129): six lines each.
    expect([per('bramble'), per('unlit')]).toEqual([6, 6]);
    expect(commons).toHaveLength(123);
    for (const cost of [1, 2, 3, 4]) expect(commons.filter((u) => u.cost === cost).length).toBeGreaterThan(0);
    // Each common upgrades one way, up to 3 stars.
    for (const level of [2, 3])
      expect(
        Object.values(contentDb.units).filter((u) => u.pool === 'player' && u.stars === level),
      ).toHaveLength(commons.length);
    expect(Object.values(contentDb.traits).filter((t) => t.kind === 'faction')).toHaveLength(20);
    expect(Object.values(contentDb.events).length).toBeGreaterThanOrEqual(6);
  });

  it('every evolution keeps faction and goes up one star; the others upgrade one way to 3 stars', () => {
    for (const u of Object.values(contentDb.units)) {
      if (u.pool !== 'player') continue;
      const oneWay = [
        'templars',
        'empire',
        'northmen',
        'barrow',
        'elves',
        'dwarves',
        'sultanate',
        'coven',
        'legion',
        'orcs',
        'circus',
        'moonbound',
        'cult',
        'mirror',
        'library',
        'hourglass',
        'dream',
        'chess',
        'bramble',
        'unlit',
      ].includes(u.faction);
      const top = oneWay ? 3 : 4;
      if (u.stars < top) expect(u.evolvesInto, u.id).toHaveLength(oneWay ? 1 : 2);
      else expect(u.evolvesInto, u.id).toHaveLength(0);
      for (const id of u.evolvesInto) {
        const e = contentDb.units[id]!;
        expect([e.faction, e.stars]).toEqual([u.faction, u.stars + 1]);
      }
    }
    // Every evolved ability renders at every level.
    for (const u of Object.values(contentDb.units)) {
      const a = contentDb.abilities[u.ability]!;
      expect(
        describeText(a.description, a, 'ability', {
          level: u.stars,
          ailments: config.ailments,
        }),
      ).not.toMatch(/[{}]/);
    }
  });

  it('rejects an evolution that changes faction', () => {
    const to = contentDb.units.squire!.evolvesInto[0]!;
    const bad = {
      ...contentDb,
      units: {
        ...contentDb.units,
        genin: { ...contentDb.units.genin!, evolvesInto: [to] },
      },
    };
    expect(() => buildContentIndex(bad, config)).toThrow(`unit genin: evolution ${to} must keep faction`);
  });

  it('rejects a targetHas filter on a trigger without an attack or ability target (spec 0033)', () => {
    const unit = contentDb.units.ulfhednar!;
    const passive = unit.passive!;
    const trigger = { ...passive.triggers![0]!, trigger: 'onDamaged' as const, targetHas: 'frost' };
    const bad = {
      ...contentDb,
      units: { ...contentDb.units, ulfhednar: { ...unit, passive: { ...passive, triggers: [trigger] } } },
    };
    expect(() => buildContentIndex(bad, config)).toThrow(
      'targetHas filters onAttack, onAttackHit, onAbilityHit or onEnemyDeath only',
    );
  });

  it('lets an evolution have different styles from the unit it evolves from', () => {
    const from = contentDb.units.genin!;
    const to = contentDb.units[from.evolvesInto[0]!]!;
    const styles = from.styles.includes('disabler') ? (['support'] as const) : (['disabler', 'dps'] as const);
    const db = { ...contentDb, units: { ...contentDb.units, [to.id]: { ...to, styles } } };
    expect(() => buildContentIndex(db, config)).not.toThrow();
  });

  it('gives every unit one or more known styles, none repeated', () => {
    for (const u of Object.values(contentDb.units)) {
      expect(u.styles.length, u.id).toBeGreaterThan(0);
      for (const s of u.styles) expect(BATTLE_STYLES, u.id).toContain(s);
      expect(new Set(u.styles).size, u.id).toBe(u.styles.length);
    }
  });

  it.each([
    [[], 'unit genin: needs at least one style'],
    [['dps', 'brawler'], 'unit genin: unknown style brawler'],
    [['tank', 'dps', 'tank'], 'unit genin: style tank listed twice'],
  ])('rejects a unit with styles %j', (styles, message) => {
    const bad = {
      ...contentDb,
      units: {
        ...contentDb.units,
        genin: { ...contentDb.units.genin!, styles: styles as unknown as BattleStyle[] },
      },
    };
    expect(() => buildContentIndex(bad, config)).toThrow(message);
  });

  it('has a recipe for every unordered pair of components, and each resolves', () => {
    const ids = Object.keys(components);
    let pairs = 0;
    for (let i = 0; i < ids.length; i++)
      for (let j = i; j < ids.length; j++) {
        const a = ids[i] as string;
        const b = ids[j] as string;
        const out = recipeFor(ctx.content, a, b);
        expect(out, `${a}+${b}`).toBeDefined();
        expect(recipeFor(ctx.content, b, a)).toBe(out);
        const item = ctx.content.db.items[out as string];
        expect(item?.tier).toBe(2);
        pairs++;
      }
    expect(pairs).toBe(21);
    // Plus the 8 higher tier recipes of spec 0102.
    expect(contentDb.recipes).toHaveLength(29);
  });

  it('has tier 3 and 4 items on Dota-like paths of two or three parts (spec 0102)', () => {
    const tierOf = (id: string): number => ctx.content.db.items[id]?.tier ?? 0;
    const higher = contentDb.recipes.filter((r) => tierOf(r.output) > 2);
    expect(higher.map((r) => r.output).sort()).toEqual([
      'briar_bastion',
      'ember_heart',
      'phoenix_plume',
      'rimelight_lantern',
      'sanguine_scythe',
      'stormcaller_pike',
      'tempest_crown',
      'worldroot_aegis',
    ]);
    expect(higher.filter((r) => tierOf(r.output) === 4)).toHaveLength(3);
    expect(higher.filter((r) => r.inputs.length === 3)).toHaveLength(3);
    // A three-part recipe is found whatever the order of its parts, and never as a pair.
    expect(ctx.content.recipeByKey.get(recipeKey(['heartstone', 'iron_plate', 'thorn_gauntlet']))).toBe(
      'briar_bastion',
    );
    expect(recipeFor(ctx.content, 'thorn_gauntlet', 'iron_plate')).toBeUndefined();
    expect(intoTree(ctx.content, 'thorn_gauntlet')).toContainEqual({
      others: ['iron_plate', 'heartstone'],
      output: 'briar_bastion',
      then: [{ others: ['runed_aegis', 'heartstone'], output: 'worldroot_aegis', then: [] }],
    });
  });

  it('combined items keep both components stats', () => {
    for (const r of contentDb.recipes) {
      const out = ctx.content.db.items[r.output];
      for (const input of r.inputs) {
        const comp = ctx.content.db.items[input];
        for (const [k, v] of Object.entries(comp?.stats.flat ?? {}))
          expect(out?.stats.flat?.[k as 'armor'] ?? 0, `${r.output}.${k}`).toBeGreaterThanOrEqual(v);
        for (const [k, v] of Object.entries(comp?.stats.pct ?? {}))
          expect(out?.stats.pct?.[k as 'armor'] ?? 0, `${r.output}.${k}`).toBeGreaterThanOrEqual(v);
      }
    }
  });

  it('builds recipe trees in both directions without assuming a tier cap', () => {
    const tree = buildTree(ctx.content, 'giantslayer');
    expect(tree.from?.map((t) => t.item)).toEqual(['whetstone', 'whetstone']);
    const into = intoTree(ctx.content, 'whetstone');
    expect(into.map((x) => x.output).sort()).toHaveLength(7);

    // A hypothetical tier 3 recipe works through the same machinery.
    const t3db = {
      ...contentDb,
      items: {
        ...contentDb.items,
        godslayer: {
          id: 'godslayer',
          name: 'Godslayer',
          tier: 3,
          stats: {},
          description: 'x',
          unlocked: true,
        },
      },
      recipes: [...contentDb.recipes, { inputs: ['giantslayer', 'bloodfang'] as const, output: 'godslayer' }],
    };
    const ix = buildContentIndex(t3db, config);
    expect(buildTree(ix, 'godslayer').from?.[0]?.from?.[0]?.item).toBe('whetstone');
    expect(intoTree(ix, 'whetstone').find((x) => x.output === 'giantslayer')?.then[0]?.output).toBe(
      'godslayer',
    );
  });

  it('rejects broken content with every problem listed', () => {
    const bad = {
      ...contentDb,
      units: {
        ...contentDb.units,
        broken: { ...contentDb.units.genin!, id: 'broken', ability: 'nope' },
      },
      recipes: [...contentDb.recipes, { inputs: ['whetstone', 'whetstone'] as const, output: 'bloodfang' }],
    };
    try {
      buildContentIndex(bad, config);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ContentError);
      const problems = (e as ContentError).problems.join('\n');
      expect(problems).toContain('unknown ability nope');
      expect(problems).toContain('duplicate inputs');
    }
  });

  it('renders every tooltip template with real numbers', () => {
    for (const a of Object.values(contentDb.abilities)) {
      const text = describeText(a.description, a, 'ability', {
        level: 1,
        ailments: config.ailments,
      });
      expect(text).not.toMatch(/[{}]/);
    }
    for (const it of Object.values(contentDb.items)) {
      expect(
        describeText(it.description, it, 'triggers', {
          level: 1,
          ailments: config.ailments,
        }),
      ).not.toMatch(/[{}]/);
    }
  });
});
