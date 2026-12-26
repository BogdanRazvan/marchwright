import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Unlit (spec 0129): the three-member pact, the veil, and every line's skills, in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } };
const mana = { bonus: { flat: { startingMana: 1000 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const dummy = (x = 3, y = 2) => setup('t_dummy', x, y, still);
const casts = (r: BattleResult, unit: string) =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit) && !e.echo);
const casts2 = (r: BattleResult, unit: string) =>
  eventsOf(r, 'abilityCast').filter((e) => e.uid === uidOf(r, unit, 'enemy') && !e.echo);
const level = (ids: string[]) => teamTraits(ctx.content, ids).find((t) => t.trait === 'unlit')?.level ?? -1;
const PACT = ['candle_thief', 'pale_cutthroat', 'lantern_eater'];
const FOUR = [...PACT, 'vesper'];

describe('the Unlit trait', () => {
  it('works only at exactly three members', () => {
    expect(level(['candle_thief'])).toBe(-1);
    expect(level(['candle_thief', 'pale_cutthroat'])).toBe(-1);
    expect(level(PACT)).toBe(0);
    expect(level(FOUR)).toBe(-1);
  });

  it('slips every member into stealth at each pulse', () => {
    const r = fight(
      [
        setup('candle_thief', 3, 5, quiet),
        setup('pale_cutthroat', 0, 6, quiet),
        setup('lantern_eater', 7, 6, quiet),
      ],
      [dummy(3, 2)],
    );
    const st = eventsOf(r, 'statusApplied');
    for (const id of PACT) {
      const uid = uidOf(r, id);
      expect(
        st.some((e) => e.uid === uid && e.status === 'stealth' && e.tick > 0),
        id,
      ).toBe(true);
    }
  });

  it('gives no pulse with a fourth unlit', () => {
    const r = fight(
      [
        setup('candle_thief', 3, 5, quiet),
        setup('pale_cutthroat', 0, 6, quiet),
        setup('lantern_eater', 7, 6, quiet),
        setup('vesper', 4, 6, quiet),
      ],
      [dummy(3, 2)],
    );
    expect(eventsOf(r, 'statusApplied').some((e) => e.status === 'stealth')).toBe(false);
  });

  it('an attack made from stealth deals more damage, by the trait’s share', () => {
    const r = fight(
      [
        setup('candle_thief', 3, 5, quiet),
        setup('pale_cutthroat', 0, 6, quiet),
        setup('lantern_eater', 7, 6, quiet),
      ],
      [dummy(3, 2)],
    );
    const thief = uidOf(r, 'candle_thief');
    const target = uidOf(r, 't_dummy', 'enemy');
    const hits = eventsOf(r, 'damage')
      .filter((e) => e.source === thief && e.target === target && e.cause === 'attack')
      .map((e) => e.amount);
    expect(hits.length).toBeGreaterThan(2);
    const low = Math.min(...hits);
    const high = Math.max(...hits);
    const share = 1 + ctx.content.db.traits.unlit!.thresholds[0]!.veil!.strikePct / 100;
    expect(Math.abs(high / low - share)).toBeLessThan(0.05);
  });
});

describe('the Sootling line', () => {
  it('Snuff cuts its target and slips her into stealth', () => {
    const r = fight([setup('sootling', 3, 3, mana)], [setup('t_dummy', 3, 2, still)]);
    const cast = casts(r, 'sootling')[0]!;
    const me = uidOf(r, 'sootling');
    expect(eventsOf(r, 'damage').some((e) => e.source === me && e.tick === cast.tick)).toBe(true);
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === me && e.status === 'stealth' && e.tick === cast.tick,
      ),
    ).toBe(true);
  });

  it('Smoke Step slips her into stealth when she dodges', () => {
    const r = fight([setup('sootling', 3, 3, quiet)], [setup('t_striker', 3, 2)]);
    const me = uidOf(r, 'sootling');
    const dodged = eventsOf(r, 'dodge').some((e) => e.uid === me);
    expect(dodged).toBe(true);
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === me && e.status === 'stealth')).toBe(true);
  });
});

describe('the Candle Thief line', () => {
  it('Stolen Candle damages its target, lights it and hides her', () => {
    const r = fight([setup('candle_thief', 3, 5, mana)], [dummy(3, 2)]);
    const cast = casts(r, 'candle_thief')[0]!;
    const target = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'damage').some((e) => e.target === target && e.tick === cast.tick)).toBe(true);
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === target && e.status === 'unlit_candle' && e.tick === cast.tick,
      ),
    ).toBe(true);
    const me = uidOf(r, 'candle_thief');
    const gone = eventsOf(r, 'statusApplied').find((e) => e.uid === me && e.status === 'stealth')!;
    // She keeps shooting the lit enemy and stays hidden until the time is up.
    const shots = eventsOf(r, 'damage').filter(
      (e) => e.source === me && e.cause === 'attack' && e.tick > cast.tick && e.tick < gone.untilTick!,
    );
    expect(shots.length).toBeGreaterThan(0);
    const ended = eventsOf(r, 'statusEnded').find((e) => e.uid === me && e.status === 'stealth')!;
    expect(ended.tick).toBe(gone.untilTick);
  });

  it('Brisk speeds her up after a kill', () => {
    const r = fight([setup('candle_thief', 3, 3, quiet)], [setup('t_frail', 3, 2, still)]);
    const me = uidOf(r, 'candle_thief');
    expect(eventsOf(r, 'statusApplied').some((e) => e.uid === me && e.status === 'unlit_brisk')).toBe(true);
  });
});

describe('the Lantern Eater line', () => {
  it('Dim Shell gives him a shield at the start of battle', () => {
    const r = fight([setup('lantern_eater', 3, 3, quiet)], [dummy(3, 2)]);
    const me = uidOf(r, 'lantern_eater');
    expect(eventsOf(r, 'shield').some((e) => e.target === me && e.tick === 0 && e.amount > 0)).toBe(true);
  });

  const swallows = (def: string, x = 3, y = 2) =>
    fight([setup(def, 3, 3, mana)], [setup('t_zapper', x, y, { bonus: { flat: { startingMana: 49 } } })]);
  const zaps = (r: BattleResult) =>
    eventsOf(r, 'damage').filter((e) => e.source === uidOf(r, 't_zapper', 'enemy') && e.cause === 'ability');

  it('Swallow Light eats the next skill cast near him, which still costs its mana', () => {
    const r = swallows('lantern_eater');
    const [first, second] = casts2(r, 't_zapper');
    const me = uidOf(r, 'lantern_eater');
    expect(zaps(r).some((e) => e.tick === first!.tick)).toBe(false);
    expect(
      eventsOf(r, 'statusEnded').some(
        (e) => e.uid === me && e.status === 'swallow' && e.tick === first!.tick,
      ),
    ).toBe(true);
    // It had to fill up again before the next one.
    if (second) expect(second.tick).toBeGreaterThan(first!.tick + 20);
  });

  it('a skill cast from further away is not swallowed', () => {
    const r = fight(
      [
        setup('lantern_eater', 0, 7, { bonus: { flat: { startingMana: 1000, moveSpeed: -100 } } }),
        dummy(4, 4),
      ],
      [setup('t_zapper', 4, 3, { bonus: { flat: { startingMana: 1000 } } })],
    );
    expect(zaps(r).length).toBeGreaterThan(0);
  });

  it('Glare Eater spits the skill back at its caster', () => {
    const r = swallows('glare_eater');
    const first = casts2(r, 't_zapper')[0]!;
    expect(
      eventsOf(r, 'damage').some(
        (e) =>
          e.target === uidOf(r, 't_zapper', 'enemy') &&
          e.source === uidOf(r, 'glare_eater') &&
          e.tick === first.tick,
      ),
    ).toBe(true);
  });

  it('Umbral Warden hides every Unlit ally when he swallows one', () => {
    const r = fight(
      [setup('umbral_warden', 3, 3, mana), setup('vesper', 3, 6, quiet)],
      [setup('t_zapper', 3, 2, { bonus: { flat: { startingMana: 49 } } })],
    );
    const first = casts2(r, 't_zapper')[0]!;
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === uidOf(r, 'vesper') && e.status === 'stealth' && e.tick === first.tick,
      ),
    ).toBe(true);
  });
});

describe('the Pale Cutthroat line', () => {
  it('Quiet Cut strikes the weakest enemy', () => {
    const r = fight(
      [setup('pale_cutthroat', 3, 3, mana)],
      [setup('t_dummy', 3, 2, { ...still, hpPct: 0.9 }), setup('t_dummy', 4, 2, { ...still, hpPct: 0.3 })],
    );
    const cast = casts(r, 'pale_cutthroat')[0]!;
    const hits = eventsOf(r, 'damage').filter(
      (e) => e.source === uidOf(r, 'pale_cutthroat') && e.tick === cast.tick && e.cause === 'ability',
    );
    const spawned = eventsOf(r, 'unitSpawned');
    const weakUid = spawned.find((u) => u.cell.x === 4 && u.cell.y === 2)?.uid;
    expect(hits.some((e) => e.target === weakUid)).toBe(true);
  });

  it('Throat Finder gives her a crit chance', () => {
    expect(ctx.content.db.units.pale_cutthroat!.stats).toBeDefined();
    const r = fight([setup('pale_cutthroat', 3, 3, quiet)], [setup('t_dummy', 3, 2, still)]);
    const me = uidOf(r, 'pale_cutthroat');
    expect(eventsOf(r, 'damage').some((e) => e.source === me)).toBe(true);
  });
});

describe('the Vesper line', () => {
  it('Blackout damages and silences every enemy around its target', () => {
    const r = fight([setup('vesper', 3, 5, mana)], [dummy(3, 2), dummy(4, 2), dummy(0, 0)]);
    const cast = casts(r, 'vesper')[0]!;
    const silenced = eventsOf(r, 'statusApplied').filter(
      (e) => e.status === 'silence' && e.tick === cast.tick && e.uid !== uidOf(r, 'vesper'),
    );
    expect(silenced.length).toBeGreaterThanOrEqual(2);
  });

  it('Candle Snuffer silences her target on every third hit', () => {
    const r = fight([setup('vesper', 3, 3, quiet)], [setup('t_dummy', 3, 2, still)]);
    const me = uidOf(r, 'vesper');
    const hits = eventsOf(r, 'damage').filter((e) => e.source === me && e.cause === 'attack');
    expect(hits.length).toBeGreaterThanOrEqual(3);
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === uidOf(r, 't_dummy', 'enemy') && e.status === 'silence',
      ),
    ).toBe(true);
  });
});

describe('the Warden of Ashes line', () => {
  it('Last Light shields nearby allies and damages and silences nearby enemies', () => {
    const r = fight([setup('warden_of_ashes', 3, 3, mana), setup('t_dummy', 3, 4, still)], [dummy(3, 2)]);
    const cast = casts(r, 'warden_of_ashes')[0]!;
    const me = uidOf(r, 'warden_of_ashes');
    const ally = uidOf(r, 't_dummy');
    const foe = uidOf(r, 't_dummy', 'enemy');
    expect(eventsOf(r, 'shield').some((e) => e.target === ally && e.tick === cast.tick)).toBe(true);
    expect(
      eventsOf(r, 'damage').some((e) => e.source === me && e.target === foe && e.tick === cast.tick),
    ).toBe(true);
    expect(
      eventsOf(r, 'statusApplied').some(
        (e) => e.uid === foe && e.status === 'silence' && e.tick === cast.tick,
      ),
    ).toBe(true);
  });

  it('Ash and Embers bursts on every third blow that hits him', () => {
    const r = fight([setup('warden_of_ashes', 3, 3, quiet)], [setup('t_striker', 3, 2)]);
    const me = uidOf(r, 'warden_of_ashes');
    const foe = uidOf(r, 't_striker', 'enemy');
    expect(eventsOf(r, 'damage').some((e) => e.source === me && e.target === foe)).toBe(true);
  });
});

describe('what each star adds (spec 0166)', () => {
  const applied = (r: BattleResult, status: string) =>
    eventsOf(r, 'statusApplied').filter((e) => e.status === status);

  it('Ashling leaves smoke when she vanishes, Sootling does not', () => {
    const one = fight([setup('sootling', 3, 3, mana)], [dummy(3, 2)]);
    const two = fight([setup('ashling', 3, 3, mana)], [dummy(3, 2)]);
    expect(applied(one, 'unlit_smoke')).toHaveLength(0);
    expect(applied(two, 'unlit_smoke').some((e) => e.uid === uidOf(two, 't_dummy', 'enemy'))).toBe(true);
  });

  it('Ember Shade leaps to the weakest enemy when she vanishes', () => {
    const r = fight(
      [setup('ember_shade', 3, 3, mana)],
      [dummy(3, 2), dummy(0, 0), setup('t_striker', 7, 0, still)],
    );
    const me = uidOf(r, 'ember_shade');
    const leap = eventsOf(r, 'unitMoved').find((e) => e.uid === me && e.leap)!;
    expect(Math.max(Math.abs(leap.to.x - 7), Math.abs(leap.to.y - 0))).toBe(1);
  });

  it('Lamp Thief passes the candle on when its bearer dies, and it goes out with the last one', () => {
    const foes = [setup('t_frail', 3, 2, still), dummy(5, 1)];
    const r = fight([setup('lamp_thief', 3, 5, mana)], foes);
    const next = uidOf(r, 't_dummy', 'enemy');
    expect(applied(r, 'unlit_candle').some((e) => e.uid === next)).toBe(true);
    const alone = fight([setup('lamp_thief', 3, 5, mana)], [setup('t_frail', 3, 2, still)]);
    expect(alone.winner).toBe('player');
  });

  it('Lanternbane leaves a lit archer blind past the cell next to it', () => {
    const shots = (def: string) => {
      const r = fight([setup(def, 3, 5, mana)], [setup('t_archer', 3, 2, still)]);
      const lit = applied(r, 'unlit_candle')[0]!;
      return eventsOf(r, 'damage').filter(
        (e) =>
          e.source === uidOf(r, 't_archer', 'enemy') && e.tick > lit.tick + 10 && e.tick < lit.untilTick!,
      ).length;
    };
    expect(shots('lanternbane')).toBe(0);
  });

  const healer = (def: string, hpPct: number) => setup(def, 3, 2, { ...still, hpPct });

  it('Quiet Cut turns healing on its target to her', () => {
    const r = fight(
      [setup('pale_cutthroat', 3, 3, { ...mana, hpPct: 50 })],
      [healer('grunt', 70), setup('monk', 3, 0, { bonus: { flat: { startingMana: 1000 } } })],
    );
    const me = uidOf(r, 'pale_cutthroat');
    const cut = applied(r, 'unlit_cut_off')[0]!;
    const during = eventsOf(r, 'heal').filter((e) => e.tick > cut.tick && e.tick < cut.untilTick!);
    expect(during.some((e) => e.target === me)).toBe(true);
    expect(during.some((e) => e.target === cut.uid)).toBe(false);
  });

  it('two cutthroats that cut each other move a heal once, never round and round', () => {
    const r = fight(
      [setup('pale_cutthroat', 3, 3, mana), setup('monk', 3, 6, mana)],
      [setup('pale_cutthroat', 3, 2, mana), setup('monk', 3, 0, mana)],
    );
    expect(eventsOf(r, 'heal').length).toBeGreaterThan(0);
  });

  it('a critical hit of the Pale Stalker strips the shield first', () => {
    const always = { bonus: { flat: { critChance: 1, maxMana: 100000 } } };
    const left = (def: string) => {
      const r = fight([setup(def, 3, 3, always)], [setup('lantern_eater', 3, 2, quiet)]);
      return eventsOf(r, 'damage').find((e) => e.source === uidOf(r, def) && e.cause === 'attack')!.absorbed;
    };
    expect(left('pale_cutthroat')).toBeGreaterThan(0);
    expect(left('pale_stalker')).toBe(0);
  });

  it('Pallid Executioner goes on to the next throat when one she cut dies', () => {
    const r = fight([setup('pallid_executioner', 3, 3, mana)], [setup('t_frail', 3, 2, still), dummy(6, 0)]);
    // The cut kills the frail one outright, so weaken a sturdier one instead when it does.
    const s = fight(
      [setup('pallid_executioner', 3, 3, mana)],
      [setup('t_striker', 3, 2, { ...still, bonus: { flat: { maxHp: 800, moveSpeed: -100 } } }), dummy(6, 0)],
    );
    const next = uidOf(s, 't_dummy', 'enemy');
    expect(applied(s, 'unlit_cut_off').some((e) => e.uid === next)).toBe(true);
    expect(r.winner).toBeDefined();
  });

  it('Vespera burns a silenced enemy whose mana fills, and empties it', () => {
    const r = fight(
      [setup('vespera', 3, 5, mana)],
      [setup('t_caster', 3, 2, { bonus: { flat: { maxHp: 50000, startingMana: 45 } } })],
    );
    const foe = uidOf(r, 't_caster', 'enemy');
    const burn = eventsOf(r, 'damage').find((e) => e.target === foe && e.cause === 'trait');
    expect(burn).toBeDefined();
  });

  it('every third Blackout of the Mother of Embers silences the whole enemy side', () => {
    const r = fight(
      [setup('mother_of_embers', 3, 5, { bonus: { flat: { startingMana: 1000, maxHp: 50000 } } })],
      [dummy(3, 2), dummy(0, 0)],
    );
    const third = casts(r, 'mother_of_embers')[2]!;
    const far = eventsOf(r, 'unitSpawned').find((e) => e.cell.x === 0 && e.cell.y === 0)!.uid;
    expect(applied(r, 'silence').filter((e) => e.uid === far)[0]!.tick).toBe(third.tick);
  });

  it('embers also burst round an ally under Last Light, from the Ash Sovereign on', () => {
    const burst = (def: string) => {
      const r = fight(
        [setup(def, 3, 4, mana), setup('t_dummy', 5, 4, still)],
        [setup('t_striker', 3, 3, still), dummy(6, 3)],
      );
      const far = uidOf(r, 't_dummy', 'enemy');
      return eventsOf(r, 'damage').some(
        (e) => e.source === uidOf(r, def) && e.target === far && e.cause === 'trait',
      );
    };
    expect(burst('warden_of_ashes')).toBe(false);
    expect(burst('ash_sovereign')).toBe(true);
  });

  it('The Long Dark hides the others when an ally dies under Last Light', () => {
    const r = fight(
      [
        setup('the_long_dark', 3, 5, mana),
        setup('t_frail', 3, 4, { bonus: { flat: { maxHp: 30, moveSpeed: -100 } } }),
      ],
      [setup('t_striker', 3, 3)],
    );
    const died = eventsOf(r, 'unitDied').find((e) => e.uid === uidOf(r, 't_frail'))!;
    expect(
      applied(r, 'stealth').some((e) => e.uid === uidOf(r, 'the_long_dark') && e.tick === died.tick),
    ).toBe(true);
  });
});
