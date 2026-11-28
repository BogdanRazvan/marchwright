/**
 * Evolution balance report: npm run evolutions [-- --seeds 30]
 *
 * Every common line offers two evolution paths at each level. This pits path A against path B in
 * mirror matches (same teammates, sides swapped every other battle) and reports, per first battle
 * style and level, the average health margin (A's remaining health share minus B's; -1..1, 0 = even) and
 * A's win rate, in a team of four and in a duel. Mirror fights are nearly deterministic, so the
 * margin is the main measure: a fair pair keeps the team margin within ±0.08. A's team wins must
 * stay within 30-70% (a few matchups flipping moves whole blocks of seeds, so wins are coarse).
 */
import { simulate } from '../core/battle/simulate';
import type { BattleUnitSetup } from '../core/battle/types';
import type { GameCtx } from '../core/context';
import { autoPlace } from '../core/run/enemies';
import { createGameCtx } from '../content';

const args = process.argv.slice(2);
const i = args.indexOf('--seeds');
const SEEDS = i >= 0 ? Number(args[i + 1]) || 30 : 30;
const ctx: GameCtx = createGameCtx();
const db = ctx.content.db;

const lineup = (ids: readonly string[], team: 'player' | 'enemy'): BattleUnitSetup[] => {
  const cells = autoPlace(ctx, ids, team);
  return ids.map((def, k) => ({ def, items: [], cell: cells[k] ?? { x: 0, y: 0 } }));
};

/** Remaining health share of a team at the end of a battle. */
function hpShare(r: ReturnType<typeof simulate>, team: 'player' | 'enemy'): number {
  const max = new Map<number, number>();
  const hp = new Map<number, number>();
  for (const e of r.events) {
    if (e.type === 'unitSpawned' && e.team === team) {
      max.set(e.uid, e.maxHp);
      hp.set(e.uid, e.maxHp);
    } else if ((e.type === 'damage' || e.type === 'heal') && max.has(e.target)) hp.set(e.target, e.hp);
  }
  let have = 0;
  let total = 0;
  for (const [uid, m] of max) {
    total += m;
    have += Math.max(0, Math.min(m, hp.get(uid) ?? 0));
  }
  return total ? have / total : 0;
}

/** A's win share and average health margin over SEEDS battles, sides alternating. */
function winRate(a: readonly string[], b: readonly string[]): { win: number; margin: number } {
  let wins = 0;
  let margin = 0;
  for (let s = 1; s <= SEEDS; s++) {
    const aIsPlayer = s % 2 === 0;
    const r = simulate(
      aIsPlayer
        ? { seed: s, player: lineup(a, 'player'), enemy: lineup(b, 'enemy') }
        : { seed: s, player: lineup(b, 'player'), enemy: lineup(a, 'enemy') },
      ctx,
    );
    const aWon = (r.winner === 'player') === aIsPlayer;
    wins += aWon ? 1 : 0;
    const mine = aIsPlayer ? 'player' : 'enemy';
    margin += hpShare(r, mine) - hpShare(r, aIsPlayer ? 'enemy' : 'player');
  }
  return { win: wins / SEEDS, margin: margin / SEEDS };
}

interface Row {
  team: { win: number; margin: number }[];
  duel: { win: number; margin: number }[];
  names: [string, string];
}
const rows = new Map<string, Row>();
const commons = Object.values(db.units).filter((u) => u.stars === 1 && u.pool === 'player');

for (const c of commons) {
  // Teammates: the other commons of the same faction (symmetric on both sides).
  const mates = commons
    .filter((m) => m.faction === c.faction && m.id !== c.id)
    .slice(0, 3)
    .map((m) => m.id);
  let level = [c.id];
  for (let lvl = 2; lvl <= 4; lvl++) {
    const [a, b] = db.units[level[0] ?? '']?.evolvesInto ?? [];
    if (!a || !b) break;
    const da = db.units[a];
    const dbb = db.units[b];
    const key = `${c.styles[0] ?? '?'} L${lvl}`;
    const row = rows.get(key) ?? {
      team: [],
      duel: [],
      names: [da?.passive?.name ?? a, dbb?.passive?.name ?? b],
    };
    row.team.push(winRate([a, ...mates], [b, ...mates]));
    row.duel.push(winRate([a], [b]));
    rows.set(key, row);
    level = [a];
  }
}

const mean = (xs: number[]): number => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
const pct = (x: number): string => `${Math.round(x * 100)}%`.padStart(5);
const sgn = (x: number): string => `${x >= 0 ? '+' : ''}${x.toFixed(2)}`.padStart(6);
console.log(`Evolution paths, A vs B (${SEEDS} battles each, sides alternating)\n`);
console.log(
  `${'style / level'.padEnd(16)}${'A vs B'.padEnd(28)}${'team margin'.padEnd(13)}${'team wins'.padEnd(11)}duel margin`,
);
let off = 0;
for (const [key, r] of [...rows].sort()) {
  const tm = mean(r.team.map((x) => x.margin));
  const tw = mean(r.team.map((x) => x.win));
  const dm = mean(r.duel.map((x) => x.margin));
  const bad = Math.abs(tm) > 0.08 || tw < 0.3 || tw > 0.7;
  if (bad) off++;
  console.log(
    `${key.padEnd(16)}${`${r.names[0]} vs ${r.names[1]}`.padEnd(28)}${sgn(tm).padEnd(13)}${pct(tw).padEnd(11)}${sgn(dm)}${bad ? '  <- off' : ''}`,
  );
}
console.log(
  off
    ? `\n${off} row(s) off balance (team margin beyond ±0.08 or team wins outside 30-70%).`
    : '\nAll paths evenly matched.',
);
