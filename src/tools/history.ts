/**
 * Run history report (spec 0043): npm run history -- <exported run .json> [--all]
 *
 * Replays every fight of a run exported from the game's Run history, with today's content, and prints
 * for each: the result, both lineups, who dealt and took the damage, who fell first. Losses (all fights
 * with --all) get the full damage report for both sides. A fight whose replay ends differently from the
 * one played is flagged: the content changed since.
 */
import { readFileSync } from 'node:fs';
import { battleMeter, type MeterRow } from '../core/battle/meter';
import { simulate } from '../core/battle/simulate';
import type { BattleResult } from '../core/battle/types';
import { createGameCtx } from '../content';
import type { HistoryBattle, HistoryFile } from '../ui/history';

const path = process.argv.slice(2).find((a) => !a.startsWith('--'));
const all = process.argv.includes('--all');
if (!path) {
  console.error('usage: npm run history -- <marchwright-run-....json> [--all]');
  process.exit(1);
}
const file = JSON.parse(readFileSync(path, 'utf8')) as HistoryFile;
if (file.kind !== 'marchwright-run') throw new Error('not an exported Marchwright run');
const run = file.run;
const ctx = createGameCtx();
const db = ctx.content.db;
const name = (id: string): string => db.units[id]?.name ?? id;
const pad = (s: string | number, n: number): string => String(s).padStart(n);
/** Health before a fight or choice (older records hold lives). */
const life = (r: { health?: number; lives?: number }): string =>
  r.health !== undefined ? `health ${r.health}` : `lives ${r.lives ?? '?'}`;

const won = run.battles.filter((b) => b.won).length;
console.log(
  `Run seed ${run.seed}${run.trial ? `, trial ${run.trial}` : ''}${run.warlord ? `, led by ${run.warlord}` : ''}, ${new Date(run.startedAt).toISOString().slice(0, 16)}: ${run.outcome ?? 'in progress'}` +
    `, ${run.battles.length} fights (${won} won, ${run.battles.length - won} lost)${run.partial ? ', partial' : ''}\n`,
);

function table(rows: readonly MeterRow[]): void {
  console.log('      unit                  attack  ability    taken   healed  crits');
  for (const r of rows)
    console.log(
      `      ${name(r.def).padEnd(20)} ${pad(Math.round(r.attack), 7)} ${pad(Math.round(r.ability), 8)} ${pad(
        Math.round(r.taken),
        8,
      )} ${pad(Math.round(r.healed), 8)} ${pad(r.crits, 6)}`,
    );
}

function report(b: HistoryBattle, i: number): void {
  let res: BattleResult;
  try {
    res = simulate(b.input, ctx);
  } catch (e) {
    console.log(`#${i + 1} floor ${b.floor} ${b.node}: can't replay (${String(e)})`);
    return;
  }
  const replayWon = res.winner === 'player';
  const p = battleMeter(res.events, 'player', db);
  const e = battleMeter(res.events, 'enemy', db);
  const dealt = (rows: MeterRow[]): number => rows.reduce((n, r) => n + r.attack + r.ability, 0);
  const deaths = res.events.filter((x) => x.type === 'unitDied');
  const spawned = new Map(
    res.events.flatMap((x) =>
      x.type === 'unitSpawned' ? [[x.uid, { def: x.def, team: x.team }] as const] : [],
    ),
  );
  const firstFell = deaths[0] ? spawned.get(deaths[0].uid) : undefined;
  const sec = (res.ticks / ctx.config.battle.ticksPerSecond).toFixed(1);
  console.log(
    `#${pad(i + 1, 2)} act ${b.act + 1} floor ${pad(b.floor, 2)} ${b.node.padEnd(6)} ${b.won ? 'WON ' : 'LOST'}` +
      `  ${sec}s  dealt ${Math.round(dealt(p))} vs ${Math.round(dealt(e))}` +
      `  ${life(b)}${b.healthLost ? ` (lost ${b.healthLost})` : ''} gold ${b.gold}${replayWon !== b.won ? '  (replays differently: content changed)' : ''}`,
  );
  console.log(
    `      you:   ${b.input.player.map((u) => name(u.def) + (u.items.length ? `[${u.items.join('+')}]` : '')).join(', ')}`,
  );
  console.log(
    `      enemy: ${b.input.enemy.map((u) => name(u.def) + (u.items.length ? `[${u.items.join('+')}]` : '')).join(', ')}`,
  );
  if (!b.won || all) {
    const top = e[0];
    if (top)
      console.log(`      enemy's top damage: ${name(top.def)} ${Math.round(top.attack + top.ability)}`);
    if (firstFell) console.log(`      first to fall: ${name(firstFell.def)} (${firstFell.team})`);
    console.log('    yours');
    table(p);
    console.log('    theirs');
    table(e);
  }
}

run.battles.forEach(report);
if (run.events?.length) {
  console.log('\nEvents:');
  for (const e of run.events)
    console.log(
      `  act ${e.act + 1} floor ${pad(e.floor, 2)}  ${e.title}: "${e.choice}"  (${life(e)}, gold ${e.gold})`,
    );
}
if (run.endCause) console.log(`\nEnded: ${JSON.stringify(run.endCause)}`);
if (run.finalWarband)
  console.log(
    `\nFinal warband: ${run.finalWarband.map((u) => `${name(u.def)}${u.at === 'bench' ? ' (bench)' : ''}`).join(', ')}`,
  );
