/**
 * Whole roster balance report: npm run roster [-- --only units|factions|reach|runs] [--stars 2] [--matches 24000] [--runs 4000] [--json out.json]
 *
 * Runs on every core. Teams are half random and half built around faction and class tiers, as a player builds them;
 * both sides cost about the same, each match is fought from both sides, no items.
 *
 * - units: a logistic fit of the results on who was fielded AND which trait tiers were on, so a unit is not
 *   blamed or praised for its faction's bonus. A unit's score is its power minus the mean of its star and
 *   rarity; beyond ±0.25 it is flagged. The same fit rates every trait tier, per slot it takes.
 * - factions: teams at each faction's deepest tier up to six, against every other faction's, at equal cost.
 * - reach: the best team found around each unit, tried again on fresh fights against built teams of the same cost.
 *   Under 50% a unit has no team worth building; its best team should win clearly more.
 * - runs: whole bot runs. For each faction, how far runs with it in the pool get; for each unit, how far runs
 *   that fielded it at the end got, against the runs that ended with its star and rarity.
 */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createGameCtx } from '../content';
import { simulate } from '../core/battle/simulate';
import type { BattleUnitSetup, Team } from '../core/battle/types';
import type { TraitThreshold, UnitDef } from '../core/defs';
import { newRun } from '../core';
import { createRng, type Rng } from '../core/rng';
import { autoPlace } from '../core/run/enemies';
import { teamTraits, traitsOf } from '../core/units';
import { playRun } from './bot';

/** Distance from the peers' mean that counts as strong or weak. */
const FLAG = 0.25;
const RARITIES = ['common', 'rare', 'unique', 'legendary'];

type Job =
  | { kind: 'units'; stars: number; seed: number; n: number }
  | { kind: 'factions'; stars: number; seed: number; n: number; f: string }
  | { kind: 'reach'; stars: number; seed: number; unit: string }
  | { kind: 'runs'; stars: 0; seed: number; n: number };
interface Run {
  floor: number;
  won: boolean;
  pool: string[];
  units: string[];
}
interface Match {
  a: string[];
  b: string[];
  /** Fights A won, of 2. */
  won: number;
}
interface Reach {
  unit: string;
  best: number;
  mean: number;
  team: string[];
}
type Done = {
  matches?: Match[];
  versus?: { f: string; g: string; won: number; n: number }[];
  reach?: Reach;
  runs?: Run[];
};

const ctx = createGameCtx();
const db = ctx.content.db;
const factions = Object.values(db.traits).filter((t) => t.kind === 'faction');
const poolAt = (stars: number): UnitDef[] =>
  Object.values(db.units).filter((u) => u.pool === 'player' && u.unlocked !== false && u.stars === stars);
const costOf = (team: readonly string[]): number => team.reduce((n, id) => n + (db.units[id]?.cost ?? 0), 0);

function shuffled<T>(rng: Rng, xs: readonly T[]): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
const pick = <T>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng.next() * xs.length)]!;

/** Adds members of `trait` until one of its tiers that still fits in `size` is on. */
function buildTrait(rng: Rng, pool: readonly UnitDef[], team: string[], trait: string, size: number): void {
  const inTeam = team.filter((id) => traitsOf(db.units[id]!).includes(trait)).length;
  const members = shuffled(
    rng,
    pool.filter((u) => traitsOf(u).includes(trait) && !team.includes(u.id)),
  );
  const counts = (db.traits[trait]?.thresholds ?? [])
    .map((t) => t.count - inTeam)
    .filter((n) => n > 0 && n <= size - team.length && n <= members.length);
  if (counts.length) team.push(...members.slice(0, pick(rng, counts)).map((u) => u.id));
}

/** A team as a player builds one: a faction tier, often a second trait tier, the rest whoever is there. */
function builtTeam(rng: Rng, pool: readonly UnitDef[], size: number, core: string[] = []): string[] {
  const team = [...core];
  const first = core[0] ? pick(rng, traitsOf(db.units[core[0]]!)) : pick(rng, factions).id;
  buildTrait(rng, pool, team, first, size);
  if (rng.next() < 0.7 && team.length < size)
    buildTrait(rng, pool, team, pick(rng, Object.values(db.traits)).id, size);
  return fill(rng, pool, team, size);
}
function fill(rng: Rng, pool: readonly UnitDef[], team: string[], size: number): string[] {
  while (team.length < size) {
    const u = pick(rng, pool);
    if (!team.includes(u.id)) team.push(u.id);
  }
  return team;
}

function setup(ids: readonly string[], team: Team): BattleUnitSetup[] {
  const cells = autoPlace(ctx, ids, team);
  return ids.map((def, i) => ({ def, items: [], cell: cells[i] ?? { x: 0, y: 0 } }));
}
const beats = (a: readonly string[], b: readonly string[], seed: number, aIsPlayer: boolean): number =>
  (simulate(
    aIsPlayer
      ? { seed, player: setup(a, 'player'), enemy: setup(b, 'enemy') }
      : { seed, player: setup(b, 'player'), enemy: setup(a, 'enemy') },
    ctx,
  ).winner ===
    'player') ===
  aIsPlayer
    ? 1
    : 0;

/** The one of `n` tries whose cost is nearest `cost`. */
function nearest(n: number, cost: number, make: () => string[]): string[] {
  let best = make();
  for (let i = 1; i < n && costOf(best) !== cost; i++) {
    const t = make();
    if (Math.abs(costOf(t) - cost) < Math.abs(costOf(best) - cost)) best = t;
  }
  return best;
}

function work(job: Job): Done {
  if (job.kind === 'runs')
    return {
      runs: Array.from({ length: job.n }, (_, i) => {
        const { final } = playRun(ctx, newRun(ctx, job.seed + i, 0, 0));
        return {
          floor: final.map.nodes[final.path.at(-1) ?? '']?.floor ?? 0,
          won: final.phase.kind === 'ended' && final.phase.outcome === 'victory',
          pool: [...final.pool.factions],
          units: [...new Set(final.units.filter((u) => u.slot.kind === 'board').map((u) => u.def))],
        };
      }),
    };
  const rng = createRng(job.seed);
  const pool = poolAt(job.stars);
  if (job.kind === 'units') {
    const matches: Match[] = [];
    for (let m = 0; m < job.n; m++) {
      const size = 4 + Math.floor(rng.next() * 4);
      const make = (): string[] =>
        rng.next() < 0.5 ? builtTeam(rng, pool, size) : fill(rng, pool, [], size);
      const a = make();
      const b = nearest(6, costOf(a), make);
      const seed = Math.floor(rng.next() * 1e9);
      matches.push({ a, b, won: beats(a, b, seed, true) + beats(a, b, seed + 1, false) });
    }
    return { matches };
  }
  if (job.kind === 'factions') {
    const teamFor = (f: string): string[] => {
      const members = shuffled(
        rng,
        pool.filter((u) => u.faction === f),
      );
      const counts = (db.traits[f]?.thresholds ?? [])
        .map((t) => t.count)
        .filter((c) => c <= 6 && c <= members.length);
      const team = members.slice(0, Math.max(...counts)).map((u) => u.id);
      // What is left goes to a second trait, as far as one fits.
      for (const t of shuffled(rng, Object.values(db.traits)))
        if (t.id !== f && team.length < 6) buildTrait(rng, pool, team, t.id, 6);
      return fill(rng, pool, team, 6);
    };
    const versus = factions
      .filter((g) => g.id > job.f)
      .map((g) => {
        let won = 0;
        for (let m = 0; m < job.n; m++) {
          const a = teamFor(job.f);
          const b = nearest(12, costOf(a), () => teamFor(g.id));
          const seed = Math.floor(rng.next() * 1e9);
          won += beats(a, b, seed, true) + beats(a, b, seed + 1, false);
        }
        return { f: job.f, g: g.id, won, n: job.n * 2 };
      });
    return { versus };
  }
  const SIZE = 6;
  const rate = (team: string[], n: number): number => {
    let won = 0;
    for (let i = 0; i < n; i++) {
      const foe = nearest(8, costOf(team), () => builtTeam(rng, pool, SIZE));
      won += beats(team, foe, Math.floor(rng.next() * 1e9), i % 2 === 0);
    }
    return won / n;
  };
  const tried = Array.from({ length: 24 }, () => builtTeam(rng, pool, SIZE, [job.unit])).map((team) => ({
    team,
    rate: rate(team, 16),
  }));
  const mean = tried.reduce((s, t) => s + t.rate, 0) / tried.length;
  const again = tried
    .sort((p, q) => q.rate - p.rate)
    .slice(0, 4)
    .map((t) => ({ team: t.team, rate: rate(t.team, 100) }))
    .sort((p, q) => q.rate - p.rate);
  return { reach: { unit: job.unit, best: again[0]!.rate, mean, team: again[0]!.team } };
}

/** Every job's result, over one process per core. */
async function runAll(jobs: Job[]): Promise<Done[]> {
  const out: Done[] = new Array<Done>(jobs.length);
  let next = 0;
  const workers = Math.min(jobs.length, Math.max(1, Number(process.env.JOBS) || availableParallelism() - 2));
  await Promise.all(
    Array.from(
      { length: workers },
      () =>
        new Promise<void>((resolve, reject) => {
          const w = fork(fileURLToPath(import.meta.url), ['--worker']);
          const give = (): void => {
            const i = next++;
            if (i >= jobs.length) {
              w.disconnect();
              resolve();
              return;
            }
            w.once('message', (d) => {
              out[i] = d as Done;
              give();
            });
            w.send(jobs[i]!);
          };
          w.on('exit', (code) => (code ? reject(new Error(`worker exited with ${code}`)) : undefined));
          give();
        }),
    ),
  );
  return out;
}

/** Ridge logistic fit by Newton steps: each feature's weight and its standard error. */
function fit(rows: { x: Map<number, number>; won: number; n: number }[], size: number): [number[], number[]] {
  const RIDGE = 2;
  const w = new Array<number>(size).fill(0);
  let inverse: number[][] = [];
  for (let step = 0; step < 6; step++) {
    const h = Array.from({ length: size }, (_, i) => {
      const r = new Array<number>(size).fill(0);
      r[i] = RIDGE;
      return r;
    });
    const g = w.map((v) => -RIDGE * v);
    for (const { x, won, n } of rows) {
      let z = 0;
      for (const [j, v] of x) z += v * w[j]!;
      const p = 1 / (1 + Math.exp(-z));
      for (const [j, v] of x) {
        g[j]! += v * (won - n * p);
        for (const [k, u] of x) h[j]![k]! += n * p * (1 - p) * v * u;
      }
    }
    inverse = invert(h);
    for (let j = 0; j < size; j++) w[j]! += inverse[j]!.reduce((s, v, k) => s + v * g[k]!, 0);
  }
  return [w, inverse.map((r, i) => Math.sqrt(r[i]!))];
}
/** Gauss-Jordan; the matrix is positive definite, so no pivoting. */
function invert(m: number[][]): number[][] {
  const n = m.length;
  const a = m.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    const d = a[c]![c]!;
    for (let k = 0; k < 2 * n; k++) a[c]![k]! /= d;
    for (let r = 0; r < n; r++) {
      const f = a[r]![c]!;
      if (r === c || f === 0) continue;
      for (let k = 0; k < 2 * n; k++) a[r]![k]! -= f * a[c]![k]!;
    }
  }
  return a.map((r) => r.slice(n));
}

/** The trait tiers a team has on, as `trait:count`. */
const tiersOf = (team: readonly string[]): [string, TraitThreshold][] =>
  teamTraits(ctx.content, team).flatMap((t) => {
    const th = t.level >= 0 ? db.traits[t.trait]?.thresholds[t.level] : undefined;
    return th ? [[`${t.trait}:${th.count}`, th] as [string, TraitThreshold]] : [];
  });

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const arg = (name: string): string | undefined => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const only = arg('only');
  const levels = arg('stars') ? [Number(arg('stars'))] : [1, 2, 3];
  const matches = Number(arg('matches') ?? 24000);
  const seed0 = Number(arg('seed') ?? 1) * 1_000_000;
  const CHUNK = 200;
  const jobs: Job[] = [];
  for (const stars of levels) {
    if (!only || only === 'units')
      for (let i = 0; i * CHUNK < matches; i++)
        jobs.push({ kind: 'units', stars, seed: seed0 + stars * 100_000 + i, n: CHUNK });
    if (!only || only === 'factions')
      factions.forEach((f, i) =>
        jobs.push({ kind: 'factions', stars, seed: seed0 + stars * 100_000 + 50_000 + i, n: 60, f: f.id }),
      );
    if (!only || only === 'reach')
      poolAt(stars).forEach((u, i) =>
        jobs.push({ kind: 'reach', stars, seed: seed0 + stars * 100_000 + 60_000 + i, unit: u.id }),
      );
  }
  const runs = Number(arg('runs') ?? 4000);
  if (!only || only === 'runs')
    for (let i = 0; i * 25 < runs; i++)
      jobs.push({ kind: 'runs', stars: 0, seed: seed0 + i * 25 + 1, n: 25 });
  const t0 = performance.now();
  const done = await runAll(jobs);
  const json: Record<string, unknown> = {};
  const pad = (s: string, n: number): string => s.padEnd(n);
  const sgn = (x: number): string => `${x >= 0 ? '+' : ''}${x.toFixed(2)}`;
  const pct = (x: number): string => `${(x * 100).toFixed(0)}%`;

  for (const stars of levels) {
    const mine = done.filter((_, i) => jobs[i]!.kind !== 'runs' && jobs[i]!.stars === stars);
    const pool = poolAt(stars);
    const played = mine.flatMap((d) => d.matches ?? []);
    if (played.length) {
      const index = new Map<string, number>();
      const at = (k: string): number => index.get(k) ?? (index.set(k, index.size), index.size - 1);
      for (const u of pool) at(u.id);
      const slots = new Map<string, number>();
      const rows = played.map(({ a, b, won }) => {
        const x = new Map<number, number>();
        for (const [team, sign] of [
          [a, 1],
          [b, -1],
        ] as const) {
          for (const id of team) x.set(at(id), (x.get(at(id)) ?? 0) + sign);
          for (const [k, th] of tiersOf(team)) {
            slots.set(k, th.count);
            x.set(at(k), (x.get(at(k)) ?? 0) + sign);
          }
        }
        return { x, won, n: 2 };
      });
      const [w, se] = fit(rows, index.size);
      console.log(`\n${stars}★ units, ${played.length} matches: power over the peers' mean`);
      const units: Record<string, number> = {};
      let flagged = 0;
      RARITIES.forEach((name, r) => {
        const peers = pool.filter((u) => u.rarity === r + 1);
        if (!peers.length) return;
        const mean = peers.reduce((s, u) => s + w[at(u.id)]!, 0) / peers.length;
        const rel = peers.map((u) => ({ id: u.id, v: w[at(u.id)]! - mean })).sort((p, q) => q.v - p.v);
        for (const { id, v } of rel) units[id] = v;
        const off = rel.filter((u) => Math.abs(u.v) > FLAG);
        flagged += off.length;
        const sd = Math.sqrt(rel.reduce((s, u) => s + u.v * u.v, 0) / rel.length);
        console.log(
          `  ${pad(name, 10)} mean ${sgn(mean)}, spread ${sd.toFixed(2)}, ${sgn(rel.at(-1)!.v)} to ${sgn(rel[0]!.v)}${off.length ? `; off: ${off.map((u) => `${u.id} ${sgn(u.v)}`).join(', ')}` : ''}`,
        );
      });
      console.log(`  ${flagged} unit(s) beyond ±${FLAG} (standard error ${se[0]!.toFixed(2)})`);
      const tiers = [...slots]
        .map(([k, n]) => ({ k, v: w[at(k)]!, per: w[at(k)]! / n, se: se[at(k)]! }))
        .sort((p, q) => q.per - p.per);
      console.log(`${stars}★ trait tiers: power (per slot) ± standard error`);
      for (const t of tiers)
        console.log(`  ${pad(t.k, 14)}${sgn(t.v)}  (${sgn(t.per)})  ±${t.se.toFixed(2)}`);
      json[`units${stars}`] = units;
      json[`tiers${stars}`] = Object.fromEntries(tiers.map((t) => [t.k, [t.v, t.per, t.se]]));
      json[`raw${stars}`] = Object.fromEntries(pool.map((u) => [u.id, w[at(u.id)]!]));
    }
    const versus = mine.flatMap((d) => d.versus ?? []);
    if (versus.length) {
      const table = factions
        .map((f) => {
          const all = versus.flatMap((v) =>
            v.f === f.id
              ? [{ foe: v.g, won: v.won / v.n }]
              : v.g === f.id
                ? [{ foe: v.f, won: 1 - v.won / v.n }]
                : [],
          );
          all.sort((p, q) => q.won - p.won);
          return { f: f.id, won: all.reduce((s, v) => s + v.won, 0) / all.length, all };
        })
        .sort((p, q) => q.won - p.won);
      console.log(`\n${stars}★ factions at their deepest tier up to six, share won, best and worst match-up`);
      for (const t of table) {
        const hi = t.all[0]!;
        const lo = t.all.at(-1)!;
        console.log(
          `  ${pad(t.f, 12)}${pad(pct(t.won), 6)}${pad(`${hi.foe} ${pct(hi.won)}`, 18)}${lo.foe} ${pct(lo.won)}`,
        );
      }
      const lopsided = versus
        .map((v) => (v.won * 2 > v.n ? { ...v, r: v.won / v.n } : { f: v.g, g: v.f, r: 1 - v.won / v.n }))
        .filter((v) => v.r > 0.85)
        .sort((p, q) => q.r - p.r);
      console.log(
        `  ${lopsided.length} of ${versus.length} match-ups won over 85%: ${lopsided.map((v) => `${v.f} > ${v.g} ${pct(v.r)}`).join(', ')}`,
      );
      json[`factions${stars}`] = Object.fromEntries(table.map((t) => [t.f, t.won]));
    }
    const reach = mine.flatMap((d) => (d.reach ? [d.reach] : [])).sort((p, q) => p.best - q.best);
    if (reach.length) {
      const line = (r: Reach): string =>
        `  ${pad(r.unit, 24)}${pad(pct(r.best), 6)}${pad(pct(r.mean), 6)}${r.team.filter((id) => id !== r.unit).join(', ')}`;
      console.log(`\n${stars}★ best team found around each unit: share won, average team, teammates`);
      reach.slice(0, 12).forEach((r) => console.log(line(r)));
      console.log('  ...');
      reach.slice(-8).forEach((r) => console.log(line(r)));
      console.log(`  ${reach.filter((r) => r.best < 0.5).length} unit(s) whose best team wins under half`);
      json[`reach${stars}`] = Object.fromEntries(reach.map((r) => [r.unit, [r.best, r.mean, r.team]]));
    }
  }
  const ran = done.flatMap((d) => d.runs ?? []);
  if (ran.length) {
    const mean = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
    const all = mean(ran.map((r) => r.floor));
    const sd = Math.sqrt(mean(ran.map((r) => (r.floor - all) ** 2)));
    const winRate = mean(ran.map((r) => (r.won ? 1 : 0)));
    console.log(
      `\n${ran.length} bot runs: ${(winRate * 100).toFixed(1)}% won, floor ${all.toFixed(1)} on average`,
    );
    const rows = factions
      .map((f) => {
        const mine = ran.filter((r) => r.pool.includes(f.id));
        return {
          f: f.id,
          floor: mean(mine.map((r) => r.floor)) - all,
          won: mean(mine.map((r) => (r.won ? 1 : 0))),
          se: sd / Math.sqrt(mine.length),
        };
      })
      .sort((p, q) => q.floor - p.floor);
    console.log('Runs with each faction in the pool: floors over the average ± standard error, share won');
    for (const r of rows)
      console.log(
        `  ${pad(r.f, 12)}${pad(sgn(r.floor), 7)}±${r.se.toFixed(2)}  ${(r.won * 100).toFixed(1)}%`,
      );
    json.runs = { won: winRate, floor: all, factions: Object.fromEntries(rows.map((r) => [r.f, r])) };
    const held: Record<string, [number, number, number]> = {};
    for (const stars of [1, 2, 3])
      RARITIES.forEach((name, r) => {
        const us = poolAt(stars).filter((u) => u.rarity === r + 1);
        const stat = us.map((u) => {
          const mine = ran.filter((x) => x.units.includes(u.id));
          return { id: u.id, n: mine.length, floor: mean(mine.map((x) => x.floor)) };
        });
        const total = stat.reduce((s, u) => s + u.n, 0);
        const avg = stat.reduce((s, u) => s + u.floor * u.n, 0) / Math.max(1, total);
        for (const u of stat)
          held[u.id] = [u.n, u.floor - avg, (u.floor - avg) / (sd / Math.sqrt(Math.max(1, u.n)))];
        const off = stat.filter((u) => u.n >= 20 && Math.abs(held[u.id]![2]) > 3);
        console.log(
          `  ${stars}★ ${pad(name, 10)}${(total / ran.length).toFixed(2)} a run, floor ${avg.toFixed(1)}${off.length ? `; off: ${off.map((u) => `${u.id} ${sgn(held[u.id]![1])} (${u.n})`).join(', ')}` : ''}`,
        );
      });
    json.held = held;
  }
  console.log(`\n${((performance.now() - t0) / 1000).toFixed(0)}s`);
  const file = arg('json');
  if (file) writeFileSync(file, JSON.stringify(json, null, 1));
}

if (process.argv.includes('--worker'))
  process.on('message', (job: Job) => {
    process.send?.(work(job));
  });
else await main();
