/**
 * Difficulty against real warbands: npm run gauntlet [-- --fights 60] [--stats 1.2] [--workers 10]
 *
 * The bot plays far worse than a person, so its win rate says little about how hard the game feels. This takes the
 * warbands a person really fielded (`docs/playtest/warbands.json`, from the game's run history) and sends each
 * against newly rolled enemies of its own floor, `--fights` times. Per act and kind of fight it prints the share
 * won, the share of the warband left standing and the length; then the same per run, and the wins per boss.
 * `--stats 1.2` tries enemies with 1.2 times the health and attack damage. The bonuses a run's fight had
 * (warlord, trial) stay as they were played. The runs in the file were played before the game got harder.
 */
import { fork } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createGameCtx } from '../content';
import {
  createRng,
  generateEnemies,
  hashSeed,
  rollBossSkills,
  simulate,
  type BattleInput,
  type MapNode,
} from '../core';

interface Fight {
  readonly act: number;
  readonly floor: number;
  readonly type: 'battle' | 'elite' | 'boss';
  readonly input: Omit<BattleInput, 'enemy' | 'seed'>;
}
interface Result {
  readonly boss: string | null;
  readonly won: boolean;
  readonly left: number;
  readonly sec: number;
}

const args = process.argv.slice(2);
const num = (name: string, fallback: number): number => {
  const v = Number(args[args.indexOf(`--${name}`) + 1]);
  return args.includes(`--${name}`) && Number.isFinite(v) ? v : fallback;
};
const fightsEach = num('fights', 60);
const stats = num('stats', 1);
const { runs } = JSON.parse(readFileSync('docs/playtest/warbands.json', 'utf8')) as {
  runs: { name: string; fights: Fight[] }[];
};
const jobs = runs.flatMap((r) => r.fights.map((fight) => ({ run: r.name, fight })));

function fightAll(job: number): Result[] {
  const ctx = createGameCtx();
  const fight = jobs[job]?.fight;
  const act = fight && ctx.content.db.acts[fight.act];
  if (!act) return [];
  const node: MapNode = { id: `${fight.floor}:3`, floor: fight.floor, col: 3, type: fight.type, next: [] };
  return Array.from({ length: fightsEach }, (_, k): Result => {
    const seed = hashSeed(7, 'gauntlet', job, k);
    const rng = createRng(seed);
    const boss = fight.type === 'boss' ? act.bosses[k % act.bosses.length] : undefined;
    const enemy = generateEnemies(
      ctx,
      act,
      node,
      rng,
      fight.input.terrain,
      boss ? { boss: { boss, skills: rollBossSkills(ctx, boss, (ids) => rng.shuffle(ids)) } } : {},
    ).map((u) => {
      const pct = Math.round((100 + (u.bonus?.pct?.maxHp ?? 0)) * stats - 100);
      return { ...u, bonus: { pct: { maxHp: pct, attackDamage: pct } } };
    });
    const r = simulate({ ...fight.input, seed, enemy }, ctx);
    const own = r.stats.filter((u) => u.team === 'player' && u.setup !== undefined);
    return {
      boss: boss?.unit ?? null,
      won: r.winner === 'player',
      left: own.filter((u) => u.survived).length / Math.max(1, own.length),
      sec: r.ticks / ctx.config.battle.ticksPerSecond,
    };
  });
}

function report(results: readonly Result[][]): void {
  const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  const line = (label: string, rs: readonly Result[]): void =>
    console.log(
      `  ${label.padEnd(16)}${(100 * mean(rs.map((r) => +r.won))).toFixed(0).padStart(4)}% won` +
        `${(100 * mean(rs.map((r) => r.left))).toFixed(0).padStart(5)}% left standing` +
        `${mean(rs.map((r) => r.sec))
          .toFixed(0)
          .padStart(5)}s`,
    );
  for (const run of [null, ...runs.map((r) => r.name)]) {
    console.log(`\n${run ?? `All ${runs.length} runs`}`);
    for (const act of [0, 1, 2])
      for (const type of ['battle', 'elite', 'boss']) {
        const rs = results.filter((_, i) => {
          const j = jobs[i];
          return j && j.fight.act === act && j.fight.type === type && (run === null || j.run === run);
        });
        if (rs.length) line(`act ${act + 1} ${type}`, rs.flat());
      }
  }
  console.log('\nBosses, against every warband that met one in the act');
  const met = results.flat();
  for (const boss of new Set(met.map((r) => r.boss)))
    if (boss)
      line(
        boss,
        met.filter((r) => r.boss === boss),
      );
}

if (process.send) {
  process.on('message', (job: number) => process.send?.({ job, results: fightAll(job) }));
} else {
  const results: Result[][] = [];
  let next = 0;
  let done = 0;
  const workers = Math.min(jobs.length, num('workers', Math.max(1, Math.floor(availableParallelism() / 2))));
  for (let i = 0; i < workers; i++) {
    const w = fork(fileURLToPath(import.meta.url), args, { execArgv: ['--import', 'tsx'] });
    const give = (): void => {
      if (next < jobs.length) w.send(next++);
      else w.disconnect();
    };
    w.on('error', (e) => {
      throw e;
    });
    w.on('exit', (code) => {
      if (code) throw new Error(`a worker stopped (${code})`);
    });
    w.on('message', (d: { job: number; results: Result[] }) => {
      results[d.job] = d.results;
      if (++done === jobs.length) report(results);
      give();
    });
    give();
  }
}
