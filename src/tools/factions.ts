/**
 * Trait power report: npm run factions [-- --seeds 80] [--trait vanguard]
 *
 * For every faction and class threshold (spec 0030), measures what the bonus is worth as "team power": the flat
 * +X% health and attack damage on every unit of the team that wins as much as the bonus does.
 *
 *   team ON  = `count` distinct faction units + fillers, bonus active
 *   team OFF = the same team with this faction's bonuses removed
 *   power    = the X for which OFF with +X% health and damage scores like ON (bisection)
 *
 * Score = own HP left fraction minus enemy HP left fraction, averaged over seeded battles against
 * generated enemies around a floor matched to the OFF team. Power per committed slot
 * (power / count) is compared with the budget band for the threshold's shape; see
 * .agents/skills/faction-builder.
 */
import { simulate } from '../core/battle/simulate';
import type { BattleResult, BattleUnitSetup } from '../core/battle/types';
import type { GameCtx } from '../core/context';
import type { ContentDb, TraitDef, TraitThreshold, UnitDef } from '../core/defs';
import { traitsOf } from '../core/units';
import { createRng } from '../core/rng';
import { autoPlace, generateEnemies } from '../core/run/enemies';
import { contentDb, createGameCtx } from '../content';

const args = process.argv.slice(2);
const argOf = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const SEEDS = Number(argOf('seeds') ?? 120) || 120;
const only = argOf('trait');

/** Budget bands, in team power % per committed slot, by threshold shape. Kept in sync with the skill. */
export function budgetBand(th: TraitThreshold): { lo: number; hi: number; shape: string } {
  const exact = th.match === 'exactly';
  if (th.count === 1) return { lo: 8, hi: 14, shape: 'solo (from 1)' };
  if (th.count >= 7) return { lo: 6, hi: 10, shape: exact ? 'exact, deep' : 'deep (7+)' };
  if (exact) return { lo: 4, hi: 7, shape: 'exact' };
  return { lo: 3, hi: 5.5, shape: 'at least' };
}

const base = createGameCtx();
const act = base.content.db.acts[0];
if (!act) throw new Error('no act');

/**
 * Content where the measured team can play without the trait: every unit gets a twin (`<id>~off`) in
 * an inert faction or class (whichever kind is measured; the other trait stays), and the OFF team
 * fields the twins. Enemies keep their own bonuses either way, so only the player's side changes.
 */
const OFF = '~off';
function withoutTrait(kind: TraitDef['kind']): GameCtx {
  const twins = Object.fromEntries(
    Object.values(contentDb.units).map((u) => [
      `${u.id}${OFF}`,
      {
        ...u,
        id: `${u.id}${OFF}`,
        ...(kind === 'faction' ? { faction: OFF } : { class: OFF }),
        evolvesInto: [],
        pool: 'enemy' as const,
      },
    ]),
  );
  const db: ContentDb = {
    ...contentDb,
    units: { ...contentDb.units, ...twins },
    traits: {
      ...contentDb.traits,
      [OFF]: {
        id: OFF,
        kind,
        name: 'Off',
        blurb: 'Measurement twins.',
        thresholds: [{ count: 11, appliesTo: 'members', description: 'Off.' }],
      },
    },
  };
  return createGameCtx(db);
}
/** The trait under measurement: in the OFF content its members field their twins, fillers do not. */
let measured = '';
const fielded = (ctx: GameCtx, defs: readonly UnitDef[]): string[] =>
  defs.map((d) => (ctx !== base && traitsOf(d).includes(measured) ? `${d.id}${OFF}` : d.id));

const players = Object.values(base.content.db.units).filter((u) => u.pool === 'player');
/**
 * Trait members, fewest stars first, so deep thresholds use the weakest units that reach them; units a
 * run can offer before locked ones, so a locked line only stands in where the trait has nothing else.
 */
const membersOf = (f: string): UnitDef[] =>
  players
    .filter((u) => traitsOf(u).includes(f))
    .sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || a.stars - b.stars || a.cost - b.cost);
/**
 * Common fillers outside the trait, cycling so no single other trait stacks up. Only units a run can
 * offer: a locked line (the Northmen's raiders, spec 0033) would change every other trait's sample.
 */
function fillers(f: string, n: number): UnitDef[] {
  const pool = players.filter((u) => !traitsOf(u).includes(f) && u.stars === 1 && u.unlocked);
  const out: UnitDef[] = [];
  // Step through the pool by a stride that shares no factor with its size, so every unit is reached.
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  let stride = 7;
  while (pool.length > 1 && gcd(stride, pool.length) !== 1) stride++;
  for (let i = 0; out.length < n && i < pool.length * 3; i++) {
    const u = pool[(i * stride) % pool.length];
    if (u && !out.includes(u)) out.push(u);
  }
  return out;
}

function lineup(ctx: GameCtx, defs: readonly UnitDef[], boost = 0): BattleUnitSetup[] {
  const ids = fielded(ctx, defs);
  const cells = autoPlace(ctx, ids, 'player');
  const bonus = boost ? { pct: { maxHp: boost, attackDamage: boost } } : undefined;
  return ids.map((def, i) => ({
    def,
    items: [],
    cell: cells[i] ?? { x: 0, y: 5 },
    ...(bonus ? { bonus } : {}),
  }));
}

function score(r: BattleResult): number {
  const max = new Map<number, { team: string; max: number }>();
  const hp = new Map<number, number>();
  for (const e of r.events) {
    if (e.type === 'unitSpawned') {
      max.set(e.uid, { team: e.team, max: e.maxHp });
      hp.set(e.uid, e.maxHp);
    } else if (e.type === 'damage' || e.type === 'heal') hp.set(e.target, e.hp);
  }
  const frac = (team: string): number => {
    let have = 0;
    let total = 0;
    for (const [uid, m] of max) {
      if (m.team !== team) continue;
      total += m.max;
      have += Math.max(0, Math.min(m.max, hp.get(uid) ?? 0));
    }
    return total ? have / total : 0;
  };
  return frac('player') - frac('enemy');
}

function avgScore(ctx: GameCtx, defs: readonly UnitDef[], floor: number, seeds = SEEDS, boost = 0): number {
  const player = lineup(ctx, defs, boost);
  let sum = 0;
  for (let s = 1; s <= seeds; s++) {
    const enemy = generateEnemies(
      ctx,
      act!,
      { id: 'f', floor, col: 3, type: 'battle', next: [] },
      createRng(s),
    );
    sum += score(simulate({ seed: s, player, enemy }, ctx));
  }
  return sum / seeds;
}

/** Average over the matched floor and its neighbours, which smooths out one floor's quirks. */
function bandScore(ctx: GameCtx, defs: readonly UnitDef[], floor: number, boost = 0): number {
  const floors = [floor - 1, floor, floor + 1].filter((f) => f >= 1 && f <= 14);
  return floors.reduce((a, f) => a + avgScore(ctx, defs, f, SEEDS, boost), 0) / floors.length;
}

/** The team-wide +X% (health and damage) that makes OFF score like ON. Negative if the bonus hurts. */
function equivalentBoost(offCtx: GameCtx, team: readonly UnitDef[], floor: number, target: number): number {
  let lo = -40;
  let hi = 200;
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2;
    if (bandScore(offCtx, team, floor, mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Floor whose enemies the OFF team beats about half the time (score closest to 0). */
function matchedFloor(ctx: GameCtx, defs: readonly UnitDef[]): number {
  let best = 1;
  let bestAbs = Infinity;
  for (let f = 1; f <= 14; f++) {
    const sc = Math.abs(avgScore(ctx, defs, f, 40));
    if (sc < bestAbs) {
      best = f;
      bestAbs = sc;
    }
  }
  return best;
}

const pad = (s: string, n: number): string => s.padEnd(n);
console.log(`Trait power report (${SEEDS} battles per measurement)\n`);
console.log(
  `${pad('trait', 8)}${pad('rule', 7)}${pad('team', 6)}${pad('floor', 7)}${pad('power', 9)}${pad('per slot', 10)}${pad('band', 10)}${pad('shape', 18)}verdict`,
);
let off = 0;
const offBy = { faction: withoutTrait('faction'), class: withoutTrait('class') };
for (const t of Object.values(base.content.db.traits)) {
  if (only && t.id !== only) continue;
  // A god has no line (spec 0173): nothing to take out of a team.
  if (t.kind === 'god') continue;
  const offCtx = offBy[t.kind];
  measured = t.id;
  for (const th of t.thresholds) {
    const members = membersOf(t.id).slice(0, th.count);
    if (members.length < th.count) {
      console.log(`${pad(t.id, 8)}needs ${th.count} distinct units, only ${members.length} exist`);
      off++;
      continue;
    }
    const size = Math.max(th.count, 6);
    const team = [...members, ...fillers(t.id, size - th.count)];
    const floor = matchedFloor(offCtx, team);
    const power = equivalentBoost(offCtx, team, floor, bandScore(base, team, floor));
    const per = power / th.count;
    const band = budgetBand(th);
    const verdict = per < band.lo ? 'WEAK' : per > band.hi ? 'STRONG' : 'ok';
    if (verdict !== 'ok') off++;
    const rule = `${th.match === 'exactly' ? '=' : '>='}${th.count}`;
    console.log(
      `${pad(t.id, 8)}${pad(rule, 7)}${pad(String(team.length), 6)}${pad(String(floor), 7)}${pad(`+${power.toFixed(0)}%`, 9)}${pad(`${per.toFixed(1)}%`, 10)}${pad(`${band.lo}-${band.hi}%`, 10)}${pad(band.shape, 18)}${verdict}`,
    );
  }
}
console.log(
  off === 0
    ? '\nAll trait thresholds are inside their budget bands.'
    : `\n${off} threshold(s) outside budget.`,
);
