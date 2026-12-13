/**
 * The map's layout and the land around a place (spec 0072). The act map lays its places out in its own
 * box (it follows the window) and draws the land around them (spec 0067). A fight reads that same land
 * around its place: the season, and the fields, trees, houses, mill, river and roads near it, turned into
 * board units on the same side of the board as on the map. Bosses and elites keep the act's arenas.
 */
import { useMemo } from 'react';
import { gameFrame } from './Stage';
import {
  actArena,
  actNodes,
  BOARD_H,
  BOARD_W,
  LANE_ROWS,
  type GameCtx,
  type MapNode,
  type RunState,
  type SiegeStage,
} from '../core';
import type { LandSpot, LandThing } from '../render3d/landSpot';
import type { Pt } from './mapRoads';
import { drawScenery, pickScene, riverGap, type Scenery, type SceneryInput } from './mapScenery';

/** The map's drawing box before it is measured (the whole window). */
export const W0 = 1920;
export const H0 = 1080;
const PAD_X = 80;
/** Room above the places for the margin status, and below them for the legend (spec 0062). */
const PAD_TOP = 112;
const PAD_BOTTOM = 230;

type MapGraph = RunState['map'];

/** Where a place stands in a map box of w × h (spec 0058): floors run left to right, lanes top to bottom. */
export function placeAt(n: MapNode, map: MapGraph | undefined, w: number, h: number): Pt {
  const colW = map ? (w - PAD_X * 2) / Math.max(1, map.floors - 1) : 0;
  const rowH = map ? (h - PAD_TOP - PAD_BOTTOM) / Math.max(1, map.columns - 1) : 0;
  return {
    // A detour (spec 0096) stands half a floor ahead of the place it leaves from.
    x: PAD_X + (n.floor - (map?.firstFloor ?? 1) + (n.type === 'detour' ? 0.5 : 0)) * colW,
    y:
      n.type === 'boss'
        ? (PAD_TOP + h - PAD_BOTTOM) / 2
        : PAD_TOP + n.col * rowH + (((n.floor * 7 + n.col * 3) % 5) - 2) * 6,
  };
}

/** What `drawScenery` needs for an act map drawn in a w × h box. */
export function sceneryInput(
  map: MapGraph,
  seed: number,
  act: number,
  w: number,
  h: number,
  /** The act's arena (spec 0093), drawn beside the boss; the fight's land reads the same drawing. */
  arena: string | null = null,
): SceneryInput {
  const at = (n: MapNode): Pt => placeAt(n, map, w, h);
  const all = actNodes(map);
  const byRow = new Map<number, number[]>();
  for (const n of all) {
    if (n.type === 'boss') continue;
    byRow.set(n.col, [...(byRow.get(n.col) ?? []), at(n).y]);
  }
  const rows = [...byRow.values()].map((ys) => ({
    y: ys.reduce((a, b) => a + b, 0) / ys.length,
    n: ys.length,
  }));
  const lanes = rows.map((r) => r.y).sort((a, b) => a - b);
  // The three main lanes run the whole act, so they hold the most places; the other rows are side branches.
  const main = [...rows]
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
    .map((r) => r.y);
  // Spec 0118: the river enters and leaves halfway between two rows of the main lanes, the same two in
  // every act of the run, so one act's river runs on into the next.
  const rowH = (h - PAD_TOP - PAD_BOTTOM) / Math.max(1, map.columns - 1);
  const gap = riverGap(seed, LANE_ROWS[0], LANE_ROWS[LANE_ROWS.length - 1] ?? LANE_ROWS[0]);
  const mouth = PAD_TOP + (gap + 0.5) * rowH;
  return {
    w,
    h,
    places: all.map((n) => ({ ...at(n), r: n.type === 'boss' ? 46 : 30, kind: n.type })),
    roads: all.flatMap((n) =>
      n.next.flatMap((c) => (map.nodes[c] ? [{ a: at(n), b: at(map.nodes[c]) }] : [])),
    ),
    lanes,
    main,
    seed,
    act,
    mouth,
    ...(arena ? { arena } : {}),
  };
}

/* The box the map was last drawn in: the battle draws the same land, so it must use the same size. */
const BOX_KEY = 'mw.mapBox';
let lastBox: { w: number; h: number } | null = null;

export function rememberMapBox(w: number, h: number): void {
  if (lastBox?.w === w && lastBox.h === h) return;
  lastBox = { w, h };
  try {
    sessionStorage.setItem(BOX_KEY, `${w}x${h}`);
  } catch {
    // Storage blocked: the box lasts until reload.
  }
}

export function mapBox(): { w: number; h: number } {
  if (lastBox) return lastBox;
  try {
    const m = /^(\d+)x(\d+)$/.exec(sessionStorage.getItem(BOX_KEY) ?? '');
    if (m) return (lastBox = { w: Number(m[1]), h: Number(m[2]) });
  } catch {
    // Fall through to the window.
  }
  if (typeof window !== 'undefined' && window.innerWidth > 0) {
    const f = gameFrame();
    return { w: f.w, h: f.h };
  }
  return { w: W0, h: H0 };
}

/**
 * Map pixels per board cell (spec 0077): one scale for every place and size, so the fields lie against
 * each other at their map size, as on the act map. A place's clearing on the map (its 30 pixel ring plus
 * the 6 the patchwork keeps off it) then lands just past the board's edge.
 */
const PX_PER_CELL = 6.5;
/** How far around a place the land reaches the battle, in map pixels: just past what the camera shows. */
export const LAND_REACH = 110;
/** The place's ring in map pixels: a road runs straight in to the board from there. */
const CLEAR_PX = 30;
/** Roads and the river keep their points out to here (board units), past what the camera shows. */
export const LAND_EDGE = 26;

/** A map offset from the place in board units: map right is the board's right, map up is behind it. */
export function toBoard(dx: number, dy: number): { x: number; z: number } {
  return { x: dx / PX_PER_CELL, z: dy / PX_PER_CELL };
}

/** How far a river runs on past its last map point, in board units: past the ground's edge, out of view. */
const RUN_ON = 14;

/** A line with both ends carried on straight, the way they were going, by `RUN_ON`: a river never stops. */
function runOn(pts: [number, number][]): [number, number][] {
  if (pts.length < 2) return pts;
  const on = (a: [number, number], b: [number, number]): [number, number] => {
    const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    return [a[0] + ((a[0] - b[0]) / l) * RUN_ON, a[1] + ((a[1] - b[1]) / l) * RUN_ON];
  };
  const [a, b] = pts as [[number, number], [number, number]];
  const z = pts[pts.length - 1] as [number, number];
  const y = pts[pts.length - 2] as [number, number];
  return [on(a, b), ...pts, on(z, y)];
}

/** Whether a board point is within the land the battle lays (`LAND_EDGE`). */
const inLand = (b: { x: number; z: number }): boolean => Math.max(Math.abs(b.x), Math.abs(b.z)) < LAND_EDGE;

/** A line of map points near the place, cut to the stretch within the battle's land, in board units. */
function lineNear(pts: readonly Pt[], at: Pt): [number, number][] {
  const out: [number, number][] = [];
  for (const p of pts) {
    const b = toBoard(p.x - at.x, p.y - at.y);
    if (inLand(b)) out.push([b.x, b.z]);
  }
  return out;
}

/** Points along a road, matching the map's level-ended curve (`roadPath`). */
function roadPoints(a: Pt, b: Pt): Pt[] {
  const dx = (b.x - a.x) * 0.5;
  const out: Pt[] = [];
  for (let t = 0; t <= 1.0001; t += 0.04) {
    const u = 1 - t;
    out.push({
      x: u * u * u * a.x + 3 * u * u * t * (a.x + dx) + 3 * u * t * t * (b.x - dx) + t * t * t * b.x,
      y: u * u * u * a.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t * t * t * b.y,
    });
  }
  return out;
}

/**
 * A road to the place in board units, ending at the board: the stretch inside the place's clearing is
 * dropped (it would fold onto the ring around the board), and the road runs straight in from there.
 */
function roadIn(pts: readonly Pt[], at: Pt): [number, number][] {
  const E = Math.max(BOARD_W, BOARD_H) / 2;
  // Ordered from far to near, so the end at the place comes last.
  const first = pts[0];
  const last = pts[pts.length - 1];
  const ordered =
    first && last && Math.hypot(first.x - at.x, first.y - at.y) < Math.hypot(last.x - at.x, last.y - at.y)
      ? [...pts].reverse()
      : [...pts];
  const out: [number, number][] = [];
  for (const p of ordered) {
    const d = Math.hypot(p.x - at.x, p.y - at.y);
    if (d < CLEAR_PX + 10) continue;
    const b = toBoard(p.x - at.x, p.y - at.y);
    if (inLand(b)) out.push([b.x, b.z]);
  }
  // The far end runs on, the way it was going, out past the camera's view: a road never stops in the grass.
  const [far, next] = out;
  if (far && next) {
    const dx = far[0] - next[0];
    const dz = far[1] - next[1];
    const l = Math.hypot(dx, dz) || 1;
    let t = 0;
    const at = (k: number): [number, number] => [far[0] + (dx / l) * k, far[1] + (dz / l) * k];
    while (t < 60 && Math.max(...at(t).map(Math.abs)) < LAND_EDGE) t += 0.5;
    if (t > 0) out.unshift(at(t));
  }
  const end = out[out.length - 1];
  if (end) {
    // Straight in to the board's edge, the way it was heading to the place.
    const k = E / Math.max(Math.abs(end[0]), Math.abs(end[1]));
    out.push([end[0] * k, end[1] * k]);
  }
  return out;
}

/** The land around a place of an already drawn map: what the battle board stands in. */
export function spotFrom(scene: Scenery, input: SceneryInput, at: Pt): LandSpot {
  const things: LandThing[] = [];
  for (const it of scene.items) {
    if (Math.hypot(it.x - at.x, it.y - at.y) > LAND_REACH) continue;
    const b = toBoard(it.x - at.x, it.y - at.y);
    const t: LandThing = { kind: it.kind, x: b.x, z: b.z };
    if (it.kind === 'field' && it.w !== undefined && it.h !== undefined) {
      things.push({ ...t, w: it.w / PX_PER_CELL, d: it.h / PX_PER_CELL, ang: it.ang ?? 0 });
    } else things.push(t);
  }
  const river = runOn(lineNear(scene.river.pts, at));
  const touches = (r: { a: Pt; b: Pt }): boolean =>
    Math.hypot(r.a.x - at.x, r.a.y - at.y) < 2 || Math.hypot(r.b.x - at.x, r.b.y - at.y) < 2;
  // A road to the next place reaches past the camera's view at this zoom.
  const roads = input.roads
    .filter(touches)
    .map((r) => roadIn(roadPoints(r.a, r.b), at))
    .filter((l) => l.length >= 2);
  return {
    season: scene.season,
    things,
    ...(river.length >= 2
      ? { river: { pts: river, width: scene.river.width / PX_PER_CELL, frozen: scene.river.frozen } }
      : {}),
    roads,
  };
}

/** The land around a run's place, drawn as the map was last drawn; just the season for a place off the map. */
export function landAround(
  run: Pick<RunState, 'map' | 'seed' | 'act'>,
  node: string,
  arena: string | null = null,
): LandSpot {
  const { w, h } = mapBox();
  const input = sceneryInput(run.map, run.seed, run.act, w, h, arena);
  const n = run.map.nodes[node];
  if (!n || n.site) return { season: pickScene(run.seed, run.act).season, things: [], roads: [] };
  return spotFrom(drawScenery(input), input, placeAt(n, run.map, w, h));
}

/** Which arena a fight shows: bosses and elites keep the act's arena, every other fight its land. */
export interface FightArena {
  readonly theme: string | null;
  readonly land?: LandSpot;
  /** A siege wall's ladder columns (spec 0104): the castle draws one at each. */
  readonly ladders?: readonly number[];
}

/** Each siege fight's arena (spec 0104): the wall, the courtyard inside it, the keep's great hall. */
export const SIEGE_ARENAS: Record<SiegeStage, string> = {
  wall: 'siege_rampart',
  courtyard: 'siege_courtyard',
  keep: 'siege_keep',
};

export function fightArena(
  ctx: GameCtx,
  run: Pick<RunState, 'map' | 'seed' | 'act'>,
  node: string | undefined,
  stage: SiegeStage = 'wall',
): FightArena {
  const type = node ? run.map.nodes[node]?.type : undefined;
  const arena = actArena(ctx, run.seed, run.act);
  if (type === 'boss' || type === 'elite') return { theme: arena };
  const land = node
    ? landAround(run, node, arena)
    : { season: pickScene(run.seed, run.act).season, things: [], roads: [] };
  // A siege storms a castle: each of its fights has its own arena, in the season's land (spec 0104).
  if (type === 'siege') return { theme: SIEGE_ARENAS[stage], land };
  return { theme: `land_${land.season}`, land };
}

/** The node a run is at: the fight's place while preparing or fighting, else the last place visited. */
export function currentNode(run: Pick<RunState, 'phase' | 'path'>): string | undefined {
  return 'node' in run.phase ? run.phase.node : run.path[run.path.length - 1];
}

/**
 * The siege fight on show (spec 0104): a battle carries it in its input (an old replay's `siegeWave` is the
 * wall); while preparing it is the next fight. Undefined outside a siege.
 */
export function siegeStageOf(phase: RunState['phase']): SiegeStage | undefined {
  if (phase.kind === 'battle')
    return phase.input.siege?.stage ?? (phase.input.siegeWave ? 'wall' : undefined);
  if (phase.kind === 'prepare' && phase.siege) return phase.siege.fights[phase.siege.fight]?.stage ?? 'wall';
  return undefined;
}

/** The ladders a siege wall shows: the battle's own, else the config's (spec 0104). */
function laddersOf(ctx: GameCtx, phase: RunState['phase']): readonly number[] {
  return (
    (phase.kind === 'battle' ? phase.input.siege?.ladders : undefined) ?? ctx.config.places.siege.ladders
  );
}

/** `fightArena` for the run's current place, worked out once per place (the land takes a few ms). */
export function useFightArena(ctx: GameCtx, run: RunState | null | undefined): FightArena | null {
  const node = run ? currentNode(run) : undefined;
  const map = run?.map;
  const seed = run?.seed;
  const act = run?.act;
  const stage = run ? siegeStageOf(run.phase) : undefined;
  const ladderKey = run && stage === 'wall' ? laddersOf(ctx, run.phase).join(',') : '';
  return useMemo(() => {
    if (!map || seed === undefined || act === undefined) return null;
    const a = fightArena(ctx, { map, seed, act }, node, stage);
    return ladderKey && a.theme === SIEGE_ARENAS.wall
      ? { ...a, ladders: ladderKey.split(',').map(Number) }
      : a;
  }, [ctx, map, seed, act, node, stage, ladderKey]);
}
