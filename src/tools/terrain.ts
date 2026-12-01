/**
 * Terrain report: npm run terrain [-- --matches 1000]
 *
 * For each battlefield layout (spec 0036): the player side's win rate over seeded mirror matches, the
 * same random 5 unit team on both sides, each placed around the ground by autoPlace. Open ground is the
 * baseline (the side that acts first within a tick may carry a small edge). Mirrored layouts must land
 * within 5 points of the baseline; one sided layouts show how much they help the side they favour.
 */
import { simulate } from '../core/battle/simulate';
import type { BattleUnitSetup } from '../core/battle/types';
import type { GameCtx } from '../core/context';
import { autoPlace } from '../core/run/enemies';
import { createRng } from '../core/rng';
import { resolveLayout, type TerrainGrid } from '../core/terrain';
import { createGameCtx } from '../content';

const TEAM = 5;
/** Mirrored layouts may stray this far from the open ground baseline. */
const BAND = 0.05;

const arg = process.argv.indexOf('--matches');
const matches = arg >= 0 ? Math.max(10, Number(process.argv[arg + 1]) || 1000) : 1000;
const ctx = createGameCtx();
const pool = Object.values(ctx.content.db.units)
  .filter((u) => u.pool === 'player')
  .map((u) => u.id)
  .sort();

/** Player side wins (draws count half) over `matches` mirror matches on this ground. */
export function sideRate(c: GameCtx, terrain: TerrainGrid | undefined, n: number): number {
  let score = 0;
  for (let i = 1; i <= n; i++) {
    const r = createRng(i * 7919);
    const team = Array.from({ length: TEAM }, () => r.pick(pool));
    const side = (t: 'player' | 'enemy'): BattleUnitSetup[] => {
      const cells = autoPlace(c, team, t, terrain);
      return team.map((def, j) => ({ def, items: [], cell: cells[j] ?? { x: 0, y: 0 } }));
    };
    const res = simulate(
      { seed: i, player: side('player'), enemy: side('enemy'), ...(terrain ? { terrain } : {}) },
      c,
    );
    score += res.winner === 'player' ? 1 : res.winner === 'enemy' ? 0 : 0.5;
  }
  return score / n;
}

const pct = (x: number): string => `${(x * 100).toFixed(1)}%`.padStart(7);
const base = sideRate(ctx, undefined, matches);
console.log(`Terrain report: ${matches} mirror matches per layout, random ${TEAM} unit teams\n`);
console.log(`open ground          ${pct(base)}   (baseline)`);
let off = 0;
for (const l of Object.values(ctx.content.db.layouts).sort((a, b) => a.id.localeCompare(b.id))) {
  const rate = sideRate(ctx, resolveLayout(l), matches);
  const d = rate - base;
  const bad = l.mirrored && Math.abs(d) > BAND;
  if (bad) off++;
  const note = l.mirrored
    ? bad
      ? '<- mirrored, off the baseline'
      : 'mirrored'
    : `favours ${l.favours}${(l.favours === 'player' ? d < 0 : d > 0) ? '  <- helps the other side' : ''}`;
  console.log(
    `${l.id.padEnd(20)} ${pct(rate)}   ${(d >= 0 ? '+' : '') + (d * 100).toFixed(1)} pts   ${note}`,
  );
}
console.log(
  off ? `\n${off} mirrored layout(s) outside the band.` : '\nEvery mirrored layout within the band.',
);
