import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import { baseStats } from '../src/core/units';
import type { BattleResult, BattleUnitSetup } from '../src/core';
import { neverAttacks, statLines } from '../src/ui/format';
import { ctx, eventsOf, setup, uidOf } from './helpers';

/** The Chess Court (spec 0127): piece moves, captures, check, the royal bonus, promotion, and each line in battle. */
const still = { bonus: { flat: { moveSpeed: -100 } } };
/** Never casts, never hits, never moves: a member that only stands there to count for the trait. */
const quiet = { bonus: { flat: { moveSpeed: -100, maxMana: 100000, attackDamage: -100000 } } };
/** Fights and walks, never casts: to see moves and captures alone. */
const noCast = { bonus: { flat: { maxMana: 100000, critChance: -1 } } };
/** Casts at once and often, never walks: to see a skill. */
const caster = { bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 200 } } };
const fight = (player: BattleUnitSetup[], enemy: BattleUnitSetup[], seed = 1): BattleResult =>
  simulate({ seed, player, enemy }, ctx);
const level = (ids: string[]) => teamTraits(ctx.content, ids).find((t) => t.trait === 'chess')?.level ?? -1;
const moves = (r: BattleResult, uid: number) => eventsOf(r, 'unitMoved').filter((m) => m.uid === uid);
const hits = (r: BattleResult, from: number, to?: number) =>
  eventsOf(r, 'damage').filter(
    (d) => d.source === from && (to === undefined || d.target === to) && d.amount > 0,
  );
const statuses = (r: BattleResult, uid: number, status: string) =>
  eventsOf(r, 'statusApplied').filter((s) => s.uid === uid && s.status === status);
const SIX = ['pawn', 'rook', 'court_knight', 'bishop', 'queens_guard', 'prince'];
const trait = ctx.content.db.traits.chess!.thresholds;
/** Members in the back corner, idle, to set the trait. */
const idle = (ids: string[]) => ids.map((id, i) => setup(id, 7 - i, 7, quiet));

describe('the Chess Court trait', () => {
  it('works from two members, more at four and six', () => {
    expect(level(SIX.slice(0, 1))).toBe(-1);
    expect(level(SIX.slice(0, 2))).toBe(0);
    expect(level(SIX.slice(0, 4))).toBe(1);
    expect(level(SIX)).toBe(2);
    expect(trait.map((t) => t.chess)).toEqual([
      { capturePct: 155 },
      { capturePct: 160, checkStunSec: 0.35 },
      { capturePct: 160, checkStunSec: 0.35, royalPct: 3 },
    ]);
  });

  it('a knight leaps in an L, and walks one cell without the trait', () => {
    const enemy = [setup('t_dummy', 3, 0, still)];
    const withTrait = fight([setup('court_knight', 3, 6, noCast), ...idle(['rook'])], enemy);
    const leap = moves(withTrait, uidOf(withTrait, 'court_knight'))[0]!;
    const d = [Math.abs(leap.to.x - leap.from.x), Math.abs(leap.to.y - leap.from.y)].sort();
    expect(d).toEqual([1, 2]);
    expect(leap.leap).toBe(true);
    const alone = fight([setup('court_knight', 3, 6, noCast)], enemy);
    const step = moves(alone, uidOf(alone, 'court_knight'))[0]!;
    expect(Math.max(Math.abs(step.to.x - step.from.x), Math.abs(step.to.y - step.from.y))).toBe(1);
  });

  it.each(['rook', 'tower', 'castle'])('a %s slides straight, many cells in one move', (id) => {
    const r = fight([setup(id, 0, 7, noCast), ...idle(['pawn'])], [setup('t_dummy', 0, 0, still)]);
    const first = moves(r, uidOf(r, id))[0]!;
    expect(first.to.x).toBe(0);
    expect(first.from.y - first.to.y).toBeGreaterThan(1);
  });

  it('a bishop slides only on the diagonals', () => {
    const r = fight([setup('bishop', 0, 7, noCast), ...idle(['pawn'])], [setup('t_dummy', 6, 1, still)]);
    const first = moves(r, uidOf(r, 'bishop'))[0]!;
    expect(Math.abs(first.to.x - first.from.x)).toBe(Math.abs(first.to.y - first.from.y));
    expect(Math.abs(first.to.x - first.from.x)).toBeGreaterThan(1);
  });

  it('the first hit, the first after a move and every third hit capture: more damage, and a stun from four members', () => {
    const enemy = [setup('t_dummy', 3, 0, still)];
    const two = fight([setup('court_knight', 3, 6, noCast), ...idle(['rook'])], enemy);
    const k = uidOf(two, 'court_knight');
    const [first, second] = hits(two, k);
    expect(first!.amount / second!.amount).toBeCloseTo(2.55, 1);
    const dummy = uidOf(two, 't_dummy', 'enemy');
    expect(statuses(two, dummy, 'stun')).toHaveLength(0);
    const four = fight([setup('court_knight', 3, 6, noCast), ...idle(['rook', 'bishop', 'prince'])], enemy);
    const k4 = uidOf(four, 'court_knight');
    const [f4, s4] = hits(four, k4);
    expect(f4!.amount / s4!.amount).toBeCloseTo(2.6, 1);
    const stun = statuses(four, uidOf(four, 't_dummy', 'enemy'), 'stun');
    // The first hit stuns, the second doesn't, the third does again.
    const h4 = hits(four, k4);
    expect(stun[0]!.source).toBe(k4);
    expect(stun[0]!.tick).toBe(h4[0]!.tick);
    expect(stun.some((x) => x.tick === h4[1]!.tick)).toBe(false);
    expect(stun.some((x) => x.tick === h4[2]!.tick)).toBe(true);
  });

  it('at six, members are stronger until their last king falls', () => {
    const frail = { bonus: { flat: { moveSpeed: -100, maxHp: -1240, maxMana: 100000 } } };
    const r = fight(
      [setup('prince', 3, 4, frail), ...idle(['pawn', 'rook', 'court_knight', 'bishop', 'queens_guard'])],
      [setup('t_striker', 3, 3, still)],
    );
    const prince = uidOf(r, 'prince');
    const died = eventsOf(r, 'unitDied').find((d) => d.uid === prince);
    expect(died).toBeDefined();
    const rook = uidOf(r, 'rook');
    const mate = statuses(r, rook, 'checkmate');
    expect(mate).toHaveLength(1);
    expect(mate[0]!.tick).toBe(died!.tick);
  });
});

describe('the Chess Court lines', () => {
  it('Promotion: a pawn on the enemy back row becomes a queen, bigger', () => {
    const r = fight([setup('pawn', 4, 1, noCast), ...idle(['rook'])], [setup('t_dummy', 0, 0, still)]);
    const pawn = uidOf(r, 'pawn');
    const promoted = statuses(r, pawn, 'promoted');
    expect(promoted).toHaveLength(1);
    expect(moves(r, pawn)[0]!.to.y).toBe(0);
  });

  it('Pawn Thrust hits the target and the enemy behind it', () => {
    const r = fight(
      [setup('pawn', 3, 4, caster)],
      [setup('t_dummy', 3, 3, still), setup('t_dummy', 3, 2, still), setup('t_dummy', 3, 1, still)],
    );
    const pawn = uidOf(r, 'pawn');
    const cast = eventsOf(r, 'abilityCast').find((c) => c.uid === pawn)!;
    const struck = new Set(
      hits(r, pawn)
        .filter((h) => h.tick <= cast.tick + 1)
        .map((h) => h.target),
    );
    expect(struck.size).toBe(2);
  });

  it('Castling: the rook trades places with the most hurt ally and taunts', () => {
    const hurt = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } }, hpPct: 30 };
    const r = fight(
      [setup('rook', 3, 7, caster), setup('t_dummy', 3, 4, hurt)],
      [setup('t_striker', 3, 3, still), setup('t_dummy', 0, 0, still)],
    );
    const rook = uidOf(r, 'rook');
    const swap = moves(r, rook).find((m) => m.to.x === 3 && m.to.y === 4);
    expect(swap).toBeDefined();
    expect(statuses(r, uidOf(r, 't_striker', 'enemy'), 'taunt').length).toBeGreaterThan(0);
  });

  it('Fork: the knight leaps beside the farthest enemy and strikes every enemy next to him', () => {
    const r = fight(
      [setup('court_knight', 3, 5, caster)],
      [setup('t_dummy', 3, 4, still), setup('t_dummy', 0, 0, still), setup('t_dummy', 1, 0, still)],
    );
    const k = uidOf(r, 'court_knight');
    const leap = moves(r, k)[0]!;
    expect(Math.max(Math.abs(leap.to.x - 0), Math.abs(leap.to.y - 0))).toBeLessThanOrEqual(1);
    expect(new Set(hits(r, k).map((h) => h.target)).size).toBeGreaterThanOrEqual(2);
  });

  it('Diagonal: hurts enemies and strengthens allies on the diagonals through the target, nobody else', () => {
    const hurt = { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } }, hpPct: 50 };
    const r = fight(
      [setup('bishop', 1, 5, caster), setup('t_dummy', 5, 5, hurt), setup('t_dummy', 3, 5, hurt)],
      [setup('t_dummy', 3, 3, still), setup('t_dummy', 4, 2, still), setup('t_dummy', 3, 1, still)],
    );
    const b = uidOf(r, 'bishop');
    const cast = eventsOf(r, 'abilityCast').find((c) => c.uid === b)!;
    const atCast = hits(r, b).filter((h) => h.tick === cast.tick);
    const cellOf = (uid: number) => eventsOf(r, 'unitSpawned').find((s) => s.uid === uid)!.cell;
    for (const h of atCast) {
      const c = cellOf(h.target);
      const t = cellOf(cast.targets?.[0] ?? h.target);
      expect(Math.abs(c.x - t.x)).toBe(Math.abs(c.y - t.y));
    }
    expect(atCast.length).toBeGreaterThan(0);
    const blessed = eventsOf(r, 'statusApplied').filter(
      (s) => s.status === 'consecrated' && s.tick === cast.tick,
    );
    expect(blessed.length).toBeGreaterThan(0);
  });

  it('Gambit: the queen grows stronger each time an ally falls', () => {
    const frail = { bonus: { flat: { moveSpeed: -100, maxHp: -690 } } };
    const r = fight(
      [
        setup('queens_guard', 0, 7, { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } }),
        setup('pawn', 3, 4, frail),
      ],
      [setup('t_striker', 3, 3, still)],
    );
    expect(statuses(r, uidOf(r, 'queens_guard'), 'gambit').length).toBeGreaterThan(0);
  });

  it('the Prince never attacks, and his Decree shields every ally', () => {
    const r = fight(
      [setup('prince', 3, 4, caster), setup('t_dummy', 0, 7, still)],
      [setup('t_dummy', 3, 3, still)],
    );
    const p = uidOf(r, 'prince');
    expect(eventsOf(r, 'attack').filter((a) => a.uid === p)).toHaveLength(0);
    const shields = eventsOf(r, 'shield').filter((s) => s.source === p && s.amount > 0);
    expect(new Set(shields.map((s) => s.target)).size).toBe(2);
  });

  it('the King line never walks at an enemy: alone he holds his square, with allies he keeps one within 2 cells', () => {
    for (const id of ['prince', 'regent', 'the_king']) {
      const alone = fight([setup(id, 3, 6)], [setup('t_dummy', 3, 0, still)]);
      expect(moves(alone, uidOf(alone, id)), id).toHaveLength(0);

      const near = fight([setup(id, 3, 6), setup('t_dummy', 5, 7, still)], [setup('t_dummy', 3, 0, still)]);
      expect(moves(near, uidOf(near, id)), id).toHaveLength(0);

      const far = fight([setup(id, 3, 7), setup('t_dummy', 3, 4, still)], [setup('t_dummy', 3, 3, still)]);
      expect(
        moves(far, uidOf(far, id)).map((m) => m.to.y),
        id,
      ).toEqual([6]);
      for (const r of [alone, near, far])
        expect(eventsOf(r, 'attack').filter((a) => a.uid === uidOf(r, id))).toHaveLength(0);
    }
  });

  it('the King line shows no attack stats; everyone else does', () => {
    const labels = (id: string) => {
      const d = ctx.content.db.units[id]!;
      return statLines(
        { ...baseStats(ctx.config, d), critChance: 0.2, damagePerCell: 3 },
        1,
        0,
        neverAttacks(d),
      ).map((l) => l.label);
    };
    const blows = ['Attack', 'Attack speed', 'Range', 'Crit', 'Damage per cell'];
    for (const id of ['prince', 'regent', 'the_king']) {
      expect(labels(id).filter((l) => blows.includes(l))).toEqual([]);
      expect(labels(id)).toEqual(expect.arrayContaining(['Health', 'Armor', 'Mana']));
    }
    expect(labels('rook')).toEqual(expect.arrayContaining(blows));
  });
});

describe('what each star adds (spec 0166)', () => {
  const cell = (r: BattleResult, uid: number, tick: number) => {
    const last = moves(r, uid)
      .filter((m) => m.tick <= tick)
      .at(-1);
    return last?.to ?? eventsOf(r, 'unitSpawned').find((s) => s.uid === uid)!.cell;
  };
  const cast = (r: BattleResult, id: string) =>
    eventsOf(r, 'abilityCast').find((c) => c.uid === uidOf(r, id))!;
  const tough = { bonus: { flat: { maxHp: 90000 } } };
  const mover = (x: number, y: number) => setup('t_mover', x, y, tough);

  it('Veteran Pawn: strikes an enemy for free the first time it walks up to him, once each', () => {
    const free = (id: string) => {
      const r = fight(
        [setup(id, 3, 6, { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } })],
        [mover(3, 2)],
      );
      const walker = uidOf(r, 't_mover', 'enemy');
      const near = moves(r, walker).at(-1)!.tick;
      return hits(r, uidOf(r, id), walker).filter((h) => h.tick === near + 1).length;
    };
    expect(free('pawn')).toBe(0);
    expect(free('veteran_pawn')).toBe(1);
  });

  it('Iron Pawn: his promotion calls a Veteran Pawn to your back row', () => {
    const called = (id: string) => {
      const r = fight([setup(id, 4, 1, noCast), ...idle(['rook'])], [setup('t_dummy', 0, 0, still)]);
      return eventsOf(r, 'unitSpawned').filter((s) => s.def === 'veteran_pawn' && s.uid !== uidOf(r, id));
    };
    expect(called('veteran_pawn')).toHaveLength(0);
    const [pawn, ...more] = called('iron_pawn');
    expect(more).toHaveLength(0);
    expect(pawn).toMatchObject({ def: 'veteran_pawn', cell: { y: 7 } });
  });

  it('Tower: an enemy pushed into another is stunned, and so is the other', () => {
    const stunned = (id: string) => {
      const r = fight(
        [setup(id, 3, 4, { bonus: { flat: { moveSpeed: -100, maxMana: 100000 } } })],
        [setup('t_archer', 3, 3, tough), setup('t_dummy', 3, 2, still)],
      );
      return new Set(
        eventsOf(r, 'statusApplied')
          .filter((s) => s.status === 'stun')
          .map((s) => s.uid),
      ).size;
    };
    expect(stunned('rook')).toBe(0);
    expect(stunned('tower')).toBe(2);
  });

  it('Castle: rams the line with the most enemies on it and pushes them back', () => {
    const r = fight(
      [setup('castle', 3, 4, caster)],
      [setup('t_archer', 3, 2, tough), setup('t_archer', 3, 0, tough), setup('t_archer', 6, 4, tough)],
    );
    const c = cast(r, 'castle');
    const struck = hits(r, c.uid).filter((h) => h.tick === c.tick);
    expect(struck).toHaveLength(2);
    expect(eventsOf(r, 'unitMoved').filter((m) => m.tick === c.tick && m.forced === true)).not.toHaveLength(
      0,
    );
  });

  it('Knight Errant: a Fork that hits two enemies leaps once more; one enemy is not enough', () => {
    const leaps = (id: string, pair: boolean) => {
      const r = fight(
        [setup(id, 3, 7, caster)],
        [
          setup('t_dummy', 0, 0, still),
          ...(pair ? [setup('t_dummy', 1, 0, still)] : []),
          setup('t_dummy', 7, 5, still),
        ],
      );
      const c = cast(r, id);
      return moves(r, c.uid).filter((m) => m.tick === c.tick).length;
    };
    expect(leaps('court_knight', true)).toBe(1);
    expect(leaps('knight_errant', true)).toBe(2);
    expect(leaps('knight_errant', false)).toBe(1);
  });

  it('Black Knight: his Fork stuns only after a kill, and one Fork per kill', () => {
    const stuns = (first: string) => {
      const r = fight(
        [
          setup('black_knight', 3, 7, {
            bonus: { flat: { moveSpeed: -100, startingMana: 1000, manaRegen: 20 } },
          }),
        ],
        [setup(first, 0, 0, still), setup('t_dummy', 7, 0, still)],
      );
      return eventsOf(r, 'statusApplied').filter((s) => s.status === 'stun').length;
    };
    expect(stuns('t_dummy')).toBe(0);
    expect(stuns('t_frail')).toBe(1);
  });

  it('Archbishop: the beams end the ailments of allies on them', () => {
    const cured = (id: string) => {
      const r = fight(
        [
          setup(id, 1, 4, { bonus: { flat: { moveSpeed: -100, startingMana: 60, maxHp: 90000 } } }),
          setup('t_dummy', 4, 3, still),
        ],
        [
          setup('thornstalker', 3, 2, {
            bonus: { flat: { moveSpeed: -100, maxMana: 100000, maxHp: 90000 } },
          }),
          setup('t_dummy', 0, 0, still),
        ],
      );
      const ally = uidOf(r, 't_dummy');
      const at = eventsOf(r, 'abilityCast')
        .filter((c) => c.uid === uidOf(r, id))
        .map((c) => c.tick);
      return eventsOf(r, 'statusEnded').some(
        (s) => s.uid === ally && s.status === 'bleed' && at.includes(s.tick),
      );
    };
    expect(cured('bishop')).toBe(false);
    expect(cured('archbishop')).toBe(true);
  });

  it('Cardinal of Squares: the beams stay and pulse three times on the diagonals alone', () => {
    const r = fight(
      [setup('cardinal_of_squares', 3, 5, { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } })],
      [setup('t_dummy', 3, 2, still), setup('t_dummy', 5, 0, still), setup('t_dummy', 3, 0, still)],
    );
    const c = cast(r, 'cardinal_of_squares');
    const pulses = eventsOf(r, 'zonePulsed').filter((z) => z.tick < c.tick + 60);
    expect(pulses.map((z) => z.shape)).toEqual(['diagonals', 'diagonals', 'diagonals']);
    const at = pulses[1]!;
    for (const h of hits(r, c.uid).filter((d) => d.tick === at.tick && d.cause === 'ability')) {
      const p = cell(r, h.target, at.tick);
      expect(Math.abs(p.x - at.cell.x)).toBe(Math.abs(p.y - at.cell.y));
    }
    expect(hits(r, c.uid).some((d) => d.tick === at.tick && d.cause === 'ability')).toBe(true);
  });

  it("Queen's Hand: a charge that kills goes on to the nearest enemy, once", () => {
    const struck = (id: string, first: string) => {
      const r = fight(
        [setup(id, 3, 4, { bonus: { flat: { startingMana: 1000, attackDamage: 100 } } })],
        [
          setup(first, 3, 3, {
            bonus: { flat: { moveSpeed: -100, ...(first === 't_frail' ? { maxHp: 250 } : {}) } },
          }),
          setup('t_dummy', 6, 2, still),
        ],
      );
      const other = eventsOf(r, 'unitSpawned')
        .filter((s) => s.team === 'enemy')
        .at(-1)!.uid;
      const c = cast(r, id);
      const hit = hits(r, c.uid, other).find((h) => h.cause === 'ability');
      return hit !== undefined && hit.tick < c.tick + 40;
    };
    expect(struck('queens_guard', 't_frail')).toBe(false);
    expect(struck('queens_hand', 't_frail')).toBe(true);
    expect(struck('queens_hand', 't_dummy')).toBe(false);
  });

  it('The Queen: where she lands she strikes in all eight directions', () => {
    const count = (id: string) => {
      const r = fight(
        [setup(id, 3, 4, { bonus: { flat: { moveSpeed: -100, startingMana: 1000 } } })],
        [
          setup('t_dummy', 3, 3, still),
          setup('t_dummy', 7, 4, still),
          setup('t_dummy', 0, 1, still),
          setup('t_dummy', 5, 3, still),
        ],
      );
      const c = cast(r, id);
      return new Set(
        hits(r, c.uid)
          .filter((h) => h.tick === c.tick)
          .map((h) => h.target),
      ).size;
    };
    expect(count('queens_hand')).toBe(1);
    expect(count('the_queen')).toBe(3);
  });

  it('Regent: the Decree fills the mana of the ally with the most stars', () => {
    const filled = (id: string) => {
      const r = fight(
        [setup(id, 3, 7, caster), setup('iron_pawn', 0, 7, still), setup('pawn', 7, 7, still)],
        [setup('t_dummy', 3, 0, still)],
      );
      const c = cast(r, id);
      const full = (who: string) =>
        eventsOf(r, 'mana').some((m) => m.uid === uidOf(r, who) && m.tick === c.tick && m.mana === 70);
      return [full('iron_pawn'), full('pawn')];
    };
    expect(filled('prince')).toEqual([false, false]);
    expect(filled('regent')).toEqual([true, false]);
  });

  it('The King: the first enemy to strike him up close is stunned, once, and his allies turn on it', () => {
    const check = (id: string) => {
      const r = fight(
        [
          setup(id, 3, 4, quiet),
          setup('t_archer', 3, 5, { bonus: { flat: { moveSpeed: -100, maxHp: 90000 } } }),
        ],
        [
          setup('t_dummy', 3, 3, still),
          setup('t_striker', 4, 3, { bonus: { flat: { moveSpeed: -100, maxHp: 90000 } } }),
        ],
      );
      const striker = uidOf(r, 't_striker', 'enemy');
      const stun = statuses(r, striker, 'stun');
      const after = eventsOf(r, 'attack').filter(
        (a) => a.uid === uidOf(r, 't_archer') && a.tick > (stun[0]?.tick ?? 0) + 1,
      );
      return { stuns: stun.length, turned: after.length > 0 && after.every((a) => a.target === striker) };
    };
    expect(check('regent').stuns).toBe(0);
    expect(check('the_king')).toEqual({ stuns: 1, turned: true });
  });
});
