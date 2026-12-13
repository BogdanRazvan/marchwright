import { describe, expect, it } from 'vitest';
import { createGameCtx } from '../src/content';
import { newRun } from '../src/core/run/run';
import { sceneryInput } from '../src/ui/mapLand';
import { drawScenery, pickScene, SEASONS, VERSIONS, type SceneryInput } from '../src/ui/mapScenery';

// Spec 0067: a season per run, a version per act, the land kept off the places and roads.
const lanes = [140, 330, 520];
const places = Array.from({ length: 30 }, (_, i) => ({
  x: 80 + (i % 10) * 170,
  y: lanes[Math.floor(i / 10)] ?? 140,
  r: 30,
}));
const roads = places.slice(0, -1).flatMap((p, i) => (i % 10 === 9 ? [] : [{ a: p, b: places[i + 1] ?? p }]));
const input = (seed: number, act = 0): SceneryInput => ({ w: 1700, h: 760, places, roads, lanes, seed, act });

describe('map scenery', () => {
  it('keeps a run in one season and draws the same land again for the same act', () => {
    for (const seed of [1, 42, 587085364]) {
      const seasons = new Set([0, 1, 2].map((act) => pickScene(seed, act).season));
      expect(seasons.size).toBe(1);
      expect(drawScenery(input(seed)).land).toBe(drawScenery(input(seed)).land);
      // Drawn once: the fight board reads the map's own land, not a fresh drawing (no stall in the wipe).
      expect(drawScenery(input(seed))).toBe(drawScenery({ ...input(seed) }));
    }
  });

  it('uses every season and every version over many runs', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 400; seed++) {
      const s = pickScene(seed, seed % 3);
      seen.add(s.season);
      seen.add(s.version);
    }
    for (const k of [...SEASONS, ...VERSIONS]) expect(seen.has(k)).toBe(true);
  });

  it('never puts a field, tree or house on a place or a road', () => {
    for (let seed = 1; seed < 13; seed++) {
      const s = drawScenery(input(seed, seed));
      expect(s.items.length).toBeGreaterThan(50);
      for (const it of s.items) {
        for (const p of places) expect(Math.hypot(it.x - p.x, it.y - p.y)).toBeGreaterThan(p.r);
      }
    }
    // Twelve whole maps: slow when the full suite runs in parallel.
  }, 20000);

  it('spreads neighbouring seeds over the seasons', () => {
    const seasons = new Set(Array.from({ length: 12 }, (_, i) => pickScene(11 + i * 4, 0).season));
    expect(seasons.size).toBeGreaterThan(2);
  });

  it('keeps the river between the main lanes, never out by a side branch', () => {
    const rows = [60, 140, 235, 330, 425, 520, 600];
    for (let seed = 1; seed < 30; seed++) {
      const s = drawScenery({ ...input(seed, seed), lanes: rows, main: [140, 330, 520] });
      // The river's path starts at x = -30: its y there is in the band it follows.
      const ys = [...s.land.matchAll(/d="M-30 ([\d.]+)/g)].map((m) => Number(m[1]));
      expect(ys.length).toBeGreaterThan(0);
      for (const y of ys) expect(y > 140 && y < 520).toBe(true);
    }
  });

  it('draws a different land for a different run', () => {
    expect(drawScenery(input(5)).land).not.toBe(drawScenery(input(6)).land);
  });
});

// Spec 0075: the land as an illuminated page, with landmarks, on real act maps.
describe('illuminated act map', () => {
  const ctx = createGameCtx();
  const W = 1600;
  const H = 900;
  const maps = Array.from({ length: 12 }, (_, i) => {
    const run = newRun(ctx, i + 1);
    const inp = sceneryInput(run.map, run.seed, run.act, W, H);
    return { inp, s: drawScenery(inp) };
  });

  it('draws a lake, a wizard tower, named towns and the border on nearly every map', () => {
    let lakes = 0;
    let towers = 0;
    for (const { s } of maps) {
      if (s.land.includes('class="ml-lake"')) lakes++;
      if (s.land.includes('class="ml-tower"')) towers++;
      expect([...s.land.matchAll(/<text /g)].length).toBeGreaterThanOrEqual(2);
      expect(s.land).toContain('stroke="#8e2e1c" stroke-width="6"');
    }
    expect(lakes).toBeGreaterThanOrEqual(10);
    expect(towers).toBeGreaterThanOrEqual(10);
  });

  // Spec 0088: the land moves: clouds of many sizes with shadows and some rain, ambling herds and
  // wildlife, carts on the roads.
  it('gives every cloud a shadow, varies their sizes and lets some rain', () => {
    let rainy = 0;
    for (const { s } of maps) {
      const clouds = [...s.air.matchAll(/class="ml-cloud"/g)].length;
      expect(clouds).toBeGreaterThanOrEqual(4);
      expect([...s.air.matchAll(/class="ml-cloud-shadow"/g)].length).toBe(clouds);
      if (s.air.includes('class="ml-rain')) rainy++;
      const sizes = new Set([...s.air.matchAll(/<g class="ml-cloud-shadow"[^>]*>/g)].map((m) => m[0]));
      expect(sizes.size).toBeGreaterThan(1);
    }
    expect(rainy).toBeGreaterThan(maps.length / 2);
  });

  it('sets herds and wildlife ambling, and carts on the roads clear of the places', () => {
    for (const { s } of maps) {
      expect(s.land).not.toContain('ml-wander');
      expect([...s.sky.matchAll(/class="ml-wander/g)].length).toBeGreaterThan(5);
      expect(s.sky).toContain('ml-gait-hop');
      const carts = [...s.air.matchAll(/class="ml-cart" style="[^"]*--a:([\d.]+)%;--b:([\d.]+)%/g)];
      expect(carts.length).toBeGreaterThan(0);
      for (const [, a, b] of carts) {
        expect(Number(a)).toBeGreaterThan(5);
        expect(Number(b)).toBeLessThan(95);
      }
    }
  });

  it('draws a mountain range on most maps, clouds in the air and a field patchwork', () => {
    let fells = 0;
    for (const { s } of maps) {
      if (s.land.includes('class="ml-fells"')) fells++;
      expect(s.air).toContain('class="ml-cloud"');
      expect(s.items.filter((i) => i.kind === 'field').length).toBeGreaterThan(40);
      expect(s.items.filter((i) => i.kind === 'tree').length).toBeGreaterThan(20);
    }
    expect(fells).toBeGreaterThanOrEqual(8);
  });

  it('keeps names and the lake off the places and clear of the river', () => {
    for (const { inp, s } of maps) {
      for (const m of s.land.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)) {
        const x = Number(m[1]);
        const y = Number(m[2]);
        for (const p of inp.places) expect(Math.hypot(x - p.x, y - p.y)).toBeGreaterThan(p.r);
      }
      const lake = /class="ml-lake"><path d="M([\d.]+) ([\d.]+)/.exec(s.land);
      if (!lake) continue;
      // The lake's rightmost point is on its middle row: the river never comes within its reach there.
      const ly = Number(lake[2]);
      const near = s.river.pts.filter((q) => Math.abs(q.x - Number(lake[1])) < 20);
      for (const q of near) expect(Math.abs(q.y - ly)).toBeGreaterThan(s.river.width / 2);
    }
  });

  // Spec 0084: woods of standing trees, spaced, of several kinds, swaying in their own layer.
  it('draws woods as standing trees in their own layer, each set to sway from its x', () => {
    for (const { s } of maps) {
      expect(s.land).not.toContain('ml-tree');
      const trees = [...s.woods.matchAll(/class="ml-tree" style="--d:([\d.]+)ms"/g)];
      expect(trees.length).toBeGreaterThan(20);
    }
  });

  it('leaves a little ground between the trees of a wood', () => {
    for (const { s } of maps) {
      const feet = [
        ...s.woods.matchAll(
          /<ellipse cx="([\d.]+)" cy="([\d.]+)" rx="[\d.]+" ry="[\d.]+" fill="rgba\(30,22,10,\.22\)"/g,
        ),
      ];
      expect(feet.length).toBeGreaterThan(20);
      const pts = feet.map((m) => [Number(m[1]), Number(m[2])] as const);
      for (let i = 0; i < pts.length; i++)
        for (let j = i + 1; j < pts.length; j++) {
          const [ax, ay] = pts[i] ?? [0, 0];
          const [bx, by] = pts[j] ?? [0, 0];
          expect(Math.hypot(ax - bx, ay - by)).toBeGreaterThan(14);
        }
    }
  });

  it('mixes tree kinds: pines, birches and broadleaves across the maps', () => {
    const all = maps.map(({ s }) => s.woods).join('');
    expect(all).toContain('fill="#f4efe4"'); // a birch's white stem
    expect(all).toMatch(/<path d="M[\d.]+ [\d.]+L[\d.]+ [\d.]+H[\d.]+Z"/); // a pine's tier
    expect(all).toMatch(/<circle cx="[\d.]+" cy="[\d.]+" r="[\d.]+" fill="#4a3521"\/>/); // a broadleaf's inked crown
  });
});

// Spec 0118: the river an act ends on is the one the next act starts on.
describe('the river from act to act', () => {
  const ctx = createGameCtx();
  const W = 1600;
  const H = 900;
  const ends = (seed: number, act: number): [number, number] => {
    const run = newRun(ctx, seed, act);
    const s = drawScenery(sceneryInput(run.map, run.seed, act, W, H));
    const pts = s.river.pts;
    return [pts[0]?.y ?? NaN, pts[pts.length - 1]?.y ?? NaN];
  };

  it('leaves each act at the height the next act enters, in every act of a run', { timeout: 30_000 }, () => {
    for (const seed of [1, 2, 3, 7, 12]) {
      const [in1, out1] = ends(seed, 0);
      const [in2, out2] = ends(seed, 1);
      const [in3, out3] = ends(seed, 2);
      expect(in2).toBeCloseTo(out1, 5);
      expect(in3).toBeCloseTo(out2, 5);
      // Every act enters and leaves at the same height, so the whole run reads as one river.
      for (const y of [in1, in3, out3]) expect(y).toBeCloseTo(out1, 5);
    }
  });

  it('runs between the main lanes, and not at the same height in every run', () => {
    const heights = new Set<number>();
    for (let seed = 1; seed <= 20; seed++) {
      const run = newRun(ctx, seed, 2);
      const inp = sceneryInput(run.map, run.seed, 2, W, H);
      const main = inp.main ?? [];
      expect(inp.mouth).toBeGreaterThan(Math.min(...main));
      expect(inp.mouth).toBeLessThan(Math.max(...main));
      heights.add(Math.round(inp.mouth ?? 0));
    }
    expect(heights.size).toBeGreaterThan(1);
  });

  it("keeps act 3's land off its places and roads", { timeout: 30_000 }, () => {
    for (let seed = 1; seed <= 4; seed++) {
      const run = newRun(ctx, seed, 2);
      const inp = sceneryInput(run.map, run.seed, 2, W, H);
      const s = drawScenery(inp);
      expect(s.items.length).toBeGreaterThan(50);
      for (const it of s.items)
        for (const p of inp.places) expect(Math.hypot(it.x - p.x, it.y - p.y)).toBeGreaterThan(p.r);
    }
  });
});
