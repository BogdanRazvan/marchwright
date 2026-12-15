import { describe, expect, it } from 'vitest';
import { simulate, teamTraits } from '../src/core';
import type { BattleResult, BattleUnitSetup } from '../src/core';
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
      { capturePct: 180 },
      { capturePct: 160, checkStunSec: 0.35 },
      { capturePct: 160, checkStunSec: 0.35, royalPct: 5 },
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

  it('a rook slides straight, many cells in one move', () => {
    const r = fight([setup('rook', 0, 7, noCast), ...idle(['pawn'])], [setup('t_dummy', 0, 0, still)]);
    const first = moves(r, uidOf(r, 'rook'))[0]!;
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
    expect(first!.amount / second!.amount).toBeCloseTo(2.8, 1);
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

  it('Diagonal: hurts enemies and heals allies on the diagonals through the target, nobody else', () => {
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
    const heals = eventsOf(r, 'heal').filter((h) => h.source === b && h.tick === cast.tick);
    expect(heals.length).toBeGreaterThan(0);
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
});
