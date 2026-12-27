/**
 * Balance simulator: npm run sim -- --runs 500 [--seed 1] [--trial 3] [--warlord widow] [--bot plain]
 *   [--workers 10] [--json report.json]
 * Plays full runs with the player bot (`playerBot.ts`; `--bot plain` for the old one, as in reports before
 * 2026-12-27) and prints win rate, floor reached, health lost per floor, and per-unit / per-item pick and win
 * rates. Each run is played in a worker process, on half the cores.
 */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { earned, newRun, type RunState } from '../core';
import { createGameCtx } from '../content';
import { botNamed, playRun, type BotLog } from './bots';

const args = process.argv.slice(2);
const arg = (name: string, fallback: number): number => {
  const i = args.indexOf(`--${name}`);
  const v = i >= 0 ? Number(args[i + 1]) : NaN;
  return Number.isFinite(v) ? v : fallback;
};
const runs = arg('runs', 200);
const seed0 = arg('seed', 1);
const trial = arg('trial', 0);
const ledIdx = args.indexOf('--warlord');
const warlord = ledIdx >= 0 ? args[ledIdx + 1] : undefined;
const botIdx = args.indexOf('--bot');
const bot = botIdx >= 0 ? (args[botIdx + 1] ?? '') : 'player';
const step = botNamed(bot);
const jsonIdx = args.indexOf('--json');
const jsonPath = jsonIdx >= 0 ? args[jsonIdx + 1] : undefined;

const ctx = createGameCtx();
// Run floors over every act (act 2's map is floors 16 to 30, spec 0014).
const acts = ctx.content.db.acts;
const floors = acts.reduce((n, a) => n + a.map.floors, 0);
const cleared = new Array<number>(acts.length).fill(0);

let wins = 0;
let minigames = 0;
/** Common items the run ended with, a fused one counted by the commons in it. */
let commons = 0;
const siegeFights: { tries: number; wins: number }[] = [];
const reached = new Array<number>(floors + 1).fill(0);
const healthLost = new Array<number>(floors + 1).fill(0);
const unitPicks = new Map<string, number>();
const unitRuns = new Map<string, { runs: number; wins: number }>();
/** How many commons went into an item. */
const commonsIn = (id: string): number =>
  ctx.content.db.recipes.find((r) => r.output === id)?.inputs.reduce((n, i) => n + commonsIn(i), 0) ?? 1;
const itemRuns = new Map<string, { runs: number; wins: number }>();
// Spec 0032: runs and wins per faction in the run pool, and stars on the final board.
const factionRuns = new Map<string, { runs: number; wins: number }>();
let twoStars = 0;
let threeStars = 0;
let threeStarWins = 0;
/** Runs that earned each achievement (spec 0165). */
const achieved = new Map<string, number>();
const t0 = performance.now();

interface Played {
  readonly seed: number;
  readonly final: RunState;
  readonly log: BotLog;
  readonly got: readonly string[];
}
if (process.send) {
  process.on('message', (seed: number) => {
    const got = new Set<string>();
    const { final, log } = playRun(
      ctx,
      newRun(ctx, seed, 0, trial, warlord),
      undefined,
      (before, after) => {
        for (const id of earned(ctx, before, after, {})) got.add(id);
      },
      step,
    );
    process.send?.({ seed, final, log, got: [...got] } satisfies Played);
  });
  // Nothing below is the worker's: it plays what it is sent until it is disconnected.
  await new Promise(() => undefined);
}

const played: Played[] = [];
let nextSeed = seed0;
await Promise.all(
  Array.from(
    { length: Math.min(runs, arg('workers', Math.max(1, Math.floor(availableParallelism() / 2)))) },
    () =>
      new Promise<void>((resolve, reject) => {
        const w = fork(fileURLToPath(import.meta.url), args, { execArgv: ['--import', 'tsx'] });
        const give = (): void => {
          if (nextSeed < seed0 + runs) w.send(nextSeed++);
          else {
            w.removeAllListeners();
            w.kill();
            resolve();
          }
        };
        w.on('error', reject);
        w.on('exit', (code) => reject(new Error(`a worker stopped (${code})`)));
        w.on('message', (d: Played) => {
          played.push(d);
          give();
        });
        give();
      }),
  ),
);
// In seed order, whichever worker was faster: the same options give the same report.
played.sort((a, b) => a.seed - b.seed);

for (const { final, log, got } of played) {
  for (const id of got) achieved.set(id, (achieved.get(id) ?? 0) + 1);
  const won = final.phase.kind === 'ended' && final.phase.outcome === 'victory';
  if (won) wins++;
  // An act is cleared when the run moved past it, or won with it as the last.
  for (let a = 0; a < acts.length; a++) if (final.act > a || won) cleared[a] = (cleared[a] ?? 0) + 1;
  const floor = final.map.nodes[final.path[final.path.length - 1] ?? '']?.floor ?? 0;
  reached[floor] = (reached[floor] ?? 0) + 1;
  final.stats.healthLostByFloor.forEach((n, f) => (healthLost[f] = (healthLost[f] ?? 0) + n));
  minigames += log.minigames ?? 0;
  (log.siegeFights ?? []).forEach((e, w) => {
    const t = (siegeFights[w] ??= { tries: 0, wins: 0 });
    // A fight never reached is a hole in the list, and null once it came from a worker.
    t.tries += e?.tries ?? 0;
    t.wins += e?.wins ?? 0;
  });
  for (const id of log.picks) unitPicks.set(id, (unitPicks.get(id) ?? 0) + 1);
  // Final warband composition: what the run ended with.
  for (const id of new Set(final.units.map((u) => u.def))) {
    const e = unitRuns.get(id) ?? { runs: 0, wins: 0 };
    e.runs++;
    if (won) e.wins++;
    unitRuns.set(id, e);
  }
  for (const id of [...final.inventory, ...final.units.flatMap((u) => u.items)]) commons += commonsIn(id);
  for (const f of final.pool.factions) {
    const e = factionRuns.get(f) ?? { runs: 0, wins: 0 };
    e.runs++;
    if (won) e.wins++;
    factionRuns.set(f, e);
  }
  const board = final.units
    .filter((u) => u.slot.kind === 'board')
    .map((u) => ctx.content.db.units[u.def]?.stars ?? 1);
  twoStars += board.filter((n) => n === 2).length;
  threeStars += board.filter((n) => n >= 3).length;
  if (won && board.some((n) => n >= 3)) threeStarWins++;
  for (const id of new Set(final.units.flatMap((u) => u.items))) {
    const e = itemRuns.get(id) ?? { runs: 0, wins: 0 };
    e.runs++;
    if (won) e.wins++;
    itemRuns.set(id, e);
  }
}

const pct = (n: number, d: number): string => (d ? `${((100 * n) / d).toFixed(1)}%` : '-');
const pad = (s: string, n: number): string => s.padEnd(n);
const rpad = (s: string, n: number): string => s.padStart(n);
const ms = performance.now() - t0;

console.log(
  `\nMarchwright balance report: ${runs} ${bot} bot runs, seeds ${seed0}..${seed0 + runs - 1}${trial ? `, trial ${trial}` : ''}${warlord ? `, led by ${warlord}` : ''} (${(ms / 1000).toFixed(1)}s)\n`,
);
console.log(`Win rate: ${pct(wins, runs)} (${wins}/${runs})`);
acts.forEach((act, i) => {
  const before = i === 0 ? runs : (cleared[i - 1] ?? 0);
  console.log(
    `  ${act.name}: cleared by ${pct(cleared[i] ?? 0, runs)} of runs, ${pct(cleared[i] ?? 0, Math.max(1, before))} of those that reached it`,
  );
});
console.log(`  Floor reached on average: ${(reached.reduce((n, k, f) => n + k * f, 0) / runs).toFixed(1)}`);
console.log(`  Items held at the end, in commons: ${(commons / runs).toFixed(1)} a run`);
console.log(`  Minigame visits: ${(minigames / runs).toFixed(2)} a run`);
// Siege fights won over fights fought, and sieges won outright (spec 0104).
const STAGE_NAMES = ['wall', 'courtyard', 'keep'];
console.log(
  `  Siege fights won: ${siegeFights.map((e, w) => `${STAGE_NAMES[w] ?? w + 1} ${pct(e.wins, e.tries)} of ${e.tries}`).join(', ') || 'none fought'}`,
);
console.log(
  `  Sieges taken: ${pct(siegeFights[2]?.wins ?? 0, siegeFights[0]?.tries ?? 0)} of ${siegeFights[0]?.tries ?? 0}`,
);
console.log('');

console.log('Floor reached (where the run ended)   Health lost per run, by floor');
for (let f = 1; f <= floors; f++) {
  const n = reached[f] ?? 0;
  const bar = '#'.repeat(Math.round((40 * n) / runs));
  console.log(
    `  ${rpad(String(f), 2)}  ${rpad(pct(n, runs), 6)} ${pad(bar, 28)}  ${((healthLost[f] ?? 0) / runs).toFixed(2)}`,
  );
}

console.log(
  `\nFinal board: ${(twoStars / runs).toFixed(2)} at 2 stars, ${(threeStars / runs).toFixed(2)} at 3 stars or more a run; a 3 star in ${pct(threeStarWins, wins)} of won runs`,
);
console.log('\nAchievements earned (no dailies here)   of runs');
for (const a of ctx.config.achievements)
  if (a.rule.kind !== 'dailies')
    console.log(`  ${pad(a.id, 24)}${rpad(pct(achieved.get(a.id) ?? 0, runs), 16)}`);
console.log('\nFactions in the run pool   runs   win rate');
for (const [f, e] of [...factionRuns].sort((a, b) => a[1].wins / a[1].runs - b[1].wins / b[1].runs))
  console.log(
    `  ${pad(ctx.content.db.traits[f]?.name ?? f, 24)}${rpad(String(e.runs), 5)}${rpad(pct(e.wins, e.runs), 11)}`,
  );

const ld = ctx.content.db;
console.log('\nUnits                 picks/run   in final warband   win rate when held');
for (const u of Object.values(ld.units)
  .filter((x) => x.pool === 'player')
  .sort((a, b) => a.stars - b.stars || a.cost - b.cost || a.name.localeCompare(b.name))) {
  const e = unitRuns.get(u.id) ?? { runs: 0, wins: 0 };
  console.log(
    `  ${pad(`${u.name} (${(ctx.config.units.rarities[u.rarity - 1] ?? '?').slice(0, 1)}${u.stars}★)`, 22)}${rpad(((unitPicks.get(u.id) ?? 0) / runs).toFixed(2), 7)}${rpad(pct(e.runs, runs), 16)}${rpad(pct(e.wins, e.runs), 19)}`,
  );
}

console.log('\nItems                 held at end   win rate when held');
for (const it of Object.values(ld.items).sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name))) {
  const e = itemRuns.get(it.id) ?? { runs: 0, wins: 0 };
  console.log(
    `  ${pad(`${it.name} (T${it.tier})`, 22)}${rpad(pct(e.runs, runs), 11)}${rpad(pct(e.wins, e.runs), 19)}`,
  );
}

if (jsonPath) {
  const { writeFileSync } = await import('node:fs');
  writeFileSync(
    jsonPath,
    JSON.stringify(
      {
        runs,
        winRate: wins / runs,
        reached,
        healthLostPerRun: healthLost.map((n) => n / runs),
        units: Object.fromEntries(unitRuns),
        items: Object.fromEntries(itemRuns),
        factions: Object.fromEntries(factionRuns),
        finalBoard: { twoStars: twoStars / runs, threeStars: threeStars / runs },
        picks: Object.fromEntries(unitPicks),
      },
      null,
      2,
    ),
  );
  console.log(`\nWrote ${jsonPath}`);
}
