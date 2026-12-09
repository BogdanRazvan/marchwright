/**
 * Spec 0111: The Star Map. A sign of `count` stars is drawn line by line for `showMs`, then hidden among as many
 * decoys set close to its lines. The player redraws it from the marked first star, in order; a wrong star
 * ends it. Each line pays, and the whole sign pays extra. Played in the panel and reported as the lines drawn.
 */
import type { Rng } from '../rng';
import type { PlaceGameSetup } from '../run/types';
import { clampScore, endGame, isNum, numList, recList, type PlaceGameRules } from './placeRules';

export type StarsSetup = Extract<PlaceGameSetup, { readonly game: 'stars' }>;
type Pt = { readonly x: number; readonly y: number };

/** The sky's margin, the closest two stars may sit, and a line's shortest and longest reach (sky widths). */
const EDGE = 0.07;
const GAP = 0.11;
const STEP_MIN = 0.13;
const STEP_MAX = 0.24;
/** How far from a point on a line a decoy sits. */
const NEAR_MIN = 0.06;
const NEAR_MAX = 0.13;

const d2 = (a: Pt, b: Pt): number => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
const inSky = (p: Pt): boolean => p.x >= EDGE && p.x <= 1 - EDGE && p.y >= EDGE && p.y <= 1 - EDGE;
const roomy = (p: Pt, all: readonly Pt[]): boolean => inSky(p) && all.every((q) => d2(p, q) >= GAP * GAP);
const round = (v: number): number => Math.round(v * 1000) / 1000;

/** A point `lo` to `hi` from `at`, any direction (drawn in the square, kept in the ring). */
function ringPoint(r: Rng, at: Pt, lo: number, hi: number): Pt | null {
  for (let i = 0; i < 12; i++) {
    const dx = (r.next() * 2 - 1) * hi;
    const dy = (r.next() * 2 - 1) * hi;
    const dd = dx * dx + dy * dy;
    if (dd >= lo * lo && dd <= hi * hi) return { x: at.x + dx, y: at.y + dy };
  }
  return null;
}

function tryLayout(r: Rng, count: number, decoys: number, showMs: number): StarsSetup | null {
  const sign: Pt[] = [{ x: EDGE + r.next() * (1 - 2 * EDGE), y: EDGE + r.next() * (1 - 2 * EDGE) }];
  while (sign.length < count) {
    let next: Pt | null = null;
    for (let t = 0; t < 30 && !next; t++) {
      const p = ringPoint(r, sign[sign.length - 1]!, STEP_MIN, STEP_MAX);
      if (p && roomy(p, sign)) next = p;
    }
    if (!next) return null;
    sign.push(next);
  }
  const all: Pt[] = [...sign];
  for (let k = 0; k < decoys; k++) {
    let next: Pt | null = null;
    for (let t = 0; t < 40 && !next; t++) {
      // Near a point along one of the sign's lines.
      const i = r.int(0, count - 2);
      const a = sign[i]!;
      const b = sign[i + 1]!;
      const f = 0.2 + r.next() * 0.6;
      const p = ringPoint(r, { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }, NEAR_MIN, NEAR_MAX);
      if (p && roomy(p, all)) next = p;
    }
    if (!next) return null;
    all.push(next);
  }
  const order = r.shuffle(all.map((_, i) => i));
  return {
    game: 'stars',
    stars: order.map((i) => ({ x: round(all[i]!.x), y: round(all[i]!.y) })),
    path: sign.map((_, k) => order.indexOf(k)),
    showMs,
  };
}

/** A checked layout for when every try fails (a test holds it to the rules). */
export const STARS_FALLBACK: StarsSetup = {
  game: 'stars',
  stars: [
    { x: 0.312, y: 0.743 },
    { x: 0.341, y: 0.902 },
    { x: 0.47, y: 0.765 },
    { x: 0.392, y: 0.524 },
    { x: 0.7, y: 0.545 },
    { x: 0.625, y: 0.632 },
    { x: 0.208, y: 0.69 },
    { x: 0.307, y: 0.602 },
    { x: 0.647, y: 0.891 },
    { x: 0.489, y: 0.385 },
    { x: 0.494, y: 0.888 },
    { x: 0.496, y: 0.601 },
    { x: 0.733, y: 0.67 },
    { x: 0.183, y: 0.547 },
    { x: 0.263, y: 0.425 },
    { x: 0.737, y: 0.802 },
    { x: 0.589, y: 0.779 },
    { x: 0.604, y: 0.441 },
  ],
  path: [14, 7, 0, 10, 16, 15, 5, 17, 11],
  showMs: 2000,
};

export function rollStars(r: Rng, count: number, decoys: number, showMs: number): StarsSetup {
  for (let i = 0; i < 200; i++) {
    const su = tryLayout(r, count, decoys, showMs);
    if (su) return su;
  }
  return { ...STARS_FALLBACK, showMs };
}

/** The gold for `lines` drawn right. */
export function starsGold(c: { count: number; gold: number; allGold: number }, lines: number): number {
  return lines * c.gold + (lines >= c.count - 1 ? c.allGold : 0);
}

export const stars: PlaceGameRules<'stars'> = {
  id: 'stars',
  roll: (ctx, r) => {
    const c = ctx.config.places.minigame.stars;
    return rollStars(r, c.count, c.decoys, c.showMs);
  },
  finish: (ctx, s, ph, score) => {
    const c = ctx.config.places.minigame.stars;
    const lines = clampScore(score, 0, ph.setup.path.length - 1);
    const gold = starsGold({ ...c, count: ph.setup.path.length }, lines);
    endGame(s, ph, lines >= ph.setup.path.length - 1 ? 'won' : 'lost', gold, { score: lines });
  },
  maxGold: (ctx) => {
    const c = ctx.config.places.minigame.stars;
    return starsGold(c, c.count - 1);
  },
  setupOk: (su, ctx) => {
    const c = ctx.config.places.minigame.stars;
    const list = su['stars'];
    const path = su['path'];
    if (!recList(list, (p) => isNum(p['x']) && isNum(p['y']))) return false;
    const n = (list as unknown[]).length;
    return (
      numList(path) &&
      (path as number[]).length >= 2 &&
      (path as number[]).length <= c.count &&
      new Set(path as number[]).size === (path as number[]).length &&
      (path as number[]).every((i) => Number.isInteger(i) && i >= 0 && i < n) &&
      isNum(su['showMs']) &&
      su['showMs'] > 0
    );
  },
  bot: (_ctx, ph, rng) => {
    // Each line is remembered right four times in five; the first slip ends it.
    let lines = 0;
    while (lines < ph.setup.path.length - 1 && rng.chance(0.8)) lines++;
    return { type: 'minigameFinish', score: lines };
  },
};
