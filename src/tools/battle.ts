/**
 * Headless battle: npm run battle -- --seed 7 [--events]
 * Pits a fixed sample lineup against a generated floor-6 enemy team and prints the result.
 */
import { simulate } from '../core/battle/simulate';
import type { BattleInput } from '../core/battle/types';
import { createRng } from '../core/rng';
import { generateEnemies } from '../core/run/enemies';
import { createGameCtx } from '../content';

const args = process.argv.slice(2);
const seed = Number(args[args.indexOf('--seed') + 1] ?? 1) || 1;
const showEvents = args.includes('--events');
const ctx = createGameCtx();
const act = ctx.content.db.acts[0];
if (!act) throw new Error('no act');

const input: BattleInput = {
  seed,
  player: [
    { def: 'sworn_squire', items: ['bulwark_plate'], cell: { x: 2, y: 3 } },
    { def: 'bark_warden', items: [], cell: { x: 3, y: 3 } },
    { def: 'silent_shadow_initiate', items: ['bloodfang'], cell: { x: 1, y: 3 } },
    { def: 'ranger_scout', items: ['stormfeather'], cell: { x: 2, y: 5 } },
    { def: 'mage_apprentice', items: [], cell: { x: 3, y: 5 } },
  ],
  enemy: generateEnemies(
    ctx,
    act,
    { id: '6:3', floor: 6, col: 3, type: 'battle', next: [] },
    createRng(seed),
  ),
};

const result = simulate(input, ctx);
if (showEvents) for (const e of result.events) console.log(JSON.stringify(e));
console.log(
  `winner: ${result.winner} after ${(result.ticks / ctx.config.battle.ticksPerSecond).toFixed(1)}s, ${result.events.length} events`,
);
for (const s of result.stats)
  console.log(
    `${s.team.padEnd(6)} ${s.def.padEnd(16)} dealt ${String(s.damageDealt).padStart(5)}  taken ${String(s.damageTaken).padStart(5)}  healed ${String(s.healing).padStart(5)}  ${s.survived ? 'alive' : 'dead'}`,
  );
