/**
 * Unit power report: npm run power [-- --stars 2] [--matches 8000] [--size 5] [--seed 1]
 *
 * Random teams of one star level fight each other, traits on, no items, each match twice with the
 * sides swapped. A logistic fit of the result on which units each side fielded gives every unit a
 * power score; its score minus the mean of the units with the same cost shows whether it is strong or
 * weak for its price. Flags units beyond ±0.25 of their cost peers. Try --size 3 too: splash damage
 * gains with team size, so a unit flagged at both sizes is the clearest case.
 */
import { createGameCtx } from '../content';
import { simulate } from '../core/battle/simulate';
import { HALF } from '../core/board';
import { createRng } from '../core/rng';
import { toBattleInput, type TestUnit } from '../ui/testing';

const args = process.argv.slice(2);
const num = (flag: string, d: number): number => {
  const i = args.indexOf(flag);
  return i >= 0 ? Number(args[i + 1]) || d : d;
};
const MATCHES = num('--matches', 8000);
const SIZE = num('--size', 5);
const SEED = num('--seed', 1);
/** Distance from the cost peers' mean that counts as strong or weak. */
const FLAG = 0.25;
const ctx = createGameCtx();
const levels = args.includes('--stars') ? [num('--stars', 1)] : [1, 2, 3];

const COLS = [3, 4, 2, 5, 1, 6, 0, 7];
const mirror = (u: TestUnit): TestUnit => ({ ...u, x: 7 - u.x, y: HALF * 2 - 1 - u.y });

function report(stars: number): void {
  const t0 = performance.now();
  const rng = createRng(SEED * 1000 + stars);
  const rand = (): number => rng.next();
  const pool = Object.values(ctx.content.db.units).filter((u) => u.pool === 'player' && u.stars === stars);
  const idx = new Map(pool.map((u, i) => [u.id, i]));
  const at = (id: string): number => idx.get(id) ?? 0;

  // A player-side team, melee in front and ranged at the back, as the testing area places them.
  const team = (): TestUnit[] => {
    const defs = Array.from({ length: SIZE }, () => pool[Math.floor(rand() * pool.length)] ?? pool[0]!);
    const rows = Array.from({ length: HALF }, (_, i) => HALF + i);
    const taken = new Set<string>();
    const cell = (ranged: boolean): { x: number; y: number } => {
      for (const y of ranged ? [...rows].reverse() : rows)
        for (const x of COLS) {
          if (taken.has(`${x},${y}`)) continue;
          taken.add(`${x},${y}`);
          return { x, y };
        }
      return { x: 0, y: 0 };
    };
    return [...defs]
      .sort((a, b) => a.stats.range - b.stats.range)
      .map((d) => ({ def: d.id, items: [], ...cell(d.stats.range > 1) }));
  };

  const xs: number[][] = [];
  const ys: number[] = [];
  const fielded = new Array<number>(pool.length).fill(0);
  const wins = new Array<number>(pool.length).fill(0);
  for (let m = 0; m < MATCHES; m++) {
    const a = team();
    const b = team();
    const x = new Array<number>(pool.length).fill(0);
    for (const u of a) x[at(u.def)]! += 1;
    for (const u of b) x[at(u.def)]! -= 1;
    // Side A once on the player's half, once on the enemy's.
    const first = simulate(toBattleInput({ units: [...a, ...b.map(mirror)] }, m * 2), ctx);
    const second = simulate(toBattleInput({ units: [...a.map(mirror), ...b] }, m * 2 + 1), ctx);
    for (const aWon of [first.winner === 'player' ? 1 : 0, second.winner === 'enemy' ? 1 : 0]) {
      xs.push(x);
      ys.push(aWon);
      for (const u of a) {
        fielded[at(u.def)]! += 1;
        wins[at(u.def)]! += aWon;
      }
      for (const u of b) {
        fielded[at(u.def)]! += 1;
        wins[at(u.def)]! += 1 - aWon;
      }
    }
  }

  // Logistic regression by gradient descent, with a little L2 so rarely fielded units stay near 0.
  const w = new Array<number>(pool.length).fill(0);
  for (let it = 0; it < 600; it++) {
    const g = new Array<number>(pool.length).fill(0);
    xs.forEach((x, i) => {
      let z = 0;
      x.forEach((v, j) => (z += v * (w[j] ?? 0)));
      const e = 1 / (1 + Math.exp(-z)) - (ys[i] ?? 0);
      x.forEach((v, j) => {
        if (v) g[j]! += e * v;
      });
    });
    w.forEach((wj, j) => (w[j] = wj - 0.5 * ((g[j] ?? 0) / xs.length + 1e-3 * wj)));
  }

  const rows = pool.map((u, i) => ({
    id: u.id,
    cost: u.cost,
    power: w[i] ?? 0,
    winRate: (wins[i] ?? 0) / Math.max(1, fielded[i] ?? 0),
  }));
  const peerMean = (cost: number): number => {
    const ps = rows.filter((r) => r.cost === cost).map((r) => r.power);
    return ps.reduce((s, p) => s + p, 0) / ps.length;
  };
  console.log(
    `\n${stars}★: ${MATCHES} matches × 2, ${SIZE} a side, traits on, no items (${((performance.now() - t0) / 1000).toFixed(0)}s)`,
  );
  console.log('unit                    cost   power  vs peers  win rate fielded');
  let flagged = 0;
  for (const r of rows.sort((p, q) => p.cost - q.cost || q.power - p.power)) {
    const rel = r.power - peerMean(r.cost);
    const flag = rel > FLAG ? '  <- strong' : rel < -FLAG ? '  <- weak' : '';
    if (flag) flagged++;
    console.log(
      `${r.id.padEnd(22)} ${String(r.cost).padStart(5)} ${r.power.toFixed(2).padStart(7)} ${rel.toFixed(2).padStart(9)} ${(r.winRate * 100).toFixed(1).padStart(8)}%${flag}`,
    );
  }
  console.log(`${flagged} unit(s) beyond ±${FLAG} of their cost peers.`);
}

for (const s of levels) report(s);
