/**
 * Item power report: npm run items [-- --stars 2] [--matches 16000] [--seed 1] [--seeds 1]
 *
 * Random teams of one star level, every unit with one random item or (a quarter of them) none, fight each match twice with
 * the sides swapped, traits on. A logistic fit of the result on the units and on each item by its
 * holder's role (tank, melee, ranged) gives every item a power per role, against holding nothing. Its
 * fit is its best role, since the player picks who holds it. Averaged over 1★ to 3★, an item's fit
 * should stay within ±0.15 of its tier's mean, and each tier's weakest, mean and strongest item should
 * all beat the tier below's. A role reads to about ±0.06; one star level alone is coarser.
 * Relics (spec 0153) are listed apart, against tier 3's mean. `--seeds 4` averages seeds 1 to 4 (from
 * `--seed`). Each star level of each seed runs in its own process, as many at once as half the cores.
 */
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createGameCtx } from '../content';
import { simulate } from '../core/battle/simulate';
import { HALF } from '../core/board';
import type { UnitDef } from '../core/defs';
import { createRng } from '../core/rng';
import { toBattleInput, type TestUnit } from '../ui/testing';

const args = process.argv.slice(2);
const num = (flag: string, d: number): number => {
  const i = args.indexOf(flag);
  return i >= 0 ? Number(args[i + 1]) || d : d;
};
const MATCHES = num('--matches', 16000);
const SEED = num('--seed', 1);
const SEEDS = num('--seeds', 1);
/** Set on the child processes: print one star level's powers as JSON and stop. */
const RAW = args.includes('--raw');
const SIZE = 5;
/** Distance of an item's fit from its tier's mean that counts as strong or weak. */
const FLAG = 0.15;
/** Share of units that hold nothing: what an item's power is measured against. */
const BARE = 0.25;
const ROLES = ['tank', 'melee', 'ranged'] as const;

const ctx = createGameCtx();
const items = Object.values(ctx.content.db.items).filter((it) => it.unlocked);
const levels = args.includes('--stars') ? [num('--stars', 1)] : [1, 2, 3];

const roleOf = (u: UnitDef): number => (u.stats.range > 1 ? 2 : u.styles[0] === 'tank' ? 0 : 1);
const COLS = [3, 4, 2, 5, 1, 6, 0, 7];
const mirror = (u: TestUnit): TestUnit => ({ ...u, x: 7 - u.x, y: HALF * 2 - 1 - u.y });

/** Power of every item (rows) by holder role (columns) at one star level. */
function measure(stars: number): number[][] {
  const rng = createRng(SEED * 1000 + stars);
  const pool = Object.values(ctx.content.db.units).filter(
    (u) => u.pool === 'player' && u.unlocked && u.stars === stars,
  );
  const size = pool.length + items.length * ROLES.length;

  /** One side on the player's half, with its features: each unit, and each item with its holder's role. */
  const team = (): { units: TestUnit[]; feats: number[] } => {
    const taken = new Set<string>();
    const feats: number[] = [];
    const cell = (ranged: boolean): { x: number; y: number } => {
      const rows = Array.from({ length: HALF }, (_, i) => (ranged ? HALF * 2 - 1 - i : HALF + i));
      for (const y of rows)
        for (const x of COLS)
          if (!taken.has(`${x},${y}`)) {
            taken.add(`${x},${y}`);
            return { x, y };
          }
      return { x: 0, y: 0 };
    };
    const defs = Array.from({ length: SIZE }, () => rng.pick(pool)).sort(
      (a, b) => a.stats.range - b.stats.range,
    );
    const units = defs.map((d) => {
      feats.push(pool.indexOf(d));
      const k = rng.int(0, items.length - 1);
      const it = rng.chance(BARE) ? undefined : items[k];
      if (it) feats.push(pool.length + k * ROLES.length + roleOf(d));
      return { def: d.id, items: it ? [it.id] : [], ...cell(d.stats.range > 1) };
    });
    return { units, feats };
  };

  const rows: { a: number[]; b: number[]; y: number }[] = [];
  for (let m = 0; m < MATCHES; m++) {
    const a = team();
    const b = team();
    const first = simulate(toBattleInput({ units: [...a.units, ...b.units.map(mirror)] }, m * 2), ctx);
    const second = simulate(toBattleInput({ units: [...a.units.map(mirror), ...b.units] }, m * 2 + 1), ctx);
    const won = (first.winner === 'player' ? 1 : 0) + (second.winner === 'enemy' ? 1 : 0);
    rows.push({ a: a.feats, b: b.feats, y: won / 2 });
  }

  // Logistic regression by gradient descent, each feature stepped by how often it is fielded.
  const seen = new Array<number>(size).fill(1);
  for (const r of rows) for (const j of [...r.a, ...r.b]) seen[j] = (seen[j] ?? 0) + 1;
  // Momentum, so the slow directions (a whole role up, its items down) settle too.
  const w = new Array<number>(size).fill(0);
  let last = [...w];
  for (let it = 0; it < 300; it++) {
    const at = w.map((x, j) => x + (it / (it + 3)) * (x - (last[j] ?? 0)));
    const g = new Array<number>(size).fill(0);
    for (const r of rows) {
      let z = 0;
      for (const j of r.a) z += at[j] ?? 0;
      for (const j of r.b) z -= at[j] ?? 0;
      const e = 1 / (1 + Math.exp(-z)) - r.y;
      for (const j of r.a) g[j] = (g[j] ?? 0) + e;
      for (const j of r.b) g[j] = (g[j] ?? 0) - e;
    }
    last = [...w];
    for (let j = 0; j < size; j++) w[j] = (at[j] ?? 0) - (0.4 * (g[j] ?? 0)) / (seen[j] ?? 1);
  }
  return items.map((_, k) => ROLES.map((_r, q) => w[pool.length + k * ROLES.length + q] ?? 0));
}

if (RAW) {
  console.log(JSON.stringify(measure(num('--stars', 1))));
  process.exit(0);
}

/** One star level of one seed, in a process of its own. */
const child = (seed: number, stars: number): Promise<number[][]> =>
  new Promise((resolve, reject) => {
    const own = ['--raw', '--stars', String(stars), '--seed', String(seed), '--matches', String(MATCHES)];
    execFile(
      process.execPath,
      [...process.execArgv, fileURLToPath(import.meta.url), ...own],
      { maxBuffer: 1 << 26 },
      (err, out) => {
        if (err) reject(new Error(`seed ${seed}, ${stars}★: ${err.message}`));
        else resolve(JSON.parse(out) as number[][]);
      },
    );
  });

const jobs = levels.flatMap((stars) => Array.from({ length: SEEDS }, (_, i) => ({ stars, seed: SEED + i })));
const got: { stars: number; w: number[][] }[] = [];
let nextJob = 0;
await Promise.all(
  Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 2)) }, async () => {
    for (let job = jobs[nextJob++]; job; job = jobs[nextJob++])
      got.push({ stars: job.stars, w: await child(job.seed, job.stars) });
  }),
);
const byStar = levels.map((stars) => {
  const runs = got.filter((g) => g.stars === stars).map((g) => g.w);
  return items.map((_, k) =>
    ROLES.map((_r, q) => runs.reduce((n, w) => n + (w[k]?.[q] ?? 0), 0) / runs.length),
  );
});
const mean = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
const f = (x: number): string => x.toFixed(2).padStart(7);

const rows = items.map((it, k) => {
  const roles = ROLES.map((_, q) => mean(byStar.map((m) => m[k]?.[q] ?? 0)));
  const fit = Math.max(...roles);
  return { it, roles, fit, stars: byStar.map((m) => m[k]?.[roles.indexOf(fit)] ?? 0) };
});

console.log(
  `Item power report (${MATCHES} matches × 2 a star level, ${SEEDS} seed(s), ${SIZE} a side, traits on)\n`,
);
let off = 0;
let below: number[] = [];
const line = (r: (typeof rows)[number], mid: number): void => {
  const rel = r.fit - mid;
  const flag = rel > FLAG ? '  <- strong' : rel < -FLAG ? '  <- weak' : '';
  if (flag) off++;
  console.log(
    `  ${r.it.id.padEnd(20)}${r.roles.map(f).join('')}${f(r.fit)}${f(rel)}   ${r.stars.map(f).join('')}${flag}`,
  );
};
for (const tier of [...new Set(items.map((it) => it.tier))].sort((a, b) => a - b)) {
  const own = rows.filter((r) => r.it.tier === tier && !r.it.relic).sort((a, b) => b.fit - a.fit);
  const fits = own.map((r) => r.fit);
  const mid = mean(fits);
  console.log(
    `Tier ${tier}: mean fit ${mid.toFixed(2)}\n  item                ${ROLES.map((r) => r.padStart(7)).join('')}    fit  vs tier  ${levels.map((s) => `${s}★`.padStart(6)).join('')}`,
  );
  for (const r of own) line(r, mid);
  const stat = [Math.min(...fits), mid, Math.max(...fits)];
  if (below.length && stat.some((x, i) => x <= (below[i] ?? 0))) {
    off++;
    console.log('  <- a tier break: its weakest, mean or strongest item is not above the tier below');
  }
  below = stat;
  console.log('');
  const relics = rows.filter((r) => r.it.tier === tier && r.it.relic).sort((a, b) => b.fit - a.fit);
  if (relics.length) {
    console.log(`Relics, against tier ${tier}`);
    for (const r of relics) line(r, mid);
    console.log('');
  }
}
console.log(off ? `${off} item(s) or tier(s) off target.` : 'Every item is inside its tier.');
