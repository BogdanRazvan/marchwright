/**
 * Act boss balance (spec 0153): npm run bosses [-- --teams 400] [--fights 10] [--seed 1] [--workers 12]
 * Plays bot runs until each act's boss has met `teams` warbands. Every warband then fights all the act's
 * bosses, `fights` times each on fresh seeds and skill rolls, and the run goes on by its own fight's result.
 * Prints the win rate per boss and per skill, the length of a fight, and how many runs clear each act.
 *
 *   --runs 800         exactly this many runs, however many teams that gives (to compare prizes, same seeds)
 *   --no-prize         a beaten boss pays no gold and no card
 *   --no-card          it pays its gold, but no card
 *   --prize relic      the bot always takes this card: item, unit or relic
 *   --trial 6          the boss fights go by this trial's rules (spec 0162); the runs stay at Trial 0
 *   --bank teams.json  fight the warbands saved there (made on the first use): quick checks while tuning
 */
import { fork } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import {
  applyAction,
  atTrial,
  createRng,
  generateEnemies,
  hashSeed,
  newRun,
  rollBossSkills,
  simulate,
  type BattleInput,
  type GameCtx,
  type MapNode,
  type RunState,
} from '../core';
import { createGameCtx } from '../content';
import { config } from '../content/config';
import { botStep, type BotLog } from './bot';

const args = process.argv.slice(2);
const text = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const num = (name: string, fallback: number): number => {
  const v = Number(text(name) ?? NaN);
  return Number.isFinite(v) ? v : fallback;
};
const wantTeams = num('teams', 400);
const fightsEach = num('fights', 10);
const seed0 = num('seed', 1);
const exactRuns = num('runs', 0);
const prize = text('prize');
const noPrize = args.includes('--no-prize');
const noCard = noPrize || args.includes('--no-card');
const trial = num('trial', 0);
const bankPath = text('bank');
/** Runs played at most while looking for teams: a boss nobody reaches must not run for ever. */
const MAX_RUNS = 12000;
const BATCH = 8;

/** A warband as it stood before a boss. */
interface Team {
  readonly act: number;
  readonly runSeed: number;
  readonly node: MapNode;
  readonly input: BattleInput;
}
interface Fight {
  readonly act: number;
  readonly boss: string;
  readonly skills: readonly string[];
  readonly won: boolean;
  readonly sec: number;
}
interface Played {
  readonly teams: Team[];
  /** Acts cleared by the run. */
  readonly cleared: number;
}
type Job =
  | { readonly id: number; readonly kind: 'runs'; readonly seeds: readonly number[] }
  | { readonly id: number; readonly kind: 'fights'; readonly teams: readonly Team[] };
type Done = { readonly id: number; readonly played?: Played[]; readonly fights?: Fight[] };

/** One bot run, keeping the warband it brought to each boss. */
function playOne(ctx: GameCtx, seed: number): Played {
  const log: BotLog = { picks: [] };
  const teams: Team[] = [];
  let s: RunState = newRun(ctx, seed);
  for (let i = 0; i < 5000 && s.phase.kind !== 'ended'; i++) {
    const ph = s.phase;
    if (ph.kind === 'battle') {
      const node = s.map.nodes[ph.node];
      if (node?.type === 'boss' && !ph.minigame)
        teams.push({ act: s.act, runSeed: seed, node, input: ph.input });
    }
    if (ph.kind === 'bossPrize' && prize) {
      const items = ctx.content.db.items;
      const at = ph.cards.findIndex((c) =>
        c.kind === 'unit' ? prize === 'unit' : prize === (items[c.id]?.relic ? 'relic' : 'item'),
      );
      const r = applyAction(ctx, s, { type: 'bossPrize', index: Math.max(0, at) });
      if (!r.ok) throw new Error(r.error);
      s = r.state;
    } else s = botStep(ctx, s, log);
  }
  if (s.phase.kind !== 'ended') throw new Error(`run ${seed} did not finish`);
  return { teams, cleared: s.phase.outcome === 'victory' ? s.act + 1 : s.act };
}

/** `team` against every boss of its act, on seeds and skill rolls of the tool's own. */
function fightAll(ctx: GameCtx, team: Team): Fight[] {
  const act = ctx.content.db.acts[team.act];
  if (!act) return [];
  return act.bosses.flatMap((boss) =>
    Array.from({ length: fightsEach }, (_, k): Fight => {
      const seed = hashSeed(team.runSeed, 'bosses', team.act, boss.unit, k);
      const rng = createRng(seed);
      const skills = rollBossSkills(ctx, boss, (ids) => rng.shuffle(ids));
      const enemy = generateEnemies(ctx, act, team.node, rng, team.input.terrain, { boss: { boss, skills } });
      const r = simulate({ ...team.input, seed, enemy }, ctx);
      return {
        act: team.act,
        boss: boss.unit,
        skills,
        won: r.winner === 'player',
        sec: r.ticks / ctx.config.battle.ticksPerSecond,
      };
    }),
  );
}

const pct = (n: number, d: number): string => (d ? `${((100 * n) / d).toFixed(1)}%` : '-');

if (process.send) {
  // A worker: jobs in, results out.
  const none = config.economy.bossGold.map(() => 0);
  const base = createGameCtx();
  const ctx: GameCtx = noCard
    ? {
        ...base,
        config: {
          ...base.config,
          economy: { ...base.config.economy, ...(noPrize ? { bossGold: none } : {}), bossItemTier: none },
        },
      }
    : base;
  process.on('message', (job: Job) => {
    const done: Done =
      job.kind === 'runs'
        ? { id: job.id, played: job.seeds.map((n) => playOne(ctx, n)) }
        : { id: job.id, fights: job.teams.flatMap((t) => fightAll(atTrial(ctx, trial), t)) };
    process.send?.(done);
  });
} else {
  const ctx = createGameCtx();
  const acts = ctx.content.db.acts;
  // Half the machine by default: the game and the editor stay usable.
  const workers = Array.from(
    { length: num('workers', Math.max(1, Math.floor(availableParallelism() / 2))) },
    () => fork(fileURLToPath(import.meta.url), args, { execArgv: ['--import', 'tsx'] }),
  );
  /** Hands jobs to idle workers until `next` has none left; results come back by job id. */
  const pool = (next: () => Job | null, take: (d: Done) => void): Promise<void> =>
    new Promise((resolve, reject) => {
      let busy = 0;
      const give = (w: (typeof workers)[number]): void => {
        const job = next();
        if (job) {
          busy++;
          w.send(job);
        } else if (busy === 0) resolve();
      };
      for (const w of workers) {
        w.removeAllListeners();
        w.on('error', reject);
        w.on('exit', (code) => reject(new Error(`a worker stopped (${code})`)));
        w.on('message', (d: Done) => {
          busy--;
          take(d);
          give(w);
        });
      }
      for (const w of workers) give(w);
    });
  const t0 = performance.now();

  let teams: Team[] = [];
  if (bankPath && existsSync(bankPath)) {
    teams = JSON.parse(readFileSync(bankPath, 'utf8')) as Team[];
    console.log(`${teams.length} warbands from ${bankPath}`);
  } else {
    const played = new Map<number, Played[]>();
    // Runs count in seed order, whichever worker is faster: the same options give the same report.
    const inOrder = (): Played[] => {
      const out: Played[] = [];
      for (let i = 0; played.has(i); i++) out.push(...(played.get(i) ?? []));
      return out;
    };
    const met = (list: readonly Played[], a: number): number =>
      list.reduce((n, p) => n + p.teams.filter((t) => t.act === a).length, 0);
    const enough = (list: readonly Played[]): boolean => acts.every((_, a) => met(list, a) >= wantTeams);
    const most = exactRuns > 0 ? exactRuns : MAX_RUNS;
    let sent = 0;
    let stop = false;
    await pool(
      () => {
        if (stop || sent * BATCH >= most) return null;
        const id = sent++;
        const n = Math.min(BATCH, most - id * BATCH);
        return { id, kind: 'runs', seeds: Array.from({ length: n }, (_, k) => seed0 + id * BATCH + k) };
      },
      (d) => {
        played.set(d.id, d.played ?? []);
        if (exactRuns === 0 && !stop && d.id % 8 === 0) stop = enough(inOrder());
      },
    );
    let runs = inOrder();
    if (exactRuns === 0) {
      let lo = 0;
      let hi = runs.length;
      // The shortest run list that meets the target, so extra batches in flight don't count.
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (enough(runs.slice(0, mid))) hi = mid;
        else lo = mid + 1;
      }
      runs = runs.slice(0, lo);
    }
    teams = runs.flatMap((p) => p.teams);
    console.log(
      `\n${runs.length} bot runs from seed ${seed0}${noPrize ? ', no prize' : noCard ? ', no card' : ''}${prize ? `, always the ${prize}` : ''}`,
    );
    acts.forEach((act, a) => {
      const reached = met(runs, a);
      const began = runs.filter((p) => p.cleared >= a).length;
      const cleared = runs.filter((p) => p.cleared > a).length;
      console.log(
        `  ${act.name}: begun by ${began}, boss met by ${reached}, cleared by ${cleared} (${pct(cleared, began)} of those that began it)`,
      );
    });
    if (bankPath) writeFileSync(bankPath, JSON.stringify(teams));
  }

  // Every act's first `teams` warbands only: act 1 has far more than it needs.
  const list = acts.flatMap((_, a) => teams.filter((t) => t.act === a).slice(0, wantTeams));
  const fights: Fight[] = [];
  let at = 0;
  if (exactRuns === 0)
    await pool(
      () => {
        if (at >= list.length) return null;
        const id = at;
        at += BATCH;
        return { id, kind: 'fights', teams: list.slice(id, id + BATCH) };
      },
      (d) => void fights.push(...(d.fights ?? [])),
    );
  for (const w of workers) {
    w.removeAllListeners();
    w.kill();
  }

  const won = (l: readonly Fight[]): number => l.filter((f) => f.won).length;
  if (fights.length)
    acts.forEach((act, a) => {
      const here = fights.filter((f) => f.act === a);
      const rates = act.bosses.map((b) => {
        const l = here.filter((f) => f.boss === b.unit);
        return won(l) / Math.max(1, l.length);
      });
      const mean = rates.reduce((x, y) => x + y, 0) / Math.max(1, rates.length);
      console.log(
        `\n${act.name}: the warband wins ${(100 * mean).toFixed(1)}% on average (${list.filter((t) => t.act === a).length} warbands)`,
      );
      for (const b of act.bosses) {
        const l = here.filter((f) => f.boss === b.unit);
        const def = ctx.content.db.units[b.unit];
        const secs = l.map((f) => f.sec).sort((x, y) => x - y);
        console.log(
          `  ${(def?.name ?? b.unit).padEnd(24)}${pct(won(l), l.length).padStart(7)}   ${(secs[secs.length >> 1] ?? 0).toFixed(0)}s a fight`,
        );
        for (const k of def?.bossSkills ?? []) {
          const w = l.filter((f) => f.skills.includes(k.id));
          const diff = 100 * (won(w) / Math.max(1, w.length) - won(l) / Math.max(1, l.length));
          console.log(
            `    ${k.name.padEnd(22)}${pct(won(w), w.length).padStart(7)}  ${`${diff >= 0 ? '+' : ''}${diff.toFixed(1)}`.padStart(6)}${Math.abs(diff) > 10 ? '  outside ±10' : ''}`,
          );
        }
      }
    });
  console.log(`\n${((performance.now() - t0) / 1000).toFixed(0)}s`);
}
