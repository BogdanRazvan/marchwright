/**
 * Team mix report: npm run comps
 *
 * Random 5 unit teams with 0 to 5 tanks: their win share against random balanced teams (2 tanks) of the
 * same star, at 2★ and 3★, and at 2★ their win rate against the hard floors' enemies. Stacking tanks
 * should not pay: an all tank team must win at most half its battles against balanced teams, and do no
 * better on the hard floors than the best team with 1 to 3 tanks (spec 0012).
 */
import { createGameCtx } from '../content';
import {
  BALANCED_TANKS,
  HARD_FLOORS,
  HARD_FLOOR_TEAMS,
  TEAM_SIZE,
  hardFloors,
  headToHead,
  tankTeamValue,
} from './compPower';

const ctx = createGameCtx();
const pct = (x: number): string => `${Math.round(x * 100)}%`.padStart(5);
const ks = Array.from({ length: TEAM_SIZE + 1 }, (_, k) => k);
let off = 0;

console.log(`Team mix report: random ${TEAM_SIZE} unit teams by number of tanks\n`);
console.log(`Against random balanced teams (${BALANCED_TANKS} tanks) of the same star, win share:`);
console.log(`       ${ks.map((k) => `${k} T`.padStart(5)).join('')}`);
for (const stars of [2, 3]) {
  const rates = ks.map((k) => headToHead(ctx, stars, k));
  const stacked = rates[TEAM_SIZE] ?? 0;
  const bad = stacked > 0.5;
  if (bad) off++;
  console.log(`  ${stars}★   ${rates.map(pct).join('')}${bad ? '   <- all tanks beats balanced teams' : ''}`);
}

const floors = ks.map((k) =>
  hardFloors(ctx, k, HARD_FLOOR_TEAMS, k === TEAM_SIZE ? null : tankTeamValue(ctx, 2)),
);
const mixedBest = Math.max(...floors.slice(1, 4));
const stacked = floors[TEAM_SIZE] ?? 0;
const bad = stacked > mixedBest;
if (bad) off++;
console.log(`\n2★ teams against floors ${HARD_FLOORS.join(', ')}, win rate:`);
console.log(`       ${floors.map(pct).join('')}${bad ? '   <- all tanks beats the best mix' : ''}`);
console.log(off ? `\n${off} check(s) reward stacking tanks.` : '\nNo check rewards stacking tanks.');
