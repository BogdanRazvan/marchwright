/**
 * The land under the act map (spec 0067): a season per run and one of four versions per act, drawn from
 * the run's seed around the real places and roads so nothing ever sits under a place or a road. Spec 0075
 * draws it as an illuminated page (vellum tones, sepia ink, a red and gilt border) with landmarks: a lake,
 * a wizard's tower, named towns, hamlets, pastures with herds, a windmill, standing stones and orchards.
 * Pure: numbers in, SVG markup out, in three layers (static land, moving sky shadows and water, and the
 * air over the map: birds, falling petals, leaves or snow, the barge, the mill wheel).
 */
import {
  border,
  church,
  fibres,
  fruitTree,
  haystack,
  hill,
  INK,
  label,
  labelWidth,
  lake,
  mountains,
  NAMES,
  orb,
  pasture,
  sails,
  stones,
  tower,
  windmill,
} from './mapLandmarks';
import {
  CART_LOAD,
  cart,
  cartOnRoad,
  cloudWithShadow,
  deer,
  duck,
  fox,
  grazer,
  LIFE_DEFS,
  rabbit,
  roadLength,
  wander,
} from './mapLife';
import { arenaMark } from './mapArenas';
import { roadPath, type Pt } from './mapRoads';
import { castleMark, castleSpur, CASTLE_RX, CASTLE_RY } from './mapCastles';
import { mixFor, reach, standingTree, WOOD_KINDS, type Species, type WoodKind } from './mapTrees';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Version = 'river' | 'willow' | 'mill' | 'light';
export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];
export const VERSIONS: readonly Version[] = ['river', 'willow', 'mill', 'light'];

export interface SceneryInput {
  w: number;
  h: number;
  /** `kind` is the node's type: a siege gets its castle beside it (spec 0097). */
  places: readonly { x: number; y: number; r: number; kind?: string }[];
  roads: readonly { a: Pt; b: Pt }[];
  /** The centre of each row of places, top to bottom: the river runs between two of them. */
  lanes: readonly number[];
  /** The three main lanes' rows (the rest are side branches): the river stays between the top and bottom one. */
  main?: readonly number[];
  seed: number;
  act: number;
  /**
   * Where the river leaves the left and right edges (spec 0118): the same height in every act of a run, so
   * the river an act ends on is the one the next act starts on. Omitted: the river picks its own band.
   */
  mouth?: number;
  /** The act's battle arena (spec 0093): drawn beside the boss, where the elites and the boss fight. */
  arena?: string | null;
}

export interface Scenery {
  season: Season;
  version: Version;
  land: string;
  /** The woods (spec 0084): standing trees in their own layer, so the gust sways them without repainting the land. */
  woods: string;
  sky: string;
  air: string;
  /** The centre of every field, tree and house: kept off the places and roads (spec 0072 adds its kind). */
  items: Item[];
  /** The river's centre line and width (spec 0072: the battle lays it beside the board). */
  river: { pts: Pt[]; width: number; frozen: boolean };
}

/** What stands at a scenery point (spec 0072); a field also carries its size and turn in degrees. */
export type ItemKind = 'field' | 'tree' | 'house' | 'tuft' | 'mill';
export interface Item extends Pt {
  kind: ItemKind;
  w?: number;
  h?: number;
  ang?: number;
}

interface Look {
  base: string;
  clear: string;
  water: string;
  edge: string;
  fields: readonly (readonly [string, string, number, number])[];
  trees: readonly string[] | 'pine';
  tuft: string;
  roof: string;
  ice: boolean;
}

/** Each season's ground, fields (colour, stripe, angle, size), trees and water. */
const LOOKS: Record<Season, Look> = {
  spring: {
    base: '#a9c983',
    clear: '#f1ecd2',
    water: '#64a6c6',
    edge: '#467f9c',
    fields: [
      ['#b9d68e', '#a3c676', -18, 8],
      ['#cfe0a0', '#bdd28c', 20, 10],
      ['#a7825a', '#8f6c46', 60, 6],
    ],
    trees: ['#79ab55', '#68994a', '#f0bfcc', '#f6dde4', '#8cbc62'],
    tuft: '#5f8f3a',
    roof: '#a0442c',
    ice: false,
  },
  summer: {
    base: '#b7c487',
    clear: '#eee2bd',
    water: '#6aa2bb',
    edge: '#4c7f96',
    fields: [
      ['#e6c870', '#c9a447', 28, 7],
      ['#a9c27a', '#8fab62', -18, 8],
      ['#b58d5a', '#9a7444', 60, 6],
    ],
    trees: ['#4f7c40', '#5d8a4a', '#3f6b38'],
    tuft: '#5f7f3a',
    roof: '#a0442c',
    ice: false,
  },
  autumn: {
    base: '#c2ad6c',
    clear: '#efe0b8',
    water: '#5d93a8',
    edge: '#3f6a7c',
    fields: [
      ['#dcbc6a', '#c79c4a', 28, 7],
      ['#b3ab66', '#9c9452', -18, 8],
      ['#94673c', '#7a522e', 60, 6],
    ],
    trees: ['#c8642a', '#d9902e', '#a8402a', '#b8a040', '#8f5a2a'],
    tuft: '#8a6a2a',
    roof: '#8a3a24',
    ice: false,
  },
  winter: {
    base: '#e3e9ec',
    clear: '#ffffff',
    water: '#b4cfdc',
    edge: '#7593a6',
    fields: [
      ['#f4f7f9', '#e3eaef', -18, 8],
      ['#eef2f5', '#cfd8df', 60, 6],
      ['#ffffff', '#e9eef2', 28, 7],
    ],
    trees: 'pine',
    tuft: '#9aa8b0',
    roof: '#e8eef2',
    ice: true,
  },
};

/** The crops of the patchwork fields, seen from above (spec 0075): greens, golds, ploughed earth, snow. */
const CROPS: Record<Season, readonly string[]> = {
  spring: ['#8cc63f', '#4f8f2a', '#c9e27a', '#9a6a3c', '#2f6b2a', '#e4e9a0', '#6aa84f', '#b8864e'],
  summer: ['#f0c430', '#c9921e', '#7fb043', '#3f7a2c', '#a8743c', '#f4e08a', '#5e9a3a', '#d9a94a'],
  autumn: ['#b8692e', '#7a4a22', '#e0a83a', '#5f7f2e', '#c98c4a', '#f0cf7a', '#8f5a2c', '#a8b04a'],
  winter: ['#ffffff', '#e2e9ef', '#c7d3dc', '#f4f7fa', '#aebdc8', '#d6e0e7', '#eef3f7', '#b9c7d1'],
};

/** A season's look on vellum (spec 0075): the land toned toward the page, the water left as it is. */
function toned(L: Look, season: Season): Look {
  const k = season === 'winter' ? 0.12 : 0.22;
  const v = (c: string, m = 1): string => mix(c, VELLUM, k * m);
  return {
    ...L,
    base: v(L.base),
    clear: v(L.clear),
    fields: L.fields.map(([a, b, r, z]) => [v(a), v(b), r, z] as const),
    trees: L.trees === 'pine' ? 'pine' : L.trees.map((c) => v(c, 0.55)),
    tuft: v(L.tuft, 0.5),
    roof: v(L.roof, 0.4),
  };
}

/** The light of the "season's light" version: a gradient (colour, opacity) and a glint on the water. */
const LIGHTS: Record<
  Season,
  { stops: readonly (readonly [string, number])[]; glint: string; mist: boolean }
> = {
  spring: {
    stops: [
      ['#ffffff', 0.5],
      ['#eaf4f0', 0.18],
      ['#ffffff', 0],
    ],
    glint: '',
    mist: true,
  },
  summer: {
    stops: [
      ['#ffcf6a', 0.34],
      ['#f2a14a', 0.18],
      ['#b0582e', 0.26],
    ],
    glint: '#ffe08a',
    mist: false,
  },
  autumn: {
    stops: [
      ['#ff9a4a', 0.3],
      ['#d0643a', 0.16],
      ['#6a3a6a', 0.28],
    ],
    glint: '#ffc27a',
    mist: false,
  },
  winter: {
    stops: [
      ['#9ab4e0', 0.26],
      ['#6a86c0', 0.2],
      ['#24345a', 0.34],
    ],
    glint: '#ffffff',
    mist: false,
  },
};

/** A small seeded generator (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Mixes numbers into one well-spread 32-bit hash (every bit of every input reaches the low bits). */
const hash = (...xs: number[]): number =>
  xs.reduce((h, x) => {
    let k = Math.imul(h ^ (x | 0), 0x85ebca6b);
    k ^= k >>> 13;
    k = Math.imul(k, 0xc2b2ae35);
    return (k ^ (k >>> 16)) >>> 0;
  }, 0x811c9dc5);

/** The run's season and this act's version: both fixed by the run's seed. */
/**
 * The row gap the river runs in for a whole run (spec 0118): between rows `gap` and `gap + 1`, picked from the
 * seed alone so every act shares it. `rows` are the main lanes' first and last row.
 */
export function riverGap(seed: number, first: number, last: number): number {
  return first + (hash(seed, 29) % Math.max(1, last - first));
}

export function pickScene(seed: number, act: number): { season: Season; version: Version } {
  return {
    season: SEASONS[hash(seed, 17) % 4] as Season,
    version: VERSIONS[hash(seed, act, 91) % 4] as Version,
  };
}

const f1 = (v: number): string => (Math.round(v * 10) / 10).toString();
function mix(a: string, b: string, k: number): string {
  const p = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const A = p(a);
  const B = p(b);
  return `#${A.map((v, i) =>
    Math.round(v + ((B[i] ?? 0) - v) * k)
      .toString(16)
      .padStart(2, '0'),
  ).join('')}`;
}
const lt = (c: string, k: number): string => mix(c, '#ffffff', k);
const dk = (c: string, k: number): string => mix(c, '#1d1508', k);

/** A point along a road, matching `roadPath`'s level-ended curve. */
function onRoad(a: Pt, b: Pt, t: number): Pt {
  const dx = (b.x - a.x) * 0.5;
  const u = 1 - t;
  return {
    x: u * u * u * a.x + 3 * u * u * t * (a.x + dx) + 3 * u * t * t * (b.x - dx) + t * t * t * b.x,
    y: u * u * u * a.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t * t * t * b.y,
  };
}
const roadD = (a: Pt, b: Pt): string => {
  const dx = (b.x - a.x) * 0.5;
  return `M${f1(a.x)} ${f1(a.y)}C${f1(a.x + dx)} ${f1(a.y)} ${f1(b.x - dx)} ${f1(b.y)} ${f1(b.x)} ${f1(b.y)}`;
};
function smooth(pts: readonly (readonly [number, number])[]): string {
  const p = (i: number): readonly [number, number] => pts[i] ?? [0, 0];
  let d = `M${f1(p(0)[0])} ${f1(p(0)[1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    d += `Q${f1(p(i)[0])} ${f1(p(i)[1])} ${f1((p(i)[0] + p(i + 1)[0]) / 2)} ${f1((p(i)[1] + p(i + 1)[1]) / 2)}`;
  }
  const z = p(pts.length - 1);
  return `${d}L${f1(z[0])} ${f1(z[1])}`;
}
function yAt(pts: readonly (readonly [number, number])[], x: number): number {
  for (let i = 1; i < pts.length; i++) {
    const b = pts[i] as readonly [number, number];
    if (b[0] >= x) {
      const a = pts[i - 1] as readonly [number, number];
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
    }
  }
  return (pts[pts.length - 1] ?? [0, 0])[1];
}

/* Scenery pieces (spec 0075: sepia ink on vellum). */
const VELLUM = '#efe2c0';
const ink = (w = 0.8): string => ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;
const shade = (x: number, y: number, s: number): string =>
  `<ellipse cx="${f1(x + s * 0.35)}" cy="${f1(y + s * 0.85)}" rx="${f1(s * 0.95)}" ry="${f1(s * 0.32)}" fill="rgba(30,22,10,.2)"/>`;
/** A lollipop tree: an inked round crown on a straight trunk, a light stroke where the sun catches it. */
const roundTree = (x: number, y: number, s: number, c: string): string =>
  `${shade(x, y, s)}<rect x="${f1(x - s * 0.11)}" y="${f1(y)}" width="${f1(s * 0.22)}" height="${f1(s * 0.85)}" fill="#5a3d1e"${ink(0.5)}/><circle cx="${f1(x)}" cy="${f1(y - s * 0.1)}" r="${f1(s)}" fill="${c}"${ink(0.8)}/><path d="M${f1(x + s * 0.55)} ${f1(y - s * 0.05)}a${f1(s * 0.6)} ${f1(s * 0.6)} 0 0 1 ${f1(-s * 0.55)} ${f1(s * 0.6)}" fill="none" stroke="${dk(c, 0.28)}" stroke-width="${f1(s * 0.28)}" stroke-linecap="round" opacity=".55"/><path d="M${f1(x - s * 0.55)} ${f1(y - s * 0.35)}a${f1(s * 0.6)} ${f1(s * 0.6)} 0 0 1 ${f1(s * 0.5)} ${f1(-s * 0.4)}" fill="none" stroke="${lt(c, 0.4)}" stroke-width="${f1(s * 0.2)}" stroke-linecap="round"/>`;
const snowPine = (x: number, y: number, s: number): string =>
  `${shade(x, y, s * 0.8)}<path d="M${f1(x)} ${f1(y - s * 1.7)}L${f1(x + s * 0.75)} ${f1(y + s * 0.5)}L${f1(x - s * 0.75)} ${f1(y + s * 0.5)}Z" fill="#3d5a48"${ink(0.7)}/><path d="M${f1(x)} ${f1(y - s * 1.7)}L${f1(x + s * 0.75)} ${f1(y + s * 0.5)}L${f1(x)} ${f1(y + s * 0.5)}Z" fill="#2e4537"/><path d="M${f1(x)} ${f1(y - s * 1.7)}l${f1(s * 0.38)} ${f1(s * 1.1)}h${f1(-s * 0.76)}z" fill="#f6f9fb"${ink(0.4)}/>`;
const house = (x: number, y: number, s: number, roof: string): string =>
  `${shade(x, y, s * 0.8)}<rect x="${f1(x + s * 0.25)}" y="${f1(y - s * 1.15)}" width="${f1(s * 0.22)}" height="${f1(s * 0.45)}" fill="#8f877a"${ink(0.6)}/><rect x="${f1(x - s * 0.7)}" y="${f1(y - s * 0.5)}" width="${f1(s * 1.4)}" height="${f1(s)}" fill="#efe2c2"${ink()}/><path d="M${f1(x - s * 0.9)} ${f1(y - s * 0.45)}L${f1(x)} ${f1(y - s * 1.2)}L${f1(x + s * 0.9)} ${f1(y - s * 0.45)}Z" fill="${roof}"${ink()}/><rect x="${f1(x - s * 0.14)}" y="${f1(y + s * 0.08)}" width="${f1(s * 0.28)}" height="${f1(s * 0.42)}" fill="${INK}"/><rect x="${f1(x - s * 0.52)}" y="${f1(y - s * 0.25)}" width="${f1(s * 0.24)}" height="${f1(s * 0.22)}" fill="#6a5a3a"/>`;
const tuft = (x: number, y: number, s: number, c: string): string =>
  `<path d="M${f1(x - s)} ${f1(y)}q${f1(s * 0.3)} ${f1(-s)} ${f1(s * 0.5)} 0M${f1(x - s * 0.2)} ${f1(y)}q${f1(s * 0.2)} ${f1(-s * 1.3)} ${f1(s * 0.4)} 0M${f1(x + s * 0.5)} ${f1(y)}q${f1(s * 0.3)} ${f1(-s * 0.9)} ${f1(s * 0.5)} 0" fill="none" stroke="${c}" stroke-width="1.3" stroke-linecap="round"/>`;
const bridge = (p: Pt, ang: number): string =>
  `<g class="ml-bridge" transform="translate(${f1(p.x)},${f1(p.y)}) rotate(${f1(ang)})"><rect x="-17" y="-8" width="34" height="16" rx="2"/><path d="M-12 -8V8M-6 -8V8M0 -8V8M6 -8V8M12 -8V8"/><path class="ml-rail" d="M-17 -8H17M-17 8H17"/></g>`;

/**
 * The last few lands drawn, by their input: the map and the fight board read the same land, and
 * drawing it again (100 ms and more) stalled the ink wipe from the map into a fight.
 */
const drawn = new Map<string, Scenery>();

/** Draw the land for one act map (the same input gives the same land, drawn once). */
export function drawScenery(inp: SceneryInput): Scenery {
  const key = JSON.stringify(inp);
  const hit = drawn.get(key);
  if (hit) return hit;
  const scene = drawFresh(inp);
  if (drawn.size >= 4) drawn.delete(drawn.keys().next().value ?? '');
  drawn.set(key, scene);
  return scene;
}

function drawFresh(inp: SceneryInput): Scenery {
  const { w, h, places, roads, seed, act } = inp;
  const { season, version } = pickScene(seed, act);
  const L = toned(LOOKS[season], season);
  const S = hash(seed, act, 3);
  const area = (w * h) / (1200 * 600);
  const items: Item[] = [];
  /** Set by a piece's draw function: what the scatter records for the point it just drew. */
  let tag: Omit<Item, 'x' | 'y'> = { kind: 'tree' };

  // Everything the scenery keeps clear of: places and points along the roads.
  const O: [number, number, number][] = places.map((p) => [p.x, p.y, p.r + 4]);
  for (const r of roads)
    for (let t = 0.04; t < 1; t += 0.04) {
      const q = onRoad(r.a, r.b, t);
      O.push([q.x, q.y, 12]);
    }
  // A grid of 80 px cells so a check only looks at the obstacles nearby (r + margin stays under 80).
  const CELL = 80;
  const grid = new Map<number, [number, number, number][]>();
  const cellOf = (x: number, y: number): number => Math.floor(x / CELL) * 4096 + Math.floor(y / CELL);
  for (const o of O) {
    const k = cellOf(o[0], o[1]);
    grid.set(k, [...(grid.get(k) ?? []), o]);
  }
  const around = (x: number, y: number): [number, number, number][] => {
    const out: [number, number, number][] = [];
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) out.push(...(grid.get((cx + i) * 4096 + cy + j) ?? []));
    return out;
  };
  const isFree = (x: number, y: number, m: number): boolean =>
    around(x, y).every(([px, py, r]) => (px - x) ** 2 + (py - y) ** 2 > (r + m) ** 2);
  const sorted = (out: [number, string][]): string =>
    out
      .sort((a, b) => a[0] - b[0])
      .map((v) => v[1])
      .join('');
  const scatter = (
    k: number,
    n: number,
    m: number,
    fn: (x: number, y: number, r: () => number) => string,
  ): string => {
    const r = rng(S + k);
    const out: [number, string][] = [];
    for (let i = 0; i < n * 8 && out.length < n; i++) {
      const x = r() * w;
      const y = r() * h;
      if (!isFree(x, y, m)) continue;
      const s = fn(x, y, r);
      if (!s) continue;
      items.push({ x, y, ...tag });
      out.push([y, s]);
    }
    return sorted(out);
  };
  const woods: { x: number; y: number; n: number; rad: number }[] = [];
  /**
   * Woods of standing trees (spec 0084): one kind leads each wood, pines, poplars and birches mix in, and
   * every tree keeps a little ground of its own so the trees read one by one. Drawn in their own layer.
   */
  const forests = (k: number, n: number): string => {
    const r = rng(S + k);
    const out: [number, string][] = [];
    const SP = 24;
    const ROW = 15;
    for (let g = 0, tries = 0; g < n && tries < n * 40; tries++) {
      const cx = r() * w;
      const cy = r() * h;
      if (!isFree(cx, cy, 18) || near(cx, cy, rw / 2 + 24)) continue;
      const rad = 34 + r() * 44;
      const kind: WoodKind =
        season === 'winter' && r() < 0.5
          ? 'pine'
          : (WOOD_KINDS[Math.floor(r() * WOOD_KINDS.length)] ?? 'oak');
      const trees: [number, number, number, Species][] = [];
      for (let gy = -rad * 0.7, row = 0; gy <= rad * 0.7; gy += ROW, row++)
        for (let gx = -rad + (row % 2) * SP * 0.5; gx <= rad; gx += SP) {
          const x = cx + gx + (r() - 0.5) * 3;
          const y = cy + gy + (r() - 0.5) * 2;
          const d = (gx / rad) ** 2 + (gy / (rad * 0.7)) ** 2;
          const sp = mixFor(kind, r());
          const s = 8 + r() * 3;
          const { half, tall } = reach(sp, s);
          if (x < half + 24 || x > w - half - 24 || y - tall < 24 || y > h - 24) continue;
          if (
            d > 1 - r() * 0.3 ||
            !isFree(x, y, 7) ||
            !isFree(x, y - tall / 2, half) ||
            near(x, y, rw / 2 + 12)
          )
            continue;
          trees.push([x, y, s, sp]);
        }
      if (trees.length < 4) continue;
      g++;
      woods.push({ x: cx, y: cy, n: trees.length, rad });
      trees.sort((a, b) => a[1] - b[1]);
      for (const [x, y, s, sp] of trees) {
        items.push({ x, y, kind: 'tree' });
        const { half, tall } = reach(sp, s);
        occupy(x, y - tall / 2, Math.max(half, tall / 2));
      }
      // The forest floor hugs the trees: one shape under them, faint, so the ground between trees reads.
      const floor = `<g fill="${dk(L.base, 0.14)}" opacity=".35">${trees.map(([x, y, s]) => `<ellipse cx="${f1(x)}" cy="${f1(y - s * 0.2)}" rx="${f1(SP * 0.62)}" ry="${f1(ROW * 0.75)}"/>`).join('')}</g>`;
      out.push([cy, floor + trees.map(([x, y, s, sp]) => standingTree(sp, x, y, s, season)).join('')]);
    }
    return sorted(out);
  };
  const tree = (x: number, y: number, r: () => number, k = 1): string => {
    const s = (6 + r() * 3) * k;
    return L.trees === 'pine'
      ? snowPine(x, y, s)
      : roundTree(x, y, s, L.trees[Math.floor(r() * L.trees.length)] ?? '#4f7c40');
  };

  // The river: between two neighbouring rows inside the main lanes, winding away from the places.
  const lanes = inp.lanes.length >= 2 ? inp.lanes : [h * 0.3, h * 0.7];
  const top = Math.min(...(inp.main?.length ? inp.main : lanes)) - 1;
  const bottom = Math.max(...(inp.main?.length ? inp.main : lanes)) + 1;
  const gaps = lanes.slice(0, -1).flatMap((y, i) => (y >= top && (lanes[i + 1] ?? h) <= bottom ? [i] : []));
  const ok = gaps.length ? gaps : [0];
  // Spec 0118: with a mouth, the river runs in the band that holds it, in every act of the run.
  const mouth = inp.mouth;
  const held =
    mouth === undefined ? -1 : lanes.findIndex((y, i) => y < mouth && (lanes[i + 1] ?? -1) > mouth);
  const band =
    (held >= 0
      ? held
      : version === 'willow'
        ? ok[ok.length - 1]
        : ok[Math.floor(rng(S + 7)() * ok.length)]) ?? 0;
  const pinned = (x: number): boolean => held >= 0 && (x <= 0 || x >= w);
  const y0 = (lanes[band] ?? h * 0.3) + 26;
  const y1 = (lanes[band + 1] ?? h * 0.7) - 20;
  const rw = version === 'willow' ? 36 : 30;
  const pts: [number, number][] = [];
  for (let x = -30; x <= w + 30; x += 20) {
    if (pinned(x) && mouth !== undefined) {
      pts.push([x, mouth]);
      continue;
    }
    let best = (y0 + y1) / 2;
    let bd = -1e9;
    for (let y = y0; y <= y1; y += 5) {
      let d = 999;
      for (const o of around(x, y))
        if (Math.abs(o[0] - x) < 70) d = Math.min(d, Math.hypot(o[0] - x, o[1] - y) - o[2]);
      d -= Math.abs(y - (y0 + y1) / 2) * 0.15;
      if (d > bd) {
        bd = d;
        best = y;
      }
    }
    pts.push([x, best]);
  }
  for (let k = 0; k < 4; k++)
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1] as [number, number];
      const b = pts[i] as [number, number];
      const c = pts[i + 1] as [number, number];
      if (pinned(b[0])) continue;
      b[1] = (a[1] + b[1] * 2 + c[1]) / 4;
    }
  const rd = smooth(pts);
  const near = (x: number, y: number, d: number): boolean => Math.abs(y - yAt(pts, x)) < d;

  // Bridges where a road crosses the river.
  let bridges = '';
  for (const r of roads) {
    let prev: number | null = null;
    for (let t = 0; t <= 1.0001; t += 0.02) {
      const q = onRoad(r.a, r.b, t);
      const s = Math.sign(q.y - yAt(pts, q.x));
      if (prev !== null && s !== prev && t > 0.05 && t < 0.95) {
        const q2 = onRoad(r.a, r.b, t + 0.01);
        bridges += bridge(q, (Math.atan2(q2.y - q.y, q2.x - q.x) * 180) / Math.PI);
        break;
      }
      prev = s;
    }
  }

  // Landmarks (spec 0075), placed before the scatter so fields, groves and houses fill round them.
  const taken: [number, number, number][] = [];
  const occupy = (x: number, y: number, r: number): void => {
    taken.push([x, y, r]);
    const k = cellOf(x, y);
    grid.set(k, [...(grid.get(k) ?? []), [x, y, r]]);
  };
  const rL = rng(S + 500);
  /** An ellipse of free ground: inside the box, off places, roads and the river, at two rings and the centre. */
  const fits = (x: number, y: number, rx: number, ry: number, m: number): boolean => {
    // Clear of the border, the top bar (60 px) and the legend dock (the bottom 90 px).
    if (x < rx + 30 || x > w - rx - 30 || y < ry + 64 || y > h - ry - 96) return false;
    if (!isFree(x, y, m + 4) || near(x, y, rw / 2 + ry + m + 8)) return false;
    for (const f of [1, 0.55])
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const px = x + Math.cos(a) * rx * f;
        const py = y + Math.sin(a) * ry * f;
        if (!isFree(px, py, m) || near(px, py, rw / 2 + m + 8)) return false;
      }
    return true;
  };
  const spot = (rx: number, ry: number, m: number, tries = 500): Pt | null => {
    for (let i = 0; i < tries; i++) {
      const x = rL() * w;
      const y = rL() * h;
      if (fits(x, y, rx, ry, m)) return { x, y };
    }
    return null;
  };
  /** Takes an ellipse: circles along its long axis, each under the grid's reach. */
  const take = (x: number, y: number, rx: number, ry: number): void => {
    const r = Math.min(ry, 44);
    const n = Math.max(1, Math.ceil((rx - r) / (r * 0.7)));
    for (let i = -n; i <= n; i++) occupy(x + (i / n) * Math.max(0, rx - r), y, r + 4);
  };
  const pick = <T>(list: readonly T[], k: number): T => list[hash(S, k) % list.length] as T;
  let marks = '';
  let marksAir = '';
  /** Ground life that moves (spec 0088): drawn in the sky layer, under the places, so the land stays still. */
  let life = '';
  const labels: [number, number, string, number, boolean][] = [];
  /** Names a landmark at the first of its spots (below, above, then beside it) where the name lies on free ground. */
  const named = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    text: string,
    size: number,
    italic: boolean,
  ): void => {
    const half = labelWidth(text, size) / 2;
    const spots: [number, number][] = [
      [cx, cy + ry + size + 6],
      [cx, cy - ry - 8],
      [cx + rx + half + 10, cy + size * 0.35],
      [cx - rx - half - 10, cy + size * 0.35],
    ];
    for (const [x, y] of spots) {
      if (y < 76 || y > h - 96 || x - half < 30 || x + half > w - 30) continue;
      let ok = true;
      for (let u = -half; u <= half && ok; u += 8)
        for (const v of [-size * 0.7, -size * 0.2])
          if (!isFree(x + u, y + v, 2) || near(x + u, y + v, rw / 2 + 4)) ok = false;
      if (!ok) continue;
      labels.push([x, y, text, size, italic]);
      for (let u = -half; u <= half; u += 24) occupy(x + u, y - size * 0.35, 14);
      return;
    }
  };
  const roofs = [
    L.roof,
    L.ice ? '#e8eef2' : mix(L.roof, '#5d6e86', 0.6),
    L.ice ? '#f4f7f9' : mix(L.roof, '#7a4a2a', 0.5),
  ];
  // The lake: the largest that fits.
  for (const [rx, ry] of [
    [118, 46],
    [98, 40],
    [80, 34],
    [62, 28],
  ] as const) {
    const at = spot(rx, ry, 14);
    if (!at) continue;
    marks += lake(at.x, at.y, rx, ry, S % 7, season, L.water, L.edge, dk(L.base, 0.15), dk(L.tuft, 0.2));
    take(at.x, at.y, rx * 1.12, ry * 1.12);
    named(at.x, at.y, rx * 1.12, ry * 1.12, pick(NAMES.lake, 1), 16, true);
    break;
  }
  // A range of mountains, the largest that fits, named; peaks rise above the ellipse's centre line.
  const rM = rng(S + 610);
  for (const [rx, ry] of [
    [130, 46],
    [104, 40],
    [80, 34],
  ] as const) {
    const at = spot(rx, ry, 10);
    if (!at) continue;
    marks += mountains(at.x, at.y + ry * 0.3, rx, ry, season, rM);
    take(at.x, at.y, rx, ry);
    named(at.x, at.y, rx, ry, pick(NAMES.fells, 6), 15, false);
    break;
  }
  // Two towns round a church, and up to two hamlets.
  const towns = [pick(NAMES.town, 2), pick(NAMES.town, 3)];
  if (towns[1] === towns[0])
    towns[1] = NAMES.town[(NAMES.town.indexOf(towns[0] as never) + 3) % NAMES.town.length] ?? 'Wenlow';
  const ring: [number, number][] = [
    [-26, -6],
    [24, -10],
    [-14, 16],
    [20, 15],
    [-42, 10],
    [42, 6],
    [4, 28],
  ];
  const settle = (rad: number, n: number, chapel: boolean, name: string | null): boolean => {
    const at = spot(rad, rad * 0.7, 8);
    if (!at) return false;
    const parts: [number, string][] = [];
    if (chapel) parts.push([at.y, church(at.x - 4, at.y, 11, roofs[2] ?? L.roof)]);
    ring.slice(0, n).forEach(([dx, dy], i) => {
      const x = at.x + dx;
      const y = at.y + dy;
      if (!isFree(x, y, 6)) return;
      items.push({ x, y, kind: 'house' });
      parts.push([y, house(x, y, 8 + (i % 3), roofs[i % 3] ?? L.roof)]);
    });
    marks += sorted(parts);
    take(at.x, at.y, rad, rad * 0.7);
    if (name) named(at.x, at.y + 6, rad, rad * 0.7, name, 14, false);
    return true;
  };
  // The act's arena beside the boss (spec 0093): first, so it always finds room there.
  {
    const boss = places.reduce<(typeof places)[number] | null>((b, p) => (!b || p.r > b.r ? p : b), null);
    if (inp.arena && boss && boss.r > 40) {
      // Nearest first: above or below the boss, then further back along the road it ends.
      const offsets: [number, number][] = [];
      for (const d of [100, 130, 165, 200, 240, 280])
        for (const a of [-90, 90, -125, 125, -150, 150, 180, -165, 165, -60, 60])
          offsets.push([Math.cos((a * Math.PI) / 180) * d, Math.sin((a * Math.PI) / 180) * d]);
      for (const [dx, dy] of offsets) {
        const x = boss.x + dx;
        const y = boss.y + dy;
        const m = arenaMark(inp.arena, x, y, season);
        if (!m || !fits(x, y - m.ry, m.rx, m.ry, 2)) continue;
        marks += m.svg;
        take(x, y - m.ry, m.rx, m.ry);
        named(x, y - m.ry, m.rx, m.ry + 4, m.name, 12, true);
        break;
      }
    }
  }
  // A castle on a crag beside every siege node (spec 0097), after the arena, with a footpath to it.
  places
    .filter((p) => p.kind === 'siege')
    .forEach((p, i) => {
      // Nearest first, above or below before beside; round the whole node at each distance.
      const angles = [
        -90, 90, -70, -110, 70, 110, -50, -130, 50, 130, -30, -150, 30, 150, -10, -170, 10, 170,
      ];
      // The crowded round also tries the angles between, every 10 degrees.
      const fineAngles = [...angles, ...angles.map((a) => a + 10), 0, 180];
      // From 80 out, so the footpath to it shows; on a crowded map, a second round with a tighter margin
      // reaching further out.
      for (const margin of [2, 0])
        for (const d of margin
          ? [80, 92, 106, 122, 140, 165, 190, 220, 250]
          : [80, 100, 125, 150, 180, 210, 250, 290, 330])
          for (const a of margin ? angles : fineAngles) {
            const rad = (a * Math.PI) / 180;
            const x = p.x + Math.cos(rad) * d;
            const foot = p.y + Math.sin(rad) * d + CASTLE_RY;
            const cy = foot - CASTLE_RY;
            if (!fits(x, cy, CASTLE_RX, CASTLE_RY, margin)) continue;
            // The path runs from the node's edge to the crag's near side, bending round any place on the way;
            // it may cross a road (a junction), never a place.
            const ux = (x - p.x) / Math.hypot(x - p.x, cy - p.y);
            const uy = (cy - p.y) / Math.hypot(x - p.x, cy - p.y);
            const ax = p.x + ux * (p.r + 3);
            const ay = p.y + uy * (p.r + 3);
            const bx = x - ux * CASTLE_RX * 0.8;
            const by = cy - uy * CASTLE_RY * 0.8;
            const path: [number, number][] = [];
            for (let k = 0; k <= 16; k++) {
              let px = ax + ((bx - ax) * k) / 16;
              let py = ay + ((by - ay) * k) / 16;
              for (let round = 0; round < 4; round++)
                for (const q of places) {
                  // Off every other place by 10, and never back inside its own node.
                  const room = q === p ? q.r + 3 : q.r + 10;
                  const dq = Math.hypot(px - q.x, py - q.y);
                  if (dq < room) {
                    const f = room / Math.max(1, dq);
                    px = q.x + (px - q.x) * f;
                    py = q.y + (py - q.y) * f;
                  }
                }
              path.push([px, py]);
            }
            const clear = path.every(([px, py]) =>
              places.every((q) =>
                q === p ? Math.hypot(px - q.x, py - q.y) > q.r : Math.hypot(px - q.x, py - q.y) > q.r + 6,
              ),
            );
            if (!clear) continue;
            const m = castleMark(
              x,
              foot,
              season,
              NAMES.castle[(hash(S, 40) + i) % NAMES.castle.length] ?? 'Ravenhold',
            );
            marks += castleSpur(smooth(path)) + m.svg;
            take(x, cy, m.rx, m.ry);
            for (let k = 3; k < path.length - 2; k += 3) occupy(path[k]?.[0] ?? ax, path[k]?.[1] ?? ay, 6);
            named(x, cy, m.rx, m.ry + 4, m.name, 12, true);
            return;
          }
    });
  settle(48, 7, true, towns[0] ?? null);
  settle(44, 5, true, towns[1] ?? null);
  // The wizard's tower: its foot at the spot, its roof 75 px above.
  {
    const at = spot(18, 40, 6);
    if (at) {
      const y = at.y + 32;
      marks += tower(at.x, y, season);
      marksAir += orb(at.x, y);
      take(at.x, at.y, 18, 40);
      named(at.x, at.y - 8, 18, 44, pick(NAMES.tower, 4), 12, false);
    }
  }
  // The windmill and the standing stones.
  {
    const at = spot(16, 26, 6);
    if (at) {
      const y = at.y + 18;
      marks += windmill(at.x, y, L.ice ? '#f4f7fa' : mix(L.roof, '#5a3d1e', 0.4));
      marksAir += sails(at.x, y, L.ice);
      take(at.x, at.y, 22, 30);
    }
    const st = spot(24, 14, 6);
    if (st) {
      marks += stones(st.x, st.y, season);
      take(st.x, st.y, 24, 14);
    }
  }
  settle(26, 3, false, null);
  settle(26, 3, false, null);
  // Rolling hills: small knots of two or three.
  for (let i = 0; i < 4; i++) {
    const at = spot(34, 16, 4, 200);
    if (!at) continue;
    const k = 2 + Math.floor(rM() * 2);
    const parts: [number, string][] = [];
    for (let j = 0; j < k; j++) {
      const hx = at.x + (j - (k - 1) / 2) * 20 + (rM() - 0.5) * 6;
      const hy = at.y + 6 + (j % 2) * 7;
      parts.push([hy, hill(hx, hy, 16 + rM() * 10, season)]);
    }
    marks += sorted(parts);
    take(at.x, at.y, 34, 16);
  }
  // Pastures with herds, and orchards.
  const grass = L.ice ? '#eef3f6' : lt(L.base, 0.12);
  for (let i = 0; i < 3; i++) {
    const pw = 70 + rL() * 34;
    const ph = 34 + rL() * 12;
    const at = spot(pw / 2 + 4, ph / 2 + 4, 6, 300);
    if (!at) continue;
    const a = rL() * 16 - 8;
    const n = L.ice ? 2 : pw > 90 ? 5 : 4;
    const rH = rng(S + 1300 + i);
    const gap = pw / (n + 0.6);
    for (let j = 0; j < n; j++) {
      const bx = at.x + (j - (n - 1) / 2) * gap;
      const by = at.y + (rL() - 0.5) * ph * 0.4;
      // The land's own draws stay as they were (brown, then facing), so the fields placed after keep their spots.
      const brown = rL() > 0.7;
      const left = rL() > 0.5;
      const body = grazer(j % 3 === 2 ? 'sheep' : 'cow', brown, left);
      // Spec 0088: each beast ambles a little way along the pasture and back, grazing as it goes.
      const step = gap * (0.35 + rH() * 0.25) * (left ? -1 : 1);
      life += wander(bx, by, step, 26 + rH() * 20, rH() * 40, body);
    }
    marks += pasture(at.x, at.y, pw, ph, a, grass, L.ice);
    items.push({ x: at.x, y: at.y, kind: 'field', w: pw, h: ph, ang: a });
    take(at.x, at.y, pw / 2 + 4, ph / 2 + 4);
  }
  const leaf = L.trees === 'pine' ? '#5d9141' : (L.trees[0] ?? '#5d9141');
  for (let i = 0; i < 2; i++) {
    const at = spot(26, 16, 6, 300);
    if (!at) continue;
    const parts: [number, string][] = [];
    for (let u = -1; u <= 1; u++)
      for (const v of [-1, 1]) {
        const x = at.x + u * 16;
        const y = at.y + v * 8 + 4;
        if (!isFree(x, y, 4)) continue;
        items.push({ x, y, kind: 'tree' });
        parts.push([y, fruitTree(x, y, season, leaf)]);
      }
    marks += sorted(parts);
    take(at.x, at.y, 26, 16);
  }

  // The land.
  // Fields as seen from above (spec 0075): blocks of long parcels that share their edges, each block
  // running its own way, laid on free ground (off places, roads, the river and the landmarks).
  const rF = rng(S + 71);
  const kv = season === 'winter' ? 0.04 : 0.1;
  const crops = CROPS[season].map((c) => mix(c, VELLUM, kv));
  const G = 210;
  const blocks: { x: number; y: number; a: number; sw: number; len: number; skip: boolean; tint: number }[] =
    [];
  const turn0 = rF() * 30 - 15;
  for (let gy = 0; gy * G < h + G / 2; gy++)
    for (let gx = 0; gx * G < w + G / 2; gx++)
      blocks.push({
        x: (gx + 0.2 + rF() * 0.6) * G,
        y: (gy + 0.2 + rF() * 0.6) * G * 0.8,
        a: turn0 + (rF() - 0.5) * 50 + (rF() < 0.35 ? 90 : 0),
        sw: 16 + rF() * 14,
        len: 50 + rF() * 90,
        skip: rF() < 0.22,
        tint: Math.floor(rF() * crops.length),
      });
  const owner = (x: number, y: number): number => {
    let best = 0;
    let bd = Infinity;
    blocks.forEach((b, i) => {
      const d = (b.x - x) ** 2 + ((b.y - y) / 0.8) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  };
  // The patchwork runs under the roads like farmland seen from the air; it keeps off the places, the
  // river and the landmarks. Every parcel reaches the battle land, which lays its roads over them as the
  // map does (spec 0077).
  const marksOnly = taken.slice();
  const clear = (x: number, y: number): boolean =>
    places.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 > (p.r + 6) ** 2) &&
    marksOnly.every(([px, py, r]) => (px - x) ** 2 + (py - y) ** 2 > (r + 2) ** 2);
  let fieldsOut = '';
  let rowDefs = '';
  const gap = 0.9;
  blocks.forEach((b, bi) => {
    if (b.skip) return;
    const ca = Math.cos((b.a * Math.PI) / 180);
    const sa = Math.sin((b.a * Math.PI) / 180);
    const at = (u: number, v: number): [number, number] => [b.x + u * ca - v * sa, b.y + u * sa + v * ca];
    const ok = (u0: number, u1: number, v0: number, v1: number): boolean => {
      for (let u = u0; u <= u1 + 0.01; u += Math.min(12, (u1 - u0) / 2))
        for (const v of [v0, (v0 + v1) / 2, v1]) {
          const [x, y] = at(u, v);
          if (x < 16 || x > w - 16 || y < 16 || y > h - 16) return false;
          if (owner(x, y) !== bi || !clear(x, y) || near(x, y, rw / 2 + 6)) return false;
        }
      return true;
    };
    const R = G * 0.95;
    let rows = false;
    let prevCrop = -1;
    const parcel = (u0: number, u1: number, v0: number, v1: number): void => {
      let ci = rF() < 0.5 ? b.tint + Math.floor(rF() * 3) : Math.floor(rF() * crops.length);
      ci %= crops.length;
      if (ci === prevCrop) ci = (ci + 1 + Math.floor(rF() * (crops.length - 1))) % crops.length;
      prevCrop = ci;
      const crop = crops[ci] ?? L.base;
      const corners = [
        at(u0 + gap, v0 + gap),
        at(u1 - gap, v0 + gap),
        at(u1 - gap, v1 - gap),
        at(u0 + gap, v1 - gap),
      ];
      const d = `M${corners.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}Z`;
      const edge = L.ice
        ? 'stroke="#a8b4bc" stroke-width=".8"'
        : `stroke="${INK}" stroke-opacity=".3" stroke-width=".6"`;
      fieldsOut += `<path d="${d}" fill="${crop}" ${edge}/>`;
      if (rF() < 0.75) {
        fieldsOut += `<path d="${d}" fill="url(#ml-r${bi})"/>`;
        rows = true;
      }
      const [cx, cy] = at((u0 + u1) / 2, (v0 + v1) / 2);
      if (rF() < 0.08) fieldsOut += haystack(cx, cy, season);
      items.push({ x: cx, y: cy, kind: 'field', w: u1 - u0 - gap * 2, h: v1 - v0 - gap * 2, ang: b.a });
      for (let u = u0 + (v1 - v0) / 2; u < u1; u += v1 - v0) {
        const [x, y] = at(u, (v0 + v1) / 2);
        occupy(x, y, (v1 - v0) / 2 + 2);
      }
    };
    const place = (u0: number, u1: number, v0: number, v1: number, depth: number): void => {
      if (u1 - u0 < 16) return;
      if (ok(u0, u1, v0, v1)) return parcel(u0, u1, v0, v1);
      if (depth >= 3) return;
      const mid = (u0 + u1) / 2;
      place(u0, mid, v0, v1, depth + 1);
      place(mid, u1, v0, v1, depth + 1);
    };
    for (let v = -R; v < R;) {
      const sw = b.sw * (0.7 + rF() * 0.7);
      for (let u = -R + rF() * 30; u < R;) {
        const len = b.len * (0.6 + rF() * 0.8);
        place(u, Math.min(R, u + len), v, v + sw, 0);
        u += len;
      }
      v += sw;
    }
    if (rows)
      rowDefs += `<pattern id="ml-r${bi}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(${f1(b.a)})"><rect width="5" height="1.3" fill="#1d1508" opacity="${L.ice ? 0.05 : 0.12}"/></pattern>`;
  });
  const fields = fieldsOut;
  const defs = `<defs>${rowDefs}<filter id="ml-blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter><filter id="ml-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 .25 0 0 0 0 .17 0 0 0 0 .08 0 0 0 -.9 .55"/></filter></defs>`;
  const clearing = `<g opacity=".3" filter="url(#ml-blur)">${roads.map((r) => `<path d="${roadD(r.a, r.b)}" fill="none" stroke="${L.clear}" stroke-width="24" stroke-linecap="round"/>`).join('')}${places.map((p) => `<circle cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(p.r + 14)}" fill="${L.clear}"/>`).join('')}</g>`;
  const river = `<path d="${rd}" fill="none" stroke="${L.edge}" stroke-width="${rw + 5}" stroke-linecap="round"/><path d="${rd}" fill="none" stroke="${L.water}" stroke-width="${rw}" stroke-linecap="round"/><path d="${rd}" fill="none" stroke="${lt(L.water, 0.35)}" stroke-width="${f1(rw * 0.35)}" stroke-linecap="round" opacity=".55"/>`;
  const reeds = L.ice
    ? `<path d="${rd}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="2 34" opacity=".8"/>`
    : pts
        .filter((_, i) => i % 3 === 0)
        .map(
          (p, i) =>
            `<path d="M${f1(p[0])} ${f1(p[1] - rw / 2 - 4)}q2 -8 4 0M${f1(p[0] + 6)} ${f1(p[1] + rw / 2 + 4)}q2 -7 4 0" stroke="${L.tuft}" stroke-width="1.3" fill="none" opacity="${i % 2 ? 0.8 : 0.5}"/>`,
        )
        .join('');
  let banks = '';
  if (version === 'willow') {
    banks = pts
      .filter((_, i) => i % 4 === 2)
      .map((p, i) => {
        const y = p[1] + (i % 2 ? 1 : -1) * (rw / 2 + 14);
        if (!isFree(p[0], y, 16)) return '';
        const r = rng(S + 300 + i);
        items.push({ x: p[0] - 6, y: y + 2, kind: 'tree' }, { x: p[0] + 5, y: y - 2, kind: 'tree' });
        return tree(p[0] - 6, y + 2, r, 1.1) + tree(p[0] + 5, y - 2, r, 1.2);
      })
      .join('');
  }
  const trees = forests(72, Math.round((7 + (S % 3)) * area));
  const big = [...woods].sort((a, b) => b.n - a.n)[0];
  if (big && big.n >= 5) named(big.x, big.y, big.rad, big.rad * 0.7, pick(NAMES.wood, 5), 13, true);
  const houses = scatter(74, Math.round(14 * area), 14, (x, y, r) => {
    const isHouse = r() < 0.6;
    if (near(x, y, rw / 2 + 16)) return '';
    tag = { kind: isHouse ? 'house' : 'tuft' };
    return isHouse ? house(x, y, 8, L.roof) : tuft(x, y, 5, L.tuft);
  });

  // The mill: on a free stretch of bank, its wheel in the water (drawn in the air layer).
  let mill = '';
  let wheel = '';
  if (version === 'mill') {
    for (let i = Math.floor(pts.length * 0.3); i < pts.length - 2; i++) {
      const [x, y] = pts[i] as [number, number];
      const hy = y - 34;
      if (isFree(x, hy, 24) && isFree(x + 16, y - 8, 12)) {
        mill = `${house(x, hy, 16, L.ice ? '#e8eef2' : '#7a4f2a')}<rect x="${f1(x + 4)}" y="${f1(hy - 24)}" width="5" height="10" fill="#6b4a2a"/>`;
        wheel = `<g transform="translate(${f1(x + 17)},${f1(y - 10)})"><g class="ml-wheel${L.ice ? ' still' : ''}"><circle r="12" fill="none" stroke="#5a3d1e" stroke-width="2.5"/>${[0, 45, 90, 135].map((a) => `<path d="M-12 0H12" stroke="#5a3d1e" stroke-width="2" transform="rotate(${a})"/>`).join('')}<circle r="2.5" fill="#3a2a18"/></g></g>`;
        items.push({ x, y: hy, kind: 'mill' });
        break;
      }
    }
  }

  // The season's light (that version only).
  let light = '';
  let glint = '';
  if (version === 'light') {
    const Lt = LIGHTS[season];
    light = `<defs><linearGradient id="ml-light" x1="0" y1="0" x2="1" y2="1">${Lt.stops.map(([c, o], i) => `<stop offset="${i / 2}" stop-color="${c}" stop-opacity="${o}"/>`).join('')}</linearGradient><radialGradient id="ml-mist"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#ml-light)"/>`;
    if (Lt.glint)
      glint = `<path class="${L.ice ? '' : 'ml-flow'}" d="${rd}" fill="none" stroke="${Lt.glint}" stroke-width="2.4" stroke-dasharray="3 40" opacity=".8"/>`;
    if (Lt.mist)
      glint += `<g class="ml-mist">${pts
        .filter((_, i) => i % 6 === 0)
        .map((p) => `<ellipse cx="${f1(p[0] - 80)}" cy="${f1(p[1])}" rx="110" ry="34" fill="url(#ml-mist)"/>`)
        .join('')}</g>`;
  }

  const land =
    defs +
    `<rect width="${w}" height="${h}" fill="${L.base}"/>${fields}<rect width="${w}" height="${h}" filter="url(#ml-grain)" opacity=".35"/>${fibres(w, h)}${clearing}${river}${reeds}${banks}${marks}${houses}${mill}${labels.map((l) => label(...l)).join('')}${light}${border(w, h)}`;

  // Spec 0088: wildlife on the open ground, carts on the roads and ducks on the river.
  const rW = rng(S + 1210);
  const free = (m: number): Pt | null => {
    for (let i = 0; i < 300; i++) {
      const x = 60 + rW() * (w - 120);
      const y = 80 + rW() * (h - 190);
      if (isFree(x, y, m) && !near(x, y, rw / 2 + 14)) return { x, y };
    }
    return null;
  };
  const sign = (): number => (rW() > 0.5 ? 1 : -1);
  for (let i = 0, n = Math.round(5 * area) + 3; i < n; i++) {
    const at = free(14);
    if (!at) continue;
    const d = sign();
    life += wander(
      at.x,
      at.y,
      d * (14 + rW() * 14),
      9 + rW() * 6,
      rW() * 15,
      `<g transform="scale(${d} 1)">${rabbit(L.ice)}</g>`,
      'hop',
    );
  }
  for (const wd of woods.slice(0, Math.round(2 * area) + 1)) {
    const d = sign();
    const x = wd.x + d * (wd.rad + 14);
    const y = wd.y + wd.rad * 0.4;
    if (!isFree(x, y, 10) || near(x, y, rw / 2 + 14)) continue;
    life += wander(
      x,
      y,
      -d * (20 + rW() * 16),
      30 + rW() * 16,
      rW() * 40,
      `<g transform="scale(${-d} 1)">${deer(L.ice)}</g>`,
    );
  }
  {
    const at = free(30);
    if (at) {
      const d = sign();
      life += wander(
        at.x,
        at.y,
        d * (50 + rW() * 40),
        22 + rW() * 8,
        rW() * 30,
        `<g transform="scale(${d} 1)">${fox()}</g>`,
        'trot',
      );
    }
  }
  if (!L.ice && pts.length >= 4) {
    const path = smooth(pts);
    for (let i = 0; i < 3; i++)
      life += `<g class="ml-duck" style="offset-path:path('${path}');animation-delay:-${f1(i * 1.6 + rW() * 60)}s"><g transform="translate(${i * 9} ${(i % 2) * 3 - 3})">${duck()}</g></g>`;
  }
  const longRoads = roads
    .map((r) => ({ ...r, len: roadLength(r.a, r.b) }))
    .filter((r) => r.len > 150)
    .sort((p, q) => hash(S, Math.round(p.a.x + p.b.y)) - hash(S, Math.round(q.a.x + q.b.y)));
  let carts = '';
  for (const r of longRoads.slice(0, Math.round(3 * area) + 2)) {
    // A cart always goes right first, so it draws facing its way.
    const [a, b] = r.a.x <= r.b.x ? [r.a, r.b] : [r.b, r.a];
    carts += cartOnRoad(
      roadPath(a, b),
      r.len,
      44,
      36 + rW() * 24,
      rW() * 60,
      cart(CART_LOAD[season], rW() > 0.5),
    );
  }

  // The sky layer: flowing water, the bridges over it, and the ground life.
  const flow = L.ice
    ? ''
    : `<path class="ml-flow" d="${rd}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-dasharray="6 26" opacity=".55"/>`;
  const sky = flow + glint + bridges + life;
  // Spec 0088: clouds of many sizes, each with its shadow on the land below it; about one in three is a
  // darker rain cloud (snow in winter). Big clouds drift slower.
  const rC = rng(S + 940);
  const puffs =
    LIFE_DEFS +
    Array.from({ length: Math.max(4, Math.round(5 * Math.sqrt(area))) }, (_, i) => {
      const sz = 12 + rC() * 34;
      const cy = 40 + ((h - 220) * (i + rC() * 0.8)) / Math.max(4, Math.round(5 * Math.sqrt(area)));
      const rain = rC() < 0.34;
      const dur = 90 + sz * 2.4 + rC() * 30;
      return cloudWithShadow(cy, sz, rain, L.ice, dur, rC() * dur, rC);
    }).join('');

  // The air: birds, falling things, the barge and fish rings, the mill wheel.
  const air =
    wheel +
    marksAir +
    carts +
    puffs +
    water(season, pts, L.ice) +
    fall(season, w, S) +
    birds(season, w, h, S);

  return {
    season,
    version,
    land,
    woods: trees,
    sky,
    air,
    items,
    river: { pts: pts.map(([x, y]) => ({ x, y })), width: rw, frozen: L.ice },
  };
}

function water(season: Season, pts: readonly (readonly [number, number])[], ice: boolean): string {
  if (ice || pts.length < 4) return '';
  const rings = [0.2, 0.45, 0.7]
    .map((f, i) => {
      const q = pts[Math.floor(pts.length * f)] as readonly [number, number];
      return `<circle class="ml-ring" cx="${f1(q[0])}" cy="${f1(q[1])}" r="3" style="animation-delay:-${(i * 1.3).toFixed(1)}s"/>`;
    })
    .join('');
  const barge = `<g class="ml-barge" style="offset-path:path('${smooth(pts)}')"><path d="M-12 -4h24l-4 8h-16z" fill="#7a5a32" stroke="#3a2a18"/><path d="M0 -4v-14l9 10z" fill="#f1e6c8" stroke="#3a2a18" stroke-width=".8"/></g>`;
  return (season === 'autumn' || season === 'summer' || season === 'spring' ? barge : '') + rings;
}

function fall(season: Season, w: number, seed: number): string {
  if (season === 'summer') return '';
  const r = rng(seed + 900);
  const n = season === 'winter' ? Math.round(w / 26) : Math.round(w / 70);
  return Array.from({ length: n }, () => {
    const x = f1(r() * w);
    const style = `animation-delay:-${(r() * 14).toFixed(1)}s;animation-duration:${(10 + r() * 7).toFixed(1)}s`;
    if (season === 'spring')
      return `<ellipse class="ml-fall" cx="${x}" cy="-10" rx="3" ry="1.8" fill="#f2a9bd" style="${style}"/>`;
    if (season === 'autumn') {
      const c = ['#d07a2c', '#c4462a', '#e0a83a'][Math.floor(r() * 3)] ?? '#d07a2c';
      return `<path class="ml-fall" d="M${x} -10l4 -3l2 4z" fill="${c}" style="${style}"/>`;
    }
    return `<circle class="ml-fall" cx="${x}" cy="-10" r="${f1(1.2 + r() * 1.8)}" fill="#fff" stroke="rgba(90,110,130,.35)" stroke-width=".6" style="${style}"/>`;
  }).join('');
}

function flock(n: number, y: number, dur: number, delay: number, scale: number, col: string): string {
  const wings = Array.from({ length: n }, (_, i) => {
    const dx = -i * 14 * (i % 2 ? 1 : 0.7);
    const dy = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 9;
    return `<path class="ml-bird" style="animation-delay:${(i * 0.13).toFixed(2)}s" d="M${f1(dx - 7)} ${dy}Q${f1(dx - 3.5)} ${dy - 5} ${f1(dx)} ${dy}Q${f1(dx + 3.5)} ${dy - 5} ${f1(dx + 7)} ${dy}" stroke="${col}"/>`;
  }).join('');
  return `<g class="ml-flock" style="--fy:${f1(y)}px;animation-duration:${dur}s;animation-delay:${delay}s"><g transform="scale(${scale})">${wings}</g></g>`;
}

function birds(season: Season, w: number, h: number, seed: number): string {
  const y = (k: number): number => h * (0.12 + (hash(seed, k) % 30) / 100);
  if (season === 'autumn') return flock(9, y(1), 58, -18, 1.1, '#2a1f12');
  if (season === 'winter') return flock(4, y(2), 50, -24, 0.9, '#1d1d22');
  const hx = w * 0.25;
  const hy = y(4);
  const hawk =
    season === 'summer'
      ? `<g class="ml-hawk" style="transform-origin:${f1(hx)}px ${f1(hy)}px"><path transform="translate(${f1(hx + 50)} ${f1(hy)})" d="M-12 0Q-6 -6 0 0Q6 -6 12 0" fill="none" stroke="#2a1f12" stroke-width="1.8"/></g>`
      : '';
  return (
    flock(6, y(3), 48, -20, 0.9, '#2a1f12') +
    (season === 'spring' ? flock(4, y(5) + 120, 40, -6, 0.8, '#2a2a3a') : '') +
    hawk
  );
}
