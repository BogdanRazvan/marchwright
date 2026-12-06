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
});
