import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { composeFrame } from '../src/art/sprites/compose';
import type { SpriteRole } from '../src/art/sprites/types';
import { WOLF_FORMS } from '../src/art/sprites/units/moonbound';
import { SPRITE_DEFS } from '../src/art/sprites';
import { SpriteCard } from '../src/render3d/spriteFigure';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Moonbound (spec 0120): the wolf form, Moonrise, and each line's skill and passive, in battle. */
const tps = ctx.config.battle.ticksPerSecond;
const still = { bonus: { flat: { moveSpeed: -100 } } };
/** Never casts, never hits: a Moonbound that only stands there. */
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000 } } };
/** Fights, never casts: to see a passive alone. */
const noCast = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
/** A foe that never hurts anyone. */
const quietFoe = { bonus: { flat: { moveSpeed: -100, attackDamage: -100000 } } };
const dummy = (x = 3, y = 2) => setup('t_dummy', x, y, still);
const level = (ids: string[]) =>
  teamTraits(ctx.content, ids).find((t) => t.trait === 'moonbound')?.level ?? -1;
const turns = (r: BattleResult, uid: number) =>
  eventsOf(r, 'statusApplied').filter((e) => e.uid === uid && e.status === 'wolf');
const statusOn = (r: BattleResult, uid: number, status: string) =>
  eventsOf(r, 'statusApplied').filter((e) => e.uid === uid && e.status === status);
const casts = (r: BattleResult, unit: string) =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit) && !e.echo);
const maxHp = (id: string) => ctx.content.db.units[id]!.stats.maxHp;
const SIX = ['cursed_hunter', 'farmhand', 'pack_runner', 'moon_priestess', 'hulking_brute', 'alpha'];

describe('the Moonbound trait', () => {
  it('works from three Moonbound, and again from six', () => {
    expect(level(SIX.slice(0, 2))).toBe(-1);
    expect(level(SIX.slice(0, 3))).toBe(0);
    expect(level(SIX.slice(0, 5))).toBe(0);
    expect(level(SIX)).toBe(1);
  });

  it('Moonrise turns every Moonbound at once, heals and hastes them, on its interval', () => {
    const team = SIX.slice(0, 3).map((id, i) => setup(id, i * 2, 6, quiet));
    const r = fight(team, [dummy()]);
    const sec = ctx.content.db.traits.moonbound!.thresholds[0]!.triggers![0]!.intervalSec!;
    for (const id of SIX.slice(0, 3)) {
      const uid = uidOf(r, id);
      expect(turns(r, uid).map((e) => e.tick)).toEqual([sec * tps]);
      expect(statusOn(r, uid, 'moonrise')[0]?.tick).toBe(sec * tps);
    }
  });

  it('at six, the moon keeps the six tier clock', () => {
    const team = SIX.map((id, i) => setup(id, i, 6, quiet));
    const r = fight(team, [dummy()]);
    const sec = ctx.content.db.traits.moonbound!.thresholds[1]!.triggers![0]!.intervalSec!;
    expect(statusOn(r, uidOf(r, 'farmhand'), 'moonrise')[0]?.tick).toBe(sec * tps);
  });
});

describe('the curse', () => {
  it('turns a Moonbound once, under its mark, and heals it', () => {
    const r = fight([setup('farmhand', 3, 3, { ...noCast, hpPct: 60 })], [setup('t_striker', 3, 2, still)]);
    const uid = uidOf(r, 'farmhand');
    const wolf = turns(r, uid);
    expect(wolf).toHaveLength(1);
    const tick = wolf[0]!.tick;
    const hit = eventsOf(r, 'damage').filter((e) => e.target === uid && e.tick === tick);
    expect(hit.at(-1)!.hp).toBeLessThan(maxHp('farmhand') / 2);
    expect(eventsOf(r, 'heal').some((e) => e.target === uid && e.source === uid && e.tick === tick)).toBe(
      true,
    );
  });

  it('never turns at full health without the moon', () => {
    const r = fight([setup('farmhand', 3, 3, quiet)], [dummy()]);
    // Overtime's true damage wears it down at last: until then it stays human.
    const overtime = eventsOf(r, 'overtimeStarted')[0]!.tick;
    expect(turns(r, uidOf(r, 'farmhand')).filter((e) => e.tick <= overtime)).toHaveLength(0);
  });

  it('a wolf fights in reach: a turned seer walks up to an enemy she used to strike from afar', () => {
    const r = fight(
      [setup('moon_priestess', 3, 5, { bonus: { flat: { maxMana: 100000 } }, hpPct: 45 })],
      [setup('t_archer', 3, 2, still)],
    );
    const uid = uidOf(r, 'moon_priestess');
    const tick = turns(r, uid)[0]!.tick;
    const walks = eventsOf(r, 'unitMoved').filter((e) => e.uid === uid);
    expect(walks.filter((e) => e.tick < tick)).toHaveLength(0);
    expect(walks.some((e) => e.tick >= tick && !e.forced)).toBe(true);
  });
});

describe('the Cursed Hunter line', () => {
  it('Silver Arrow silvers what it hits', () => {
    const r = fight([setup('cursed_hunter', 3, 5, still)], [dummy(3, 2)]);
    const c = casts(r, 'cursed_hunter')[0]!;
    // The arrow flies first: the silver lands when it hits.
    expect(statusOn(r, uidOf(r, 't_dummy', 'enemy'), 'silvered').some((e) => e.tick >= c.tick)).toBe(true);
  });

  it('Last Quarry: on turning, he leaps at his quarry and strikes', () => {
    const r = fight(
      [setup('cursed_hunter', 3, 5, { ...noCast, hpPct: 55 })],
      [setup('t_archer', 3, 2, still)],
    );
    const uid = uidOf(r, 'cursed_hunter');
    const tick = turns(r, uid)[0]!.tick;
    const leap = eventsOf(r, 'unitMoved').find((e) => e.uid === uid && e.leap && e.tick === tick);
    expect(leap).toBeDefined();
    expect(Math.max(Math.abs(leap!.to.x - 3), Math.abs(leap!.to.y - 2))).toBe(1);
  });
});

describe('the Farmhand line', () => {
  it('Hayfork roots its target', () => {
    const r = fight([setup('farmhand', 3, 3, still)], [dummy(3, 2)]);
    const c = casts(r, 'farmhand')[0]!;
    expect(statusOn(r, uidOf(r, 't_dummy', 'enemy'), 'root').some((e) => e.tick === c.tick)).toBe(true);
  });

  it('Hunger: the wolf drinks from its bites', () => {
    const r = fight([setup('farmhand', 3, 3, { ...noCast, hpPct: 40 })], [setup('t_striker', 3, 2, still)]);
    const uid = uidOf(r, 'farmhand');
    const tick = turns(r, uid)[0]!.tick;
    const drinks = eventsOf(r, 'heal').filter((e) => e.target === uid && e.source === uid && e.tick > tick);
    expect(drinks.length).toBeGreaterThan(0);
  });

  it('the Bloodmoon Beast heals the allies beside it as it turns', () => {
    const r = fight(
      [
        setup('bloodmoon_beast', 3, 3, { ...noCast, hpPct: 40 }),
        setup('t_dummy', 4, 4, { ...still, hpPct: 50 }),
      ],
      [setup('t_striker', 3, 2, still)],
    );
    const tick = turns(r, uidOf(r, 'bloodmoon_beast'))[0]!.tick;
    const ally = uidOf(r, 't_dummy');
    expect(eventsOf(r, 'heal').some((e) => e.target === ally && e.tick === tick)).toBe(true);
  });
});

describe('the Pack Runner line', () => {
  it('Run Down leaps at the weakest enemy', () => {
    const r = fight(
      [setup('pack_runner', 1, 4)],
      [dummy(0, 1), setup('t_dummy', 6, 1, { ...still, hpPct: 30 })],
    );
    const c = casts(r, 'pack_runner')[0]!;
    const leap = eventsOf(r, 'unitMoved').find(
      (e) => e.uid === uidOf(r, 'pack_runner') && e.leap && e.tick === c.tick,
    );
    expect(leap?.to.x).toBeGreaterThanOrEqual(5);
  });

  it('Pack Hunting bites harder for each Moonbound beside the prey', () => {
    const hits = (team: BattleUnitSetup[]) => {
      const r = fight(team, [dummy(3, 2)]);
      const uid = uidOf(r, 'pack_runner');
      return (
        eventsOf(r, 'damage').filter((e) => e.source === uid).length /
        eventsOf(r, 'attack').filter((e) => e.uid === uid).length
      );
    };
    const alone = hits([setup('pack_runner', 3, 3, noCast)]);
    const packed = hits([setup('pack_runner', 3, 3, noCast), setup('farmhand', 4, 2, quiet)]);
    expect(alone).toBeCloseTo(1, 1);
    expect(packed).toBeGreaterThan(1.5);
  });
});

describe('the Moon Priestess line', () => {
  it('Moonlight heals the most wounded ally', () => {
    const r = fight(
      [setup('moon_priestess', 3, 6, still), setup('t_dummy', 0, 6, { ...still, hpPct: 30 })],
      [dummy(3, 3)],
    );
    const c = casts(r, 'moon_priestess')[0]!;
    expect(eventsOf(r, 'heal').some((e) => e.tick === c.tick && e.target === uidOf(r, 't_dummy'))).toBe(true);
  });

  it('Howl: the wolf stuns the enemies beside her on its beat', () => {
    const r = fight(
      [setup('moon_priestess', 3, 3, { ...noCast, hpPct: 45 })],
      [setup('t_striker', 3, 2, still)],
    );
    const tick = turns(r, uidOf(r, 'moon_priestess'))[0]!.tick;
    const stuns = statusOn(r, uidOf(r, 't_striker', 'enemy'), 'stun');
    expect(stuns.some((e) => e.tick > tick)).toBe(true);
  });

  it('the Voice of the Moon turns the Moonbound near her, and nobody else', () => {
    const r = fight(
      [
        setup('voice_of_the_moon', 3, 3, { ...noCast, hpPct: 45 }),
        setup('farmhand', 4, 4, quiet),
        setup('t_dummy', 2, 4, still),
      ],
      // Sturdy: it has to outlive her first howl.
      [setup('t_striker', 3, 2, { bonus: { flat: { moveSpeed: -100, maxHp: 5000 } } })],
    );
    const tick = turns(r, uidOf(r, 'voice_of_the_moon'))[0]!.tick;
    expect(turns(r, uidOf(r, 'farmhand'))[0]?.tick).toBeGreaterThan(tick);
    expect(turns(r, uidOf(r, 't_dummy'))).toHaveLength(0);
  });
});

describe('the Hulking Brute line', () => {
  it('Moon Slam knocks back the enemies beside him', () => {
    const r = fight([setup('hulking_brute', 3, 3, still)], [setup('t_dummy', 3, 2)]);
    const c = casts(r, 'hulking_brute')[0]!;
    const shoved = eventsOf(r, 'unitMoved').filter((e) => e.uid === uidOf(r, 't_dummy', 'enemy') && e.forced);
    expect(shoved.some((e) => e.tick === c.tick)).toBe(true);
  });

  it('Unnatural Vigor mends him, but not while a skill has burned him', () => {
    const r = fight(
      [setup('hulking_brute', 3, 3, { ...quiet, hpPct: 80 })],
      [setup('t_zapper', 3, 2, still)],
    );
    const uid = uidOf(r, 'hulking_brute');
    const burns = statusOn(r, uid, 'scorched');
    expect(burns.length).toBeGreaterThan(0);
    // The turning heal is the curse, not the vigor: leave it out.
    const turned = new Set(turns(r, uid).map((e) => e.tick));
    const mends = eventsOf(r, 'heal').filter(
      (e) => e.target === uid && e.source === uid && !turned.has(e.tick),
    );
    expect(mends.length).toBeGreaterThan(0);
    for (const b of burns) {
      const until = b.untilTick!;
      expect(mends.filter((e) => e.tick > b.tick && e.tick < until)).toHaveLength(0);
    }
  });
});

describe('the Alpha line', () => {
  it('Rend opens bleeding wounds', () => {
    const r = fight([setup('alpha', 3, 3, still)], [dummy(3, 2)]);
    const c = casts(r, 'alpha')[0]!;
    const later = eventsOf(r, 'damage').filter(
      (e) => e.source === uidOf(r, 'alpha') && e.tick > c.tick && e.tick < c.tick + 2 * tps,
    );
    expect(later.some((e) => e.cause !== 'attack')).toBe(true);
  });

  it('Lead the Pack: when the Alpha turns, every Moonbound turns with him and he frenzies', () => {
    const r = fight(
      [
        setup('alpha', 3, 3, { ...noCast, hpPct: 75 }),
        setup('farmhand', 0, 6, quiet),
        setup('t_dummy', 6, 6, still),
      ],
      [setup('t_striker', 3, 2, still)],
    );
    const uid = uidOf(r, 'alpha');
    const tick = turns(r, uid)[0]!.tick;
    expect(turns(r, uidOf(r, 'farmhand'))[0]?.tick).toBe(tick);
    expect(turns(r, uidOf(r, 't_dummy'))).toHaveLength(0);
    expect(statusOn(r, uid, 'frenzy').some((e) => e.tick === tick)).toBe(true);
  });
});

describe('the wolf sprites', () => {
  it('every line has a wolf, each pose a proper animation that composes', () => {
    for (const id of SIX) expect(WOLF_FORMS[id], id).toBeDefined();
    for (const [id, def] of Object.entries(WOLF_FORMS)) {
      expect(def.unit).toBe(id);
      for (const [name, a] of Object.entries(def.anims)) {
        const n = a.frames.length;
        if (name === 'hit') expect(n, `${id} hit`).toBe(6);
        else expect(n >= 6 && n <= 10, `${id} ${name}: ${n}`).toBe(true);
        for (let i = 0; i < n; i++) expect(composeFrame(def, name as SpriteRole, i).w).toBe(def.size.w);
      }
    }
  }, 60_000);

  it("every wolf wears its side's colours, like the man it was", () => {
    for (const [id, def] of Object.entries(WOLF_FORMS)) {
      const a = composeFrame(def, 'idle', 0, 'player').rgba;
      const b = composeFrame(def, 'idle', 0, 'enemy').rgba;
      let differ = 0;
      for (let i = 0; i < a.length; i += 4)
        if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) differ++;
      expect(differ, id).toBeGreaterThan(30);
    }
  });

  it('a turned unit draws its wolf, not its man: the two forms share a unit id but not a texture', () => {
    const tex = (c: SpriteCard) =>
      (c.mesh.material as unknown as { uniforms: { tAtlas: { value: unknown } } }).uniforms.tAtlas.value;
    for (const id of SIX) {
      const man = new SpriteCard(SPRITE_DEFS[id]!, 'player');
      const wolf = new SpriteCard(WOLF_FORMS[id]!, 'player');
      expect(tex(wolf), id).not.toBe(tex(man));
      man.dispose();
      wolf.dispose();
    }
  });
});

describe('the wolf skills (spec 0121)', () => {
  /** A Moonbound under its mark: the first blow turns it. */
  const hurt = (id: string, x: number, y: number, more: Partial<BattleUnitSetup> = {}) =>
    setup(id, x, y, { ...still, hpPct: 40, ...more });
  const castsAfterTurn = (r: BattleResult, unit: string) => {
    const tick = turns(r, uidOf(r, unit))[0]!.tick;
    return casts(r, unit).filter((c) => c.tick >= tick);
  };

  it('a turned unit casts its wolf skill, never its own; a man never casts the wolf one', () => {
    const r = fight([hurt('farmhand', 3, 3)], [setup('t_striker', 3, 2, still)]);
    const tick = turns(r, uidOf(r, 'farmhand'))[0]!.tick;
    const all = casts(r, 'farmhand');
    expect(all.some((c) => c.tick >= tick)).toBe(true);
    for (const c of all) expect(c.ability).toBe(c.tick >= tick ? 'gorge' : 'hayfork');
    const man = fight([setup('farmhand', 3, 3, still)], [dummy(3, 2)]);
    const overtime = eventsOf(man, 'overtimeStarted')[0]?.tick ?? Infinity;
    const early = casts(man, 'farmhand').filter((c) => c.tick < overtime);
    expect(early.length).toBeGreaterThan(0);
    for (const c of early) expect(c.ability).toBe('hayfork');
  });

  it('every Moonbound line has a wolf skill, the same through its stars', () => {
    const lines: Record<string, string[]> = {
      moonstalk: ['cursed_hunter', 'silverbolt', 'moonhunter'],
      gorge: ['farmhand', 'ripper', 'bloodmoon_beast'],
      hamstring: ['pack_runner', 'pack_stalker', 'packlord'],
      blood_howl: ['moon_priestess', 'howling_seer', 'voice_of_the_moon'],
      maul: ['hulking_brute', 'ironhide', 'moon_colossus'],
      alphas_roar: ['alpha', 'elder_alpha', 'wolf_king'],
    };
    for (const [skill, ids] of Object.entries(lines)) {
      expect(ctx.content.db.abilities[skill], skill).toBeDefined();
      for (const id of ids) expect(ctx.content.db.units[id]!.passive?.wolf?.ability, id).toBe(skill);
    }
  });

  it('Moonstalk: he vanishes and falls on the weakest enemy, marking it', () => {
    const r = fight(
      [hurt('cursed_hunter', 3, 5)],
      [setup('t_striker', 3, 4, still), setup('t_archer', 6, 0, { ...quietFoe, hpPct: 40 })],
    );
    const c = castsAfterTurn(r, 'cursed_hunter')[0]!;
    expect(c.ability).toBe('moonstalk');
    const uid = uidOf(r, 'cursed_hunter');
    const prey = uidOf(r, 't_archer', 'enemy');
    expect(statusOn(r, uid, 'stealth').some((e) => e.tick === c.tick)).toBe(true);
    const leap = eventsOf(r, 'unitMoved').find((e) => e.uid === uid && e.leap && e.tick === c.tick)!;
    expect(Math.max(Math.abs(leap.to.x - 6), Math.abs(leap.to.y - 0))).toBe(1);
    expect(statusOn(r, prey, 'stalked').some((e) => e.tick === c.tick)).toBe(true);
  });

  it('Gorge: the bite feeds him, and a kill soon after makes him grow', () => {
    const r = fight([hurt('farmhand', 3, 3)], [setup('t_striker', 3, 2, { ...still, hpPct: 36 })]);
    const uid = uidOf(r, 'farmhand');
    const c = castsAfterTurn(r, 'farmhand')[0]!;
    expect(c.ability).toBe('gorge');
    expect(eventsOf(r, 'heal').some((e) => e.target === uid && e.source === uid && e.tick === c.tick)).toBe(
      true,
    );
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === uidOf(r, 't_striker', 'enemy'))!;
    expect(died.tick - c.tick).toBeLessThanOrEqual(2 * tps);
    expect(statusOn(r, uid, 'engorged').some((e) => e.tick === died.tick)).toBe(true);
  });

  it('Hamstring: he leaps on the most hurt enemy, roots it, and each packmate beside it bites', () => {
    const r = fight(
      [hurt('pack_runner', 3, 5), setup('farmhand', 5, 1, quiet)],
      [setup('t_striker', 3, 4, still), setup('t_dummy', 5, 0, { ...still, hpPct: 50 })],
    );
    const c = castsAfterTurn(r, 'pack_runner')[0]!;
    expect(c.ability).toBe('hamstring');
    const prey = uidOf(r, 't_dummy', 'enemy');
    expect(statusOn(r, prey, 'root').some((e) => e.tick === c.tick)).toBe(true);
    const bites = eventsOf(r, 'damage').filter(
      (e) => e.target === prey && e.source === uidOf(r, 'pack_runner') && e.tick === c.tick,
    );
    expect(bites.length).toBeGreaterThanOrEqual(2);
  });

  it('Blood Howl: allies near her thirst and haste, enemies beside her freeze', () => {
    const r = fight(
      [hurt('moon_priestess', 3, 3), setup('t_dummy', 4, 4, still)],
      [setup('t_striker', 3, 2, still)],
    );
    const c = castsAfterTurn(r, 'moon_priestess')[0]!;
    expect(c.ability).toBe('blood_howl');
    expect(statusOn(r, uidOf(r, 't_dummy'), 'blood_howl').some((e) => e.tick === c.tick)).toBe(true);
    expect(statusOn(r, uidOf(r, 't_striker', 'enemy'), 'stun').some((e) => e.tick === c.tick)).toBe(true);
  });

  it('Maul: he trades places with his target and stuns it', () => {
    const r = fight([hurt('hulking_brute', 3, 3)], [setup('t_striker', 3, 2, still)]);
    const c = castsAfterTurn(r, 'hulking_brute')[0]!;
    expect(c.ability).toBe('maul');
    const foe = uidOf(r, 't_striker', 'enemy');
    const moves = eventsOf(r, 'unitMoved').filter((e) => e.tick === c.tick);
    const mine = moves.find((e) => e.uid === uidOf(r, 'hulking_brute'))!;
    const theirs = moves.find((e) => e.uid === foe)!;
    expect(mine.to).toEqual(theirs.from);
    expect(theirs.to).toEqual(mine.from);
    expect(statusOn(r, foe, 'stun').some((e) => e.tick === c.tick)).toBe(true);
  });

  it("Alpha's Roar: every Moonbound bites deeper, enemies beside him are cowed", () => {
    const r = fight([hurt('alpha', 3, 3), setup('farmhand', 6, 6, quiet)], [setup('t_striker', 3, 2, still)]);
    const c = castsAfterTurn(r, 'alpha')[0]!;
    expect(c.ability).toBe('alphas_roar');
    for (const id of ['alpha', 'farmhand'])
      expect(
        statusOn(r, uidOf(r, id), 'alphas_roar').some((e) => e.tick === c.tick),
        id,
      ).toBe(true);
    expect(statusOn(r, uidOf(r, 't_striker', 'enemy'), 'cowed').some((e) => e.tick === c.tick)).toBe(true);
  });
});
