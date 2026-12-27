/**
 * Warlord balance (spec 0163): npm run warlords [-- --runs 1000] [--seed 1] [--trial 0] [--workers 12] [--bot plain]
 * Plays the same bot runs led by nobody and by each warlord, and prints how many are won and clear each act. The
 * win rates should stay close together: which warlord you pick changes how you play, not how often you win.
 *
 *   --ease 15             enemies this many % weaker: the bot then wins as often as a better player would
 *   --bot plain           the old bot, as in reports before 2026-12-27; the player bot otherwise
 *   --only widow,herald   these alone (`nobody` is a run without one)
 *   --try drafts.json     drafts instead: [{ "warlord": "champion", "name": "20%", "patch": {…}, "traits": {…} }],
 *                         each laid over the warlord's own entry, `patch` and `traits` replaced whole
 */
import { fork } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { newRun, type GameCtx } from '../core';
import type { WarlordDef } from '../core/config/types';
import { createGameCtx } from '../content';
import { botNamed, playRun } from './bots';

const args = process.argv.slice(2);
const text = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const num = (name: string, fallback: number): number => {
  const v = Number(text(name) ?? NaN);
  return Number.isFinite(v) ? v : fallback;
};
const runs = num('runs', 1000);
const seed0 = num('seed', 1);
const trial = num('trial', 0);
const ease = num('ease', 0);
const only = text('only')?.split(',');
const step = botNamed(text('bot') ?? 'player');
const draftPath = text('try');
const BATCH = 5;

type Draft = { readonly warlord: string; readonly name: string } & Partial<
  Pick<WarlordDef, 'patch' | 'traits' | 'triggers'>
>;
interface Option {
  readonly name: string;
  readonly ctx: GameCtx;
  readonly warlord?: string;
}

const plain = createGameCtx();
const { enemyPct } = plain.config.run;
const base: GameCtx = {
  ...plain,
  config: {
    ...plain.config,
    run: { ...plain.config.run, enemyPct: { ...enemyPct, all: enemyPct.all - ease } },
    // A trial that sets the same number would undo the ease.
    trials: plain.config.trials.map((t) => {
      const all = t.patch.run?.enemyPct?.all;
      if (all === undefined) return t;
      const run = { ...t.patch.run, enemyPct: { ...t.patch.run?.enemyPct, all: all - ease } };
      return { ...t, patch: { ...t.patch, run } };
    }),
  },
};

/** The game with a draft in place of the warlord's own entry. */
function drafted({ warlord, name, ...change }: Draft): Option {
  if (!base.config.warlords.some((w) => w.id === warlord)) throw new Error(`no warlord ${warlord}`);
  const warlords = base.config.warlords.map((w) => (w.id === warlord ? { ...w, ...change } : w));
  return { name: `${warlord}: ${name}`, warlord, ctx: { ...base, config: { ...base.config, warlords } } };
}

const options: readonly Option[] = draftPath
  ? (JSON.parse(readFileSync(draftPath, 'utf8')) as Draft[]).map(drafted)
  : [
      { name: 'nobody', ctx: base },
      ...base.config.warlords.map((w): Option => ({ name: w.id, warlord: w.id, ctx: base })),
    ].filter((o) => !only || only.includes(o.name));
const acts = base.content.db.acts.length;

interface Job {
  readonly option: number;
  readonly seeds: readonly number[];
}
interface Done {
  readonly option: number;
  /** Acts cleared by each run; a won run cleared them all. */
  readonly cleared: readonly number[];
}

if (process.send) {
  process.on('message', ({ option, seeds }: Job) => {
    const o = options[option];
    if (!o) throw new Error(`no option ${option}`);
    const cleared = seeds.map((seed) => {
      const { final } = playRun(o.ctx, newRun(o.ctx, seed, 0, trial, o.warlord), undefined, undefined, step);
      return final.phase.kind === 'ended' && final.phase.outcome === 'victory' ? acts : final.act;
    });
    process.send?.({ option, cleared } satisfies Done);
  });
} else {
  const jobs: Job[] = [];
  for (let at = 0; at < runs; at += BATCH)
    options.forEach((_, option) =>
      jobs.push({
        option,
        seeds: Array.from({ length: Math.min(BATCH, runs - at) }, (_n, k) => seed0 + at + k),
      }),
    );
  const cleared = options.map((): number[] => []);
  const t0 = performance.now();
  // Half the machine by default: the game and the editor stay usable.
  const workers = num('workers', Math.max(1, Math.floor(availableParallelism() / 2)));
  await Promise.all(
    Array.from(
      { length: workers },
      () =>
        new Promise<void>((resolve, reject) => {
          const w = fork(fileURLToPath(import.meta.url), args, { execArgv: ['--import', 'tsx'] });
          const give = (): void => {
            const job = jobs.shift();
            if (job) w.send(job);
            else {
              w.removeAllListeners();
              w.kill();
              resolve();
            }
          };
          w.on('error', reject);
          w.on('exit', (code) => reject(new Error(`a worker stopped (${code})`)));
          w.on('message', (d: Done) => {
            cleared[d.option]?.push(...d.cleared);
            give();
          });
          give();
        }),
    ),
  );

  const share = (list: readonly number[], n: number): number =>
    list.filter((c) => c >= n).length / list.length;
  const width = Math.max(...options.map((o) => o.name.length)) + 2;
  console.log(
    `\n${runs} bot runs each, seeds ${seed0} to ${seed0 + runs - 1}${trial ? `, trial ${trial}` : ''}${ease ? `, enemies ${ease}% weaker` : ''} (${((performance.now() - t0) / 1000).toFixed(0)}s)\n`,
  );
  console.log(
    `${'Led by'.padEnd(width)}${'Won (± 1 error)'.padStart(16)}${Array.from({ length: acts - 1 }, (_, a) => `Act ${a + 1}`.padStart(8)).join('')}`,
  );
  options.forEach((o, i) => {
    const list = cleared[i] ?? [];
    const won = share(list, acts);
    const error = Math.sqrt((won * (1 - won)) / list.length);
    console.log(
      `${o.name.padEnd(width)}${`${(100 * won).toFixed(1)}% ± ${(100 * error).toFixed(1)}`.padStart(16)}${Array.from({ length: acts - 1 }, (_, a) => `${(100 * share(list, a + 1)).toFixed(1)}%`.padStart(8)).join('')}`,
    );
  });
}
