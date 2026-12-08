/**
 * The map land around the board (spec 0072): the fields, trees, houses, mill, grass, river and roads near
 * a fight's place on the act map, laid around the board on the same side as on the map, in its season.
 * Code shapes only (no models), so a new place builds in a few milliseconds.
 *
 * The river never stops at the board: it bends around it (and the bench). Roads are laid as real roads
 * (verge, bed, wheel ruts, edge stones) and cross the river on plank bridges. Houses are timber framed
 * cottages; trees are lumpy broadleaves or tiered pines.
 */
import {
  BoxGeometry,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  TorusGeometry,
  SphereGeometry,
} from 'three';
import { hash, landHeight, type GroundKind } from './arenaGround';
import type { LandSeason, LandSpot, LandThing } from './landSpot';

type Ground = Exclude<GroundKind, 'flagstone'>;
type P = [number, number];

/** Each season's colours. */
interface SeasonLook {
  /** Fields: base and furrow. */
  readonly fields: readonly (readonly [string, string])[];
  /** Broadleaf crowns (light, shade), or pines only. */
  readonly trees: readonly (readonly [string, string])[] | 'pine';
  /** Blossom crowns, mixed in now and then (spring). */
  readonly blossom?: readonly [string, string];
  /** Roofs: tiles and thatch. */
  readonly roofs: readonly string[];
  readonly tuft: string;
  readonly water: string;
  /** Road: bed, ruts (no longer drawn, spec 0077), verge. */
  readonly road: readonly [string, string, string];
  /** Snow lies on roofs and pine tiers. */
  readonly snow: boolean;
}

/** The map's own colours (`mapScenery.ts` LOOKS), a touch deeper for the 3D light. */
const LOOKS: Record<LandSeason, SeasonLook> = {
  spring: {
    fields: [
      ['#a9c97e', '#93b866'],
      ['#c4d894', '#afc87c'],
      ['#9a7650', '#83613e'],
    ],
    trees: [
      ['#72a44e', '#55833a'],
      ['#82b25a', '#628f44'],
      ['#66974a', '#4a7636'],
    ],
    blossom: ['#e79ab3', '#c97890'],
    roofs: ['#a0442c', '#8e3c28', '#b8955a'],
    tuft: '#5f8f3a',
    water: '#5a9cbc',
    road: ['#b89a70', '#8f7450', '#8fa864'],
    snow: false,
  },
  summer: {
    fields: [
      ['#e0bf62', '#c49a40'],
      ['#9fb86e', '#87a258'],
      ['#ad8452', '#926a3c'],
    ],
    trees: [
      ['#4f7e40', '#3a6230'],
      ['#5d8a4a', '#456e38'],
      ['#44703a', '#33572c'],
    ],
    roofs: ['#a0442c', '#8e3c28', '#c4a060'],
    tuft: '#5f7f3a',
    water: '#5f98b2',
    road: ['#c4a878', '#9a7e56', '#a0a860'],
    snow: false,
  },
  autumn: {
    fields: [
      ['#d6b462', '#c09444'],
      ['#aca25e', '#958c4a'],
      ['#8c6036', '#734c2a'],
    ],
    trees: [
      ['#cc6a2c', '#a24e22'],
      ['#d9922e', '#b07222'],
      ['#b04a2a', '#8a3820'],
      ['#b8a040', '#94802e'],
    ],
    roofs: ['#8a3a24', '#7a3420', '#a88850'],
    tuft: '#8a6a2a',
    water: '#55899e',
    road: ['#a07e56', '#7a5e3e', '#a08a50'],
    snow: false,
  },
  winter: {
    // Snow over ploughed land: the dark rows of earth show through (spec 0077), in place of hedges.
    fields: [
      ['#f2f6f9', '#bdb7ac'],
      ['#ecf1f5', '#b3ada2'],
      ['#fbfcfd', '#c8c3b9'],
    ],
    trees: 'pine',
    roofs: ['#7a3a28', '#6a3424', '#8a6a48'],
    tuft: '#9aa8b0',
    water: '#b8d2de',
    road: ['#c4c8c8', '#8a8478', '#dfe6ea'],
    snow: true,
  },
};

const mats = new Map<string, MeshStandardMaterial>();
/** One material per colour and finish, shared by every land arena. */
function mat(color: string, roughness = 0.92, metalness = 0, flat = false): MeshStandardMaterial {
  const k = `${color}/${roughness}/${metalness}/${flat}`;
  let m = mats.get(k);
  if (!m) {
    m = new MeshStandardMaterial({ color, roughness, metalness, flatShading: flat });
    mats.set(k, m);
  }
  return m;
}

const BOX = new BoxGeometry(1, 1, 1);
const TRUNK = new CylinderGeometry(0.07, 0.12, 1, 7);
const BRANCH = new CylinderGeometry(0.03, 0.05, 1, 5);
const BLOB = new IcosahedronGeometry(1, 1);
const TIER = new ConeGeometry(1, 1, 9);
const STONE = new DodecahedronGeometry(1, 0);
const BALL = new SphereGeometry(1, 10, 8);
const BLADE = new ConeGeometry(0.035, 1, 4);
const WHEEL = new TorusGeometry(0.55, 0.06, 6, 18);
/** A gable prism: a triangle (base 1, height 1, apex up) run 1 along x, centred. */
const GABLE = (() => {
  const s = new Shape();
  s.moveTo(-0.5, 0);
  s.lineTo(0.5, 0);
  s.lineTo(0, 1);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  // The triangle lies across z (the house's depth), the run along x.
  g.rotateY(Math.PI / 2);
  return g;
})();

/** The river meadow (spec 0077): this many cells of grass along each bank, with no fields or buildings. */
export const MEADOW = 2.5;
/** The farmstead keeps at least this far from the river's bank. */
export const FARM_DRY = 6;
/** How far a road stands above the land, so it lies over the fields it crosses. */
const ROAD_LIFT = 0.09;
/** The smallest side a field keeps once it has shrunk to fit. */
const FIELD_MIN = 2;

/**
 * What the prepare camera shows (spec 0077). It looks from azimuth 58° (BattleView3D's default orbit), so
 * on screen `across` = 0.53x - 0.85z runs left to right and `near` = 0.85x + 0.53z runs from the top (far)
 * to the bottom (near the camera). It frames the board tightly: the board's corners sit at about ±5.5 on
 * both, the screen's edges at about ±9 across, and the recruit cards cover what is farther than about -5.
 */
const across = (x: number, z: number): number => 0.53 * x - 0.85 * z;
const near = (x: number, z: number): number => 0.85 * x + 0.53 * z;
/** The land on screen, give or take an edge. */
const inView = (x: number, z: number): boolean =>
  Math.abs(across(x, z)) < 13.5 && near(x, z) > -7 && near(x, z) < 7;
/** Where a building's middle stands so most of it shows: beside the board, clear of the cards. */
const onScreen = (x: number, z: number): boolean =>
  Math.abs(across(x, z)) > 6.5 && Math.abs(across(x, z)) < 9 && near(x, z) > -4 && near(x, z) < 4;
/** The farmstead's size against a cottage's: the camera shows little land round the board. */
const FARM_SCALE = 0.8;

/** True where a point is on the board or within `m` of its edge. */
const onBoard = (x: number, z: number, E: number, m: number, back = 0): boolean =>
  Math.abs(x) < E + m && z < E + m && z > -(E + back + m);
/** The strip in front of the board the camera looks across: nothing tall stands there. */
const inFront = (x: number, z: number, E: number): boolean => z > E - 1.5 && Math.abs(x) < E + 4;

/**
 * Lays the spot's land into `group`. `E` is the board's half extent; `ground` the land it stands on, so
 * every piece sits on the land's height.
 */
/** A point of the land as x, height, z. */
export type LandPoint = readonly [number, number, number];

/**
 * What the land hands the arena's life (spec 0077, living land spec 0088): open water where fish jump and ducks
 * paddle, grass where animals graze and hop, the roads carts travel, and the land's height.
 */
export interface LandLife {
  /** Open water where fish jump: x, water level, z. */
  readonly water: readonly LandPoint[];
  /** The land's height at a point (the board's top on the board). */
  readonly height: (x: number, z: number) => number;
  /** Open river runs (centre line, water level) clear of the board and bridges, for ducks; none frozen. */
  readonly river: readonly (readonly LandPoint[])[];
  /** Grass pastures by the fields, as centre x, z and radius: the whole disc is clear grass in view. */
  readonly pastures: readonly (readonly [number, number, number])[];
  /** Single spots of clear grass in view, for small things (rabbits, a fox). */
  readonly grass: readonly (readonly [number, number])[];
  /** Tree trunks in view, for deer at the tree line. */
  readonly trees: readonly (readonly [number, number])[];
  /** Road stretches (centre line on the road's top) well off the board and bench, for carts. */
  readonly roads: readonly (readonly LandPoint[])[];
}

/** The land's height, with the board's top over the board (`buildCells` lays it at 0.06). */
export const landHeightAt =
  (ground: Ground, E: number) =>
  (x: number, z: number): number =>
    Math.abs(x) <= E && Math.abs(z) <= E ? 0.06 : landHeight(ground, x, z, E);

/** A land arena with no place given: just its ground, nothing for the life to keep to. */
export function bareLand(ground: Ground, E: number): LandLife {
  return {
    water: [],
    height: landHeightAt(ground, E),
    river: [],
    pastures: [],
    grass: [],
    trees: [],
    roads: [],
  };
}

export function layLand(group: Group, spot: LandSpot, ground: Ground, E: number, back = 0): LandLife {
  const L = LOOKS[spot.season];
  const y = (x: number, z: number): number => landHeight(ground, x, z, E);
  const add = (
    geo: BufferGeometry,
    m: MeshStandardMaterial,
    x: number,
    yy: number,
    z: number,
    cast = true,
    into: Group = group,
  ): Mesh => {
    const mesh = new Mesh(geo, m);
    mesh.position.set(x, yy, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    into.add(mesh);
    return mesh;
  };

  // The river: rounded, filled in, and taken around the board and bench, never cut.
  let river: P[] = [];
  let riverW = 0;
  /** The water's level along the river, point by point. */
  let riverLevel: number[] = [];
  if (spot.river) {
    const w = Math.max(1.4, spot.river.width);
    riverW = w;
    const water = spot.river.frozen ? mat(L.water, 0.3, 0.05) : mat(L.water, 0.12, 0.2);
    // A strip of grass between the bank and the board or bench.
    // Room between the bank and the board or bench for a road that goes round the bench.
    river = aroundBoard(densify(round(spot.river.pts)), E, (w + 0.5) / 2 + 2.4, back);
    if (river.length >= 2) {
      // Water lies level across the river and never tilts with the land (spec 0077): its level at each
      // point is the highest ground under its width there, the highest over a few points either side, so
      // no bump of land shows through it and it does not twist into stripes of light and shade.
      const half = (w + 0.5) / 2;
      const ground = river.map((p, i) => {
        const prev = river[Math.max(0, i - 1)] as P;
        const next = river[Math.min(river.length - 1, i + 1)] as P;
        const l = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
        const nx = (-(next[1] - prev[1]) / l) * half;
        const nz = ((next[0] - prev[0]) / l) * half;
        return Math.max(y(p[0], p[1]), y(p[0] + nx, p[1] + nz), y(p[0] - nx, p[1] - nz));
      });
      riverLevel = ground.map((_, i) => Math.max(...ground.slice(Math.max(0, i - 3), i + 4)));
      const bank = ribbon(
        river,
        w + 0.5,
        (_x, _z, i) => (riverLevel[i] ?? 0) + 0.012,
        mat(spot.river.frozen ? '#8fa8b8' : '#6b5a3e'),
        true,
      );
      const flow = ribbon(river, w, (_x, _z, i) => (riverLevel[i] ?? 0) + 0.03, water, true);
      for (const m of [bank, flow]) {
        (m.userData as { river?: boolean }).river = true;
        group.add(m);
      }
    }
  }
  const wet = (x: number, z: number): boolean => river.length > 1 && distTo(river, x, z) < riverW / 2 + 0.3;
  /** Within `m` of the river's bank. */
  const byWater = (x: number, z: number, m: number): boolean =>
    river.length > 1 && distTo(river, x, z) < riverW / 2 + m;

  const roadLines = spot.roads.map((road) => toBoardEdge(densify(round(road)), E, back));
  /** Trunks and walls (x, z, radius): animals keep off them. */
  const solids: [number, number, number][] = [];
  /** The road stretches laid, for the carts. */
  const roadPieces: P[][] = [];
  /** Within `m` of a road's middle. */
  const nearRoad = (x: number, z: number, m: number): boolean =>
    roadLines.some((l) => l.length > 1 && distTo(l, x, z) < m);
  /** The river's direction at its point nearest (x, z). */
  const riverDir = (x: number, z: number): P => {
    let best = Infinity;
    let dir: P = [1, 0];
    for (let k = 1; k < river.length; k++) {
      const a = river[k - 1] as P;
      const b = river[k] as P;
      const d = distTo([a, b], x, z);
      if (d < best) {
        best = d;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      }
    }
    return dir;
  };
  const dist = (a: P, b: P): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const line of roadLines) {
    // A road ends at the board (the bench just stands on it). Where it meets the river, a bridge goes
    // straight across the water at the crossing, and the road bends in to meet both of its ends.
    const pieces: P[][] = [];
    let cur: P[] = [];
    const flush = (): void => {
      if (cur.length >= 2) pieces.push(cur);
      cur = [];
    };
    let i = 0;
    while (i < line.length) {
      const p = line[i] as P;
      if (onBoard(p[0], p[1], E, 0, back)) {
        flush();
        i++;
        continue;
      }
      if (!wet(p[0], p[1])) {
        cur.push(p);
        i++;
        continue;
      }
      let j = i;
      while (j < line.length && wet((line[j] as P)[0], (line[j] as P)[1])) j++;
      const before = line[i - 1];
      if (!before || j >= line.length) {
        // The road starts or ends in the water: it just stops at the bank.
        flush();
        i = j;
        continue;
      }
      let c = p;
      for (let k = i; k < j; k++) {
        const q = line[k] as P;
        if (distTo(river, q[0], q[1]) < distTo(river, c[0], c[1])) c = q;
      }
      const [rx, rz] = riverDir(c[0], c[1]);
      const h = riverW / 2 + 0.5;
      let a: P = [c[0] + rz * h, c[1] - rx * h];
      let b: P = [c[0] - rz * h, c[1] + rx * h];
      if (dist(a, before) > dist(b, before)) [a, b] = [b, a];
      while (cur.length > 0 && dist(cur[cur.length - 1] as P, c) < h + 0.3) cur.pop();
      cur.push(a);
      flush();
      if (!onBoard(a[0], a[1], E, 0.3, back) && !onBoard(b[0], b[1], E, 0.3, back)) bridge(a, b);
      cur = [b];
      i = j;
      while (i < line.length && dist(line[i] as P, c) < h + 0.3) i++;
    }
    flush();
    for (const r of pieces) {
      const d = densify(r);
      roadway(d);
      roadPieces.push(d);
    }
    // Where the road meets the board: a cobbled stretch up to the edge.
    const end = line[line.length - 1];
    const prev = line[line.length - 2];
    if (end && prev && onBoard(end[0], end[1], E, 0.1, back)) apron(end, prev);
  }

  /** The fields laid so far, and the farm's ground: no two overlap, and no tree stands in one. */
  const laid: Rect[] = [];
  /** The farm's ground: fields keep a hedge's width off it. */
  const lots: Rect[] = [];
  const inField = (px: number, pz: number, m: number): boolean =>
    laid.some((f) => inRect(px, pz, f, m)) || lots.some((f) => inRect(px, pz, f, m));
  /** Too close to the board, in front of it, or in the water: no building or tree stands there. */
  const keepOff = (x: number, z: number, m: number): boolean =>
    inFront(x, z, E) || onBoard(x, z, E, m, back) || wet(x, z);

  // The houses near the place become one farmstead by a road, well away from the water.
  const farm = farmSite(spot.things.filter((t) => t.kind === 'house'));
  if (farm) farmstead(farm);
  if (river.length > 1) riverbank();
  const kinds = (t: LandThing, i: number): [LandThing, number] => [t, i];
  const fields = spot.things
    .map(kinds)
    .filter(([t]) => t.kind === 'field')
    // The biggest first, so they keep their size and the small ones fit round them.
    .sort(([a], [b]) => (b.w ?? 0) * (b.d ?? 0) - (a.w ?? 0) * (a.d ?? 0));
  for (const [t, i] of fields) field(t, i);
  spot.things.forEach((t) => {
    const r = (k: number): number => hash(Math.round(t.x * 10), Math.round(t.z * 10), k);
    if (t.kind === 'field' || t.kind === 'house') return;
    if (t.kind === 'tuft') tuft(t.x, t.z, r);
    else if (inFront(t.x, t.z, E) || onBoard(t.x, t.z, E, t.kind === 'mill' ? 3 : 2.6, back)) return;
    else if (wet(t.x, t.z)) return;
    else if (t.kind === 'tree') {
      // A map tree stands for a few: a small knot of them around its point.
      const n = 2 + Math.floor(r(1) * 2);
      for (let k = 0; k < n; k++) {
        const a = r(10 + k) * Math.PI * 2;
        const d = k === 0 ? 0 : 0.7 + r(20 + k) * 0.6;
        const x = t.x + Math.cos(a) * d;
        const z = t.z + Math.sin(a) * d;
        // A crown spreads about a cell: keep its trunk that far off the board.
        if (keepOff(x, z, 2) || nearRoad(x, z, 0.9) || inField(x, z, 0.2)) continue;
        tree(x, z, 2 + r(30 + k) * 1.1, r(40 + k), r(50 + k));
      }
    } else if (!nearRoad(t.x, t.z, 1.6)) cottage(t.x, t.z, true, r);
  });

  /**
   * Where the farmstead stands: beside the road point nearest the houses, set back from it on the side away
   * from the board, dry, clear of the board and the strip in front, and in view. With no such road spot, at
   * the first house that is dry and clear. Its turn faces the road. None without houses.
   */
  function farmSite(houses: readonly LandThing[]): { x: number; z: number; turn: number } | null {
    if (!houses.length) return null;
    const cx = houses.reduce((a, h) => a + h.x, 0) / houses.length;
    const cz = houses.reduce((a, h) => a + h.z, 0) / houses.length;
    /** The farm's whole ground (yard, barn, stacks, orchard) is dry, clear and in view. */
    const fits = (x: number, z: number, turn: number): boolean => {
      const c = Math.cos(turn);
      const sn = Math.sin(turn);
      for (const u of [-3.6, 0, 4.4])
        for (const v of [-2, 1.3, 4.6]) {
          const px = x + (u * c - v * sn) * FARM_SCALE;
          const pz = z - (u * sn + v * c) * FARM_SCALE;
          if (keepOff(px, pz, 1.2) || byWater(px, pz, FARM_DRY - 2) || !inView(px, pz)) return false;
        }
      return onScreen(x, z) && !byWater(x, z, FARM_DRY) && !nearRoad(x, z, 2);
    };
    /** A spot near the screen's edge costs more: less of the farm shows. */
    const edgeCost = (x: number, z: number): number => 4 * Math.max(0, Math.abs(across(x, z)) - 6.5);
    let best: { x: number; z: number; turn: number } | null = null;
    let bestD = Infinity;
    for (const line of roadLines)
      for (let k = 1; k < line.length - 1; k++) {
        const a = line[k - 1] as P;
        const b = line[k + 1] as P;
        const p = line[k] as P;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        for (const side of [-1, 1]) {
          const nx = -uz * side;
          const nz = ux * side;
          const x = p[0] + nx * 3.2 * FARM_SCALE;
          const z = p[1] + nz * 3.2 * FARM_SCALE;
          // Its front (local +z) looks back at the road.
          const turn = Math.atan2(-nx, -nz);
          if (!fits(x, z, turn)) continue;
          const d = Math.hypot(x - cx, z - cz) + edgeCost(x, z);
          if (d < bestD) {
            bestD = d;
            best = { x, z, turn };
          }
        }
      }
    if (best) return best;
    // No road spot fits: the clear, dry spot in view nearest the houses, facing the board.
    for (let gx = -16; gx <= 16; gx += 1)
      for (let gz = -16; gz <= 8; gz += 1) {
        const turn = Math.atan2(-gx, -gz);
        if (!fits(gx, gz, turn)) continue;
        const d = Math.hypot(gx - cx, gz - cz) + edgeCost(gx, gz);
        if (d < bestD) {
          bestD = d;
          best = { x: gx, z: gz, turn };
        }
      }
    return best;
  }

  /**
   * A farmstead at `at`, facing the road: a cottage and a barn on a packed yard, a well, two haystacks, a
   * fence round the yard's back and sides, and a small orchard behind. Its ground counts as a field, so no
   * field or tree is laid over it.
   */
  function farmstead(at: { x: number; z: number; turn: number }): void {
    const c = Math.cos(at.turn);
    const sn = Math.sin(at.turn);
    /** A point of the farm's own frame (u along the road, v away from it) in the land. */
    const to = (u: number, v: number): P => [
      at.x + (u * c - v * sn) * FARM_SCALE,
      at.z - (u * sn + v * c) * FARM_SCALE,
    ];
    const r = (k: number): number => hash(Math.round(at.x * 10), Math.round(at.z * 10), k);
    const [ox, oz] = to(0, 1.3);
    lots.push({ x: ox, z: oz, w: 7.2 * FARM_SCALE, d: 6.4 * FARM_SCALE, turn: at.turn });
    const g = new Group();
    g.position.set(at.x, y(at.x, at.z), at.z);
    g.rotation.y = at.turn;
    g.scale.setScalar(FARM_SCALE);
    (g.userData as { farm?: boolean }).farm = true;
    group.add(g);
    // The local frame: +z faces the road, so "away from the road" is -z.
    const yard = add(BOX, mat(L.snow ? '#d9dcd8' : '#b39d72', 0.98), 0, 0.02, 0, false, g);
    yard.scale.set(5.2, 0.04, 3.4);
    const roof = mat(L.roofs[Math.floor(r(3) * L.roofs.length)] ?? '#a0442c', 0.95);
    const house = new Group();
    house.position.set(-1.3, 0, -0.6);
    g.add(house);
    block(house, 0, 0, 1.9, 1.3, 1.05, roof, false, r);
    // The barn: long, dark boarded, a big door on the yard.
    const barn = new Group();
    barn.position.set(1.5, 0, -0.9);
    barn.rotation.y = Math.PI / 2;
    g.add(barn);
    const boards = mat(L.snow ? '#6a5240' : '#6e4e32', 0.95);
    add(BOX, mat('#8f8a80', 0.95, 0, true), 0, 0.08, 0, true, barn).scale.set(2.5, 0.16, 1.6);
    add(BOX, boards, 0, 0.16 + 0.6, 0, true, barn).scale.set(2.4, 1.2, 1.5);
    add(BOX, mat('#3e2a18', 0.95), 0, 0.6, 0.76, true, barn).scale.set(0.9, 0.9, 0.04);
    const rise = 0.9;
    add(GABLE, boards, 0, 1.36, 0, true, barn).scale.set(2.4, rise, 1.5);
    for (const side of [-1, 1]) {
      const slab = add(BOX, roof, 0, 1.36 + rise / 2 + 0.05, side * 0.4, true, barn);
      slab.scale.set(2.7, 0.08, Math.hypot(0.9, rise) + 0.1);
      slab.rotation.x = side * Math.atan2(rise, 0.75);
    }
    // The well: a stone ring with a little roof on two posts.
    const stone = mat(L.snow ? '#b4b8bc' : '#9a948a', 0.95, 0, true);
    const wood = mat('#5a3d24');
    add(WHEEL, stone, 0.1, 0.12, 0.9, true, g).rotation.x = Math.PI / 2;
    add(BALL, mat(L.water, 0.2), 0.1, 0.06, 0.9, false, g).scale.set(0.45, 0.02, 0.45);
    for (const s of [-1, 1]) add(BOX, wood, 0.1 + s * 0.5, 0.45, 0.9, true, g).scale.set(0.07, 0.8, 0.07);
    add(BOX, roof, 0.1, 0.9, 0.9, true, g).scale.set(1.2, 0.06, 0.7);
    // Haystacks by the barn's end.
    const hay = mat(L.snow ? '#d8c8a0' : '#d4ae58', 0.98, 0, true);
    for (const [hx, hz] of [
      [2.9, 0.4],
      [3.4, -0.7],
    ] as const) {
      add(BALL, hay, hx, 0.35, hz, true, g).scale.set(0.55, 0.6, 0.55);
      if (L.snow) add(BALL, mat('#f6f9fb', 0.8), hx, 0.62, hz, false, g).scale.set(0.42, 0.25, 0.42);
    }
    // A post and rail fence round the back and sides of the yard.
    const fence: P[] = [];
    for (let u = -2.8; u <= 2.81; u += 0.7) fence.push([u, -2.1]);
    for (let v = -1.4; v <= 1.41; v += 0.7) fence.push([-2.8, v], [4.1, v]);
    for (const [fx, fz] of fence) add(BOX, wood, fx, 0.22, fz, true, g).scale.set(0.07, 0.44, 0.07);
    add(BOX, wood, 0, 0.34, -2.1, true, g).scale.set(5.6, 0.05, 0.04);
    for (const fx of [-2.8, 4.1]) add(BOX, wood, fx, 0.34, -0.35, true, g).scale.set(0.04, 0.05, 3.5);
    // The orchard behind: two rows of small fruit trees.
    for (let k = 0; k < 6; k++) {
      const [tx, tz] = to(-2 + (k % 3) * 2, 3.1 + Math.floor(k / 3) * 1.4);
      if (keepOff(tx, tz, 2) || nearRoad(tx, tz, 0.9)) continue;
      tree(tx, tz, 1.25 + r(20 + k) * 0.3, L.blossom ? 0.1 : r(30 + k), r(40 + k));
    }
  }

  /**
   * The river meadow: reed clumps along both banks and, but in winter, willows every few cells, kept off
   * the board, the strip in front, the bench and the roads.
   */
  function riverbank(): void {
    const reed = mat(L.snow ? '#b8b49a' : spot.season === 'autumn' ? '#a08a48' : '#6f8a3a', 0.95);
    const head = mat(L.snow ? '#e8ecee' : '#6a4a2a', 0.95);
    let along = 0;
    let n = 0;
    for (let k = 1; k < river.length; k++) {
      const a = river[k - 1] as P;
      const b = river[k] as P;
      along += Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (along < 1.3) continue;
      along = 0;
      n++;
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l;
      const nz = (b[0] - a[0]) / l;
      for (const side of [-1, 1]) {
        const h = hash(Math.round(b[0] * 10), Math.round(b[1] * 10), side + 31);
        const off = riverW / 2 + 0.35 + h * 0.3;
        const x = b[0] + nx * off * side;
        const z = b[1] + nz * off * side;
        if (!keepOff(x, z, 0.6) && !nearRoad(x, z, 1) && h > 0.25)
          for (let q = 0; q < 5; q++) {
            const qx = x + (hash(q, n, side + 40) - 0.5) * 0.5;
            const qz = z + (hash(q, n, side + 50) - 0.5) * 0.5;
            const tall = 0.45 + hash(q, n, side + 60) * 0.3;
            const blade = add(BLADE, reed, qx, y(qx, qz) + tall / 2, qz, false);
            blade.scale.set(1.3, tall, 1.3);
            if (q % 2 === 0) add(BALL, head, qx, y(qx, qz) + tall, qz, false).scale.set(0.04, 0.09, 0.04);
          }
        // A willow every few cells, on alternate banks.
        const wx = b[0] + nx * (riverW / 2 + 1.3) * side;
        const wz = b[1] + nz * (riverW / 2 + 1.3) * side;
        if (
          L.trees !== 'pine' &&
          n % 3 === (side > 0 ? 0 : 1) &&
          !keepOff(wx, wz, 2) &&
          !nearRoad(wx, wz, 1.4)
        )
          willow(wx, wz, 2.2 + h * 0.8, h);
      }
    }
  }

  /** A willow: a leaning trunk and long drooping curtains of pale leaves. */
  function willow(x: number, z: number, h: number, pick: number): void {
    solids.push([x, z, 0.9]);
    const g = new Group();
    g.position.set(x, y(x, z), z);
    g.rotation.y = pick * Math.PI * 2;
    group.add(g);
    const [light, shade] =
      spot.season === 'autumn'
        ? ['#c9b24a', '#a08a34']
        : spot.season === 'summer'
          ? ['#7f9e4a', '#62803a']
          : ['#9cbb5e', '#7a9a48'];
    const trunk = add(TRUNK, mat('#5a4a36'), 0, 0.3 * h, 0, true, g);
    trunk.scale.set(1.6, 0.6 * h, 1.6);
    trunk.rotation.z = 0.12;
    add(BLOB, mat(light, 0.9, 0, true), 0.06 * h, 0.72 * h, 0, true, g).scale.set(
      0.42 * h,
      0.22 * h,
      0.42 * h,
    );
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const curtain = add(
        BLOB,
        mat(k % 2 ? shade : light, 0.9, 0, true),
        Math.cos(a) * 0.3 * h,
        0.5 * h,
        Math.sin(a) * 0.3 * h,
        true,
        g,
      );
      curtain.scale.set(0.14 * h, 0.3 * h, 0.14 * h);
    }
  }

  function field(t: LandThing, i: number): void {
    let w = t.w ?? 3.5;
    let d = t.d ?? 2.4;
    const turn = (-(t.ang ?? 0) * Math.PI) / 180;
    let x = t.x;
    let z = t.z;
    // A field keeps its map place and size (spec 0077), so it lies against its neighbours as on the map.
    // Where it meets the board, a road, the river meadow, the farm or a field laid before it, only the
    // edge that meets it is trimmed back: its other edges stay where the map has them.
    const hits = (px: number, pz: number): boolean =>
      onBoard(px, pz, E, 0.35, back) ||
      byWater(px, pz, MEADOW) ||
      laid.some((f) => inRect(px, pz, f, 0.02)) ||
      lots.some((f) => inRect(px, pz, f, 0.45));
    const c = Math.cos(turn);
    const sn = Math.sin(turn);
    for (let k = 0; k < 120; k++) {
      const hit = firstHit(x, z, w, d, turn, hits);
      if (!hit) break;
      const [u, v] = hit;
      // Trim the side the hit is nearest to, by a quarter cell; the centre moves half that way back.
      if (Math.abs(u) / Math.max(w, 0.01) >= Math.abs(v) / Math.max(d, 0.01)) {
        const side = Math.sign(u) || 1;
        w -= 0.25;
        x -= side * 0.125 * c;
        z += side * 0.125 * sn;
      } else {
        const side = Math.sign(v) || 1;
        d -= 0.25;
        x -= side * 0.125 * sn;
        z -= side * 0.125 * c;
      }
      if (Math.min(w, d) < FIELD_MIN) return;
    }
    if (firstHit(x, z, w, d, turn, hits)) return;
    const rect = { x, z, w, d, turn };
    laid.push(rect);
    const [base, furrow] = L.fields[Math.floor(hash(i, Math.round(t.x), 5) * L.fields.length)] ??
      L.fields[0] ?? ['#aaa', '#999'];
    const g = new Group();
    g.position.set(x, y(x, z) + 0.02 + (i % 5) * 0.004, z);
    g.rotation.y = turn;
    (g.userData as { field?: Rect }).field = rect;
    const slab = new Mesh(BOX, mat(base, 0.97));
    slab.scale.set(w, 0.05, d);
    slab.receiveShadow = true;
    g.add(slab);
    // Furrows: thin ridges across the field.
    for (let f = -d / 2 + 0.25; f < d / 2 - 0.1; f += 0.32) {
      const ridge = new Mesh(BOX, mat(furrow, 0.97));
      ridge.scale.set(w - 0.15, 0.03, 0.09);
      ridge.position.set(0, 0.035, f);
      ridge.receiveShadow = true;
      g.add(ridge);
    }
    group.add(g);
  }

  /** A broadleaf (lumpy crown in two tones, a few branches) or, in winter, a tiered pine. */
  function tree(x: number, z: number, h: number, pick: number, turn: number): void {
    solids.push([x, z, 0.6]);
    const base = y(x, z);
    const g = new Group();
    g.position.set(x, base, z);
    g.rotation.y = turn * Math.PI * 2;
    group.add(g);
    if (L.trees === 'pine') {
      add(TRUNK, mat('#4a3626'), 0, 0.2 * h, 0, true, g).scale.set(1.2, 0.4 * h, 1.2);
      const tiers = 4;
      for (let k = 0; k < tiers; k++) {
        const r = (0.62 - k * 0.12) * h * 0.5;
        const ty = (0.32 + k * 0.2) * h;
        const th = 0.34 * h;
        add(TIER, mat(k % 2 ? '#2f4a3a' : '#3a5a46', 0.9, 0, true), 0, ty + th / 2, 0, true, g).scale.set(
          r,
          th,
          r,
        );
        // Snow lies only on the top of each tier: the tree stays green.
        if (L.snow)
          add(TIER, mat('#eef3f6', 0.8, 0, true), 0, ty + th * 0.78, 0, false, g).scale.set(
            r * 0.42,
            th * 0.42,
            r * 0.42,
          );
      }
      return;
    }
    const blossom = L.blossom && pick < 0.2 ? L.blossom : null;
    const [light, shade] = blossom ??
      L.trees[Math.floor(pick * L.trees.length) % L.trees.length] ?? ['#4f7c40', '#3a6230'];
    const bark = mat('#5a3d24');
    add(TRUNK, bark, 0, 0.3 * h, 0, true, g).scale.set(1.3, 0.6 * h, 1.3);
    for (const [a, tilt] of [
      [0.4, 0.7],
      [2.6, 0.6],
      [4.5, 0.8],
    ] as const) {
      const b = add(BRANCH, bark, Math.cos(a) * 0.12 * h, 0.55 * h, Math.sin(a) * 0.12 * h, true, g);
      b.scale.set(1, 0.32 * h, 1);
      b.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    }
    // The crown: a cluster of lumps, the low ones in shade.
    const lumps: [number, number, number, number][] = [
      [0, 0.8, 0, 0.36],
      [0.22, 0.68, 0.1, 0.27],
      [-0.2, 0.7, -0.08, 0.28],
      [0.05, 0.66, -0.24, 0.25],
      [-0.06, 0.95, 0.06, 0.24],
    ];
    for (const [lx, ly, lz, lr] of lumps) {
      const low = ly < 0.75;
      add(BLOB, mat(low ? shade : light, 0.9, 0, true), lx * h, ly * h, lz * h, true, g).scale.setScalar(
        lr * h,
      );
    }
    if (blossom) {
      // A blossom tree keeps a little green under its flowers.
      add(BLOB, mat(L.trees[0]?.[1] ?? '#55833a', 0.9, 0, true), 0, 0.58 * h, 0, true, g).scale.setScalar(
        0.2 * h,
      );
    }
  }

  /**
   * A timber framed cottage on a stone plinth: plastered walls, dark beams and braces, a steep gabled roof
   * with overhangs, a chimney, a door and shuttered windows; some have a wing. The mill is a bigger one on
   * stone, with a water wheel. It faces the board, give or take.
   */
  function cottage(x: number, z: number, mill: boolean, r: (k: number) => number): void {
    solids.push([x, z, mill ? 2.2 : 1.5]);
    const g = new Group();
    g.position.set(x, y(x, z), z);
    g.rotation.y = Math.atan2(-x, -z) + (r(2) - 0.5) * 0.7;
    group.add(g);
    const roof = mat(L.roofs[Math.floor(r(3) * L.roofs.length)] ?? '#a0442c', 0.95);
    const s = mill ? 1.55 : 1.15 + r(4) * 0.3;
    block(g, 0, 0, 1.6 * s, 1.15 * s, (mill ? 1.15 : 0.95) * s, roof, mill, r);
    if (!mill && r(5) < 0.45) {
      // A wing at the back, turned across.
      const wing = new Group();
      wing.position.set((r(6) < 0.5 ? -1 : 1) * 0.55 * s, 0, -0.75 * s);
      wing.rotation.y = Math.PI / 2;
      g.add(wing);
      block(wing, 0, 0, 1.0 * s, 0.85 * s, 0.75 * s, roof, false, (k) => r(k + 40));
    }
    if (mill) {
      // The wheel on the right gable, on a stub axle, with paddles.
      const wx = 0.8 * s + 0.2;
      const wy = 0.62 * s;
      const wood = mat('#5a3d24');
      add(WHEEL, wood, wx, wy, 0, true, g).rotation.y = Math.PI / 2;
      add(WHEEL, wood, wx + 0.16, wy, 0, true, g).rotation.y = Math.PI / 2;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const p = add(BOX, wood, wx + 0.08, wy + Math.sin(a) * 0.55, Math.cos(a) * 0.55, true, g);
        p.scale.set(0.24, 0.05, 0.18);
        p.rotation.x = -a;
      }
      add(BOX, wood, wx - 0.05, wy, 0, true, g).scale.set(0.3, 0.08, 0.08);
    }
  }

  /** One house body at (bx, bz) in `g`: w along x, d deep, walls wh high. */
  function block(
    g: Group,
    bx: number,
    bz: number,
    w: number,
    d: number,
    wh: number,
    roof: MeshStandardMaterial,
    stone: boolean,
    r: (k: number) => number,
  ): void {
    const plaster = mat(stone ? '#cfc6b4' : '#efe4c8');
    const beam = mat('#4a3221');
    const rock = mat('#8f8a80', 0.95, 0, true);
    const plinth = 0.16;
    const part = (
      m: MeshStandardMaterial,
      px: number,
      py: number,
      pz: number,
      sx: number,
      sy: number,
      sz: number,
    ): Mesh => {
      const mesh = add(BOX, m, bx + px, py, bz + pz, true, g);
      mesh.scale.set(sx, sy, sz);
      return mesh;
    };
    part(rock, 0, plinth / 2, 0, w + 0.1, plinth, d + 0.1);
    part(plaster, 0, plinth + wh / 2, 0, w, wh, d);
    // The frame: corner posts, sill, top plate and a mid rail, standing a little proud of the walls.
    const t = 0.06;
    const top = plinth + wh;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        part(beam, (sx * w) / 2, plinth + wh / 2, (sz * d) / 2, t + 0.02, wh, t + 0.02);
    for (const sz of [-1, 1]) {
      const fz = (sz * (d + 0.02)) / 2;
      part(beam, 0, top - t / 2, fz, w + 0.04, t, t);
      part(beam, 0, plinth + t / 2, fz, w + 0.04, t, t);
      if (!stone) part(beam, 0, plinth + wh * 0.5, fz, w, t * 0.8, t);
      // Braces from the corners towards the middle, on the lower half.
      if (!stone)
        for (const sx of [-1, 1]) {
          const len = Math.hypot(w * 0.3, wh * 0.5);
          const b = part(beam, sx * w * 0.35, plinth + wh * 0.25, fz, len, t * 0.8, t);
          b.rotation.z = sx * Math.atan2(wh * 0.5, w * 0.3);
        }
    }
    for (const sx of [-1, 1]) {
      const fx = (sx * (w + 0.02)) / 2;
      part(beam, fx, top - t / 2, 0, t, t, d + 0.04);
    }
    // The gables and the roof: two slabs meeting at the ridge, overhanging every side.
    const rise = d * 0.62;
    add(GABLE, plaster, bx, top, bz, true, g).scale.set(w, rise, d);
    const half = d / 2 + 0.16;
    const slope = Math.atan2(rise, d / 2);
    const len = Math.hypot(half, rise * (half / (d / 2)));
    for (const side of [-1, 1]) {
      const slab = part(roof, 0, top + rise / 2 + 0.05, (side * d) / 4 + side * 0.04, w + 0.3, 0.09, len);
      slab.rotation.x = side * slope;
      if (L.snow) {
        const snow = part(
          mat('#f2f6f9', 0.85),
          0,
          top + rise / 2 + 0.11,
          (side * d) / 4 + side * 0.06,
          w + 0.22,
          0.05,
          len * 0.9,
        );
        snow.rotation.x = side * slope;
      }
    }
    part(beam, 0, top + rise + 0.07, 0, w + 0.34, 0.08, 0.08);
    // A chimney through one slope.
    const cx = (r(7) < 0.5 ? -1 : 1) * w * 0.3;
    part(rock, cx, top + rise * 0.75, -d * 0.12, 0.2, rise * 0.9 + 0.2, 0.2);
    part(mat('#5e5a54'), cx, top + rise * 1.2 + 0.12, -d * 0.12, 0.25, 0.05, 0.25);
    // The door and windows on the front, a window on each gable end.
    const front = d / 2 + 0.015;
    const dx = (r(8) - 0.5) * w * 0.3;
    part(mat('#5a3a22'), dx, plinth + 0.25, front, 0.26, 0.5, 0.03);
    part(beam, dx, plinth + 0.52, front + 0.005, 0.34, 0.05, 0.03);
    const glass = mat(r(9) < 0.5 ? '#3a4a58' : '#e8b860', 0.4);
    const win = (px: number, pz: number, turn: number): void => {
      const pane = part(glass, px, plinth + wh * 0.62, pz, 0.2, 0.2, 0.03);
      pane.rotation.y = turn;
      const frame = part(beam, px, plinth + wh * 0.62, pz, 0.26, 0.04, 0.035);
      frame.rotation.y = turn;
      const shutter = part(
        mat('#6a4a2c'),
        px + Math.cos(turn) * 0.17,
        plinth + wh * 0.62,
        pz - Math.sin(turn) * 0.17,
        0.08,
        0.22,
        0.03,
      );
      shutter.rotation.y = turn;
    };
    for (const sx of [-1, 1]) if (Math.abs(sx * w * 0.3 - dx) > 0.3) win(sx * w * 0.3, front, 0);
    win(w / 2 + 0.015, 0, Math.PI / 2);
    win(-w / 2 - 0.015, 0, -Math.PI / 2);
  }

  /**
   * A road: grassy verges, a plain packed bed and stones at the edges. The wheel ruts and grass crown are
   * gone (spec 0077): from the battle camera they read as stray lines down the road.
   */
  /** Cobbles across the road's end, from the board's edge back along the road, with a kerb stone each side. */
  function apron(end: P, prev: P): void {
    const dx = end[0] - prev[0];
    const dz = end[1] - prev[1];
    const l = Math.hypot(dx, dz) || 1;
    const [ux, uz] = [dx / l, dz / l];
    const [nx, nz] = [-uz, ux];
    const stone = mat(L.snow ? '#b4b8bc' : '#a49c90', 0.95, 0, true);
    const kerb = mat(L.snow ? '#9aa0a4' : '#8a8378', 0.95, 0, true);
    for (let row = 0; row < 4; row++)
      for (let col = -2; col <= 2; col++) {
        const along = 0.16 + row * 0.22;
        const across = col * 0.22 + (row % 2 ? 0.11 : 0);
        if (Math.abs(across) > 0.5) continue;
        const x = end[0] - ux * along + nx * across;
        const z = end[1] - uz * along + nz * across;
        if (onBoard(x, z, E, 0.12, back)) continue;
        const k = hash(Math.round(x * 20), Math.round(z * 20), 3);
        const c = add(STONE, stone, x, y(x, z) + ROAD_LIFT + 0.035, z, false);
        c.scale.set(0.1, 0.035, 0.1);
        c.rotation.y = k * 6;
      }
    for (const side of [-1, 1]) {
      const x = end[0] - ux * 0.3 + nx * 0.68 * side;
      const z = end[1] - uz * 0.3 + nz * 0.68 * side;
      // A slanted road's kerb could reach the board: then it is left out.
      if (onBoard(x, z, E, 0.2, back)) continue;
      const c = add(STONE, kerb, x, y(x, z) + ROAD_LIFT + 0.08, z);
      c.scale.set(0.14, 0.12, 0.14);
    }
  }

  function roadway(line: P[]): void {
    const [bed, , verge] = L.road;
    // Roads lie over the fields, as on the map, where the patchwork runs under them (spec 0077).
    const lift = (dy: number) => (x: number, z: number) => y(x, z) + ROAD_LIFT + dy;
    group.add(ribbon(line, 1.5, lift(0.014), mat(verge, 0.98)));
    group.add(ribbon(line, 1.12, lift(0.024), mat(bed, 0.98)));
    // Edge stones every so often, some missing.
    const stone = mat(L.snow ? '#a8acb0' : '#9a948a', 0.95, 0, true);
    let along = 0;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1] as P;
      const b = line[i] as P;
      along += Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (along < 0.75) continue;
      along = 0;
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const l = Math.hypot(dx, dz) || 1;
      for (const side of [-1, 1]) {
        const k = hash(Math.round(b[0] * 10), Math.round(b[1] * 10), side + 7);
        if (k < 0.35) continue;
        const sx = b[0] + (-dz / l) * 0.6 * side;
        const sz = b[1] + (dx / l) * 0.6 * side;
        if (onBoard(sx, sz, E, 0.2, back)) continue;
        const st = add(STONE, stone, sx, y(sx, sz) + ROAD_LIFT + 0.03, sz, false);
        st.scale.set(0.09 + k * 0.05, 0.05, 0.08 + k * 0.04);
        st.rotation.y = k * 6;
      }
    }
  }

  /** A plank bridge from bank `a` to bank `b`, straight across the water. */
  function bridge(a: P, b: P): void {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l = Math.hypot(dx, dz);
    if (l < 0.05) return;
    const len = l + 0.4;
    const g = new Group();
    const mx = (a[0] + b[0]) / 2;
    const mz = (a[1] + b[1]) / 2;
    // Never below the water: the deck clears the river's level where it crosses.
    let near = 0;
    for (let k = 1; k < river.length; k++)
      if (dist(river[k] as P, [mx, mz]) < dist(river[near] as P, [mx, mz])) near = k;
    const deck = Math.max(y(a[0], a[1]), y(b[0], b[1]), (riverLevel[near] ?? -Infinity) + 0.08) + 0.1;
    g.position.set(mx, deck, mz);
    g.rotation.y = Math.atan2(dx / l, dz / l);
    (g.userData as { bridge?: boolean }).bridge = true;
    group.add(g);
    const wood = mat('#7a5a3a', 0.95);
    const dark = mat('#4a3221', 0.95);
    // Planks across, two beams under, rails on posts.
    for (let s = -len / 2; s <= len / 2; s += 0.2)
      add(BOX, wood, 0, 0, s, true, g).scale.set(1.2, 0.05, 0.17);
    // Stone abutments under both ends, on the banks.
    const rock = mat(L.snow ? '#a8acb0' : '#948d80', 0.95, 0, true);
    for (const end of [-1, 1]) {
      const a = add(BOX, rock, 0, -0.16, end * (len / 2 - 0.15), true, g);
      a.scale.set(1.5, 0.42, 0.7);
      for (const side of [-1, 1])
        add(STONE, rock, side * 0.7, 0.02, end * (len / 2 + 0.1), true, g).scale.set(0.2, 0.18, 0.2);
    }
    for (const side of [-1, 1]) {
      add(BOX, dark, side * 0.45, -0.07, 0, true, g).scale.set(0.1, 0.1, len);
      add(BOX, dark, side * 0.58, 0.32, 0, true, g).scale.set(0.05, 0.05, len);
      for (let s = -len / 2; s <= len / 2 + 0.01; s += len / 4)
        add(BOX, dark, side * 0.58, 0.16, s, true, g).scale.set(0.06, 0.34, 0.06);
    }
  }

  function tuft(x: number, z: number, r: (k: number) => number): void {
    if (onBoard(x, z, E, 0.3, back) || wet(x, z)) return;
    const base = y(x, z);
    const m = mat(L.tuft);
    for (let k = 0; k < 6; k++) {
      const b = add(BLADE, m, x + (r(50 + k) - 0.5) * 0.4, base + 0.12, z + (r(60 + k) - 0.5) * 0.4, false);
      b.scale.set(1, 0.25 + r(70 + k) * 0.15, 1);
      b.rotation.set((r(80 + k) - 0.5) * 0.6, 0, (r(90 + k) - 0.5) * 0.6);
    }
  }

  // Open water for the fish: the river's middle every two cells or so, in view, off the board and the
  // bridges; none when it is frozen.
  const water: [number, number, number][] = [];
  if (spot.river && !spot.river.frozen) {
    let along = 0;
    for (let k = 1; k < river.length; k++) {
      const a = river[k - 1] as P;
      const b = river[k] as P;
      along += Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (along < 2) continue;
      along = 0;
      if (
        Math.max(Math.abs(b[0]), Math.abs(b[1])) > 18 ||
        onBoard(b[0], b[1], E, 1.5, back) ||
        nearRoad(b[0], b[1], 1.6)
      )
        continue;
      water.push([b[0], (riverLevel[k] ?? y(b[0], b[1])) + 0.03, b[1]]);
    }
  }
  return { water, height: landHeightAt(ground, E), ...lifeSpots() };

  /** Where the life may go (living land, spec 0088): open river runs, pastures, grass, trees and roads. */
  function lifeSpots(): Omit<LandLife, 'water' | 'height'> {
    // Ducks: runs of the river's middle clear of the board and the bridges, in view.
    const runs: LandPoint[][] = [];
    if (spot.river && !spot.river.frozen) {
      let cur: LandPoint[] = [];
      river.forEach((p, k) => {
        const ok = !onBoard(p[0], p[1], E, 1.8, back) && !nearRoad(p[0], p[1], 1.8) && inView(p[0], p[1]);
        if (ok) cur.push([p[0], (riverLevel[k] ?? y(p[0], p[1])) + 0.03, p[1]]);
        if ((!ok || k === river.length - 1) && cur.length) {
          if (cur.length >= 6) runs.push(cur);
          cur = [];
        }
      });
    }
    /** Open grass: off the board and the strip in front, the roads, the water, the fields and the walls. */
    const clear = (x: number, z: number, m: number): boolean =>
      inView(x, z) &&
      !inFront(x, z, E) &&
      boxDist(x, z, E, back) > 1.2 + m &&
      !nearRoad(x, z, 0.95 + m) &&
      !byWater(x, z, 0.45 + m) &&
      !inField(x, z, 0.15 + m) &&
      solids.every(([sx, sz, r]) => Math.hypot(x - sx, z - sz) > r + m);
    /** A disc that is clear grass all over. */
    const clearDisc = (x: number, z: number, r: number): boolean =>
      clear(x, z, r * 0.5) &&
      [0, 1, 2, 3, 4, 5].every((k) => {
        const a = (k / 6) * Math.PI * 2;
        return clear(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.15);
      });
    const pastures: [number, number, number][] = [];
    for (const f of laid) {
      const c = Math.cos(f.turn);
      const sn = Math.sin(f.turn);
      // Round the field, just outside its edges: its sides' middles and its corners.
      for (const [u, v] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ] as const) {
        const r = 1.1;
        const pu = u * (f.w / 2 + r + 0.35);
        const pv = v * (f.d / 2 + r + 0.35);
        const x = f.x + pu * c + pv * sn;
        const z = f.z - pu * sn + pv * c;
        if (!clearDisc(x, z, r)) continue;
        if (pastures.some(([px, pz]) => Math.hypot(px - x, pz - z) < 2.6)) continue;
        pastures.push([x, z, r]);
      }
    }
    // Few fields with room beside them: open grass elsewhere in view makes pastures too.
    for (let gx = -13; gx <= 13 && pastures.length < 4; gx += 1.3)
      for (let gz = -11; gz <= 9 && pastures.length < 4; gz += 1.3) {
        if (boxDist(gx, gz, E, back) < 2.5 || !clearDisc(gx, gz, 0.9)) continue;
        if (pastures.some(([px, pz]) => Math.hypot(px - gx, pz - gz) < 3.5)) continue;
        pastures.push([gx, gz, 0.9]);
      }
    const grass: [number, number][] = [];
    for (let gx = -14; gx <= 14; gx += 1.5)
      for (let gz = -12; gz <= 10; gz += 1.5) {
        const x = gx + (hash(gx * 3, gz * 3, 91) - 0.5) * 0.8;
        const z = gz + (hash(gx * 3, gz * 3, 92) - 0.5) * 0.8;
        if (boxDist(x, z, E, back) < 2 || !clear(x, z, 0.4)) continue;
        grass.push([x, z]);
      }
    const trees = solids
      .filter(([x, z, r]) => r < 1 && inView(x, z) && boxDist(x, z, E, back) > 2.5)
      .map(([x, z]) => [x, z] as [number, number]);
    // Carts: each road stretch's longest run well off the board and bench, at the road's top.
    const roads: LandPoint[][] = [];
    for (const piece of roadPieces) {
      let best: P[] = [];
      let cur: P[] = [];
      for (const p of piece) {
        if (boxDist(p[0], p[1], E, back) > 1.6 && Math.max(Math.abs(p[0]), Math.abs(p[1])) < E + 20)
          cur.push(p);
        else cur = [];
        if (cur.length > best.length) best = [...cur];
      }
      let len = 0;
      for (let k = 1; k < best.length; k++)
        len += Math.hypot(
          (best[k] as P)[0] - (best[k - 1] as P)[0],
          (best[k] as P)[1] - (best[k - 1] as P)[1],
        );
      if (len >= 4) roads.push(best.map(([x, z]) => [x, y(x, z) + ROAD_LIFT + 0.024, z] as LandPoint));
    }
    return { river: runs, pastures, grass, trees, roads };
  }
}

/**
 * The bench row in front of the board (BattleView3D's `BENCH_Z`, one cell deep, the board's width):
 * its near and far edge, and how far it reaches to each side.
 */
export const benchZone = (E: number): { near: number; far: number; side: number } => ({
  near: E + 0.75,
  far: E + 1.75,
  side: E + 0.5,
});

/** What a river keeps clear of: the board and the bench in front of it, as one box (x0, x1, z0, z1). */
const keepBox = (E: number, back = 0): readonly [number, number, number, number] => [
  -E,
  E,
  -E - back,
  benchZone(E).far,
];

/** Distance from a point to the keep box (0 inside it). */
function boxDist(x: number, z: number, E: number, back = 0): number {
  const [x0, x1, z0, z1] = keepBox(E, back);
  const dx = Math.max(x0 - x, 0, x - x1);
  const dz = Math.max(z0 - z, 0, z - z1);
  return Math.hypot(dx, dz);
}

/**
 * A line taken around the board and bench, `m` clear of them: where it would pass through, it follows
 * the rounded edge from where it meets it to where it leaves, the shorter way round. It never breaks.
 */
export function aroundBoard(pts: readonly P[], E: number, m: number, back = 0): P[] {
  const inside = (p: P): boolean => boxDist(p[0], p[1], E, back) < m;
  const [x0, x1, z0, z1] = keepBox(E, back);
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  /** The rounded edge's point in the direction `a` from the box's centre. */
  const rim = (a: number): P => {
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    let lo = 0;
    let hi = 60;
    for (let k = 0; k < 30; k++) {
      const t = (lo + hi) / 2;
      if (boxDist(cx + dx * t, cz + dz * t, E, back) < m) lo = t;
      else hi = t;
    }
    return [cx + dx * hi, cz + dz * hi];
  };
  const out: P[] = [];
  let i = 0;
  // A line that starts or ends inside drops that part (the map's river never does).
  while (i < pts.length && inside(pts[i] as P)) i++;
  while (i < pts.length) {
    const p = pts[i] as P;
    if (!inside(p)) {
      out.push(p);
      i++;
      continue;
    }
    let j = i;
    while (j < pts.length && inside(pts[j] as P)) j++;
    if (j >= pts.length) break;
    const before = pts[i - 1] as P;
    const after = pts[j] as P;
    const a0 = Math.atan2(before[1] - cz, before[0] - cx);
    let a1 = Math.atan2(after[1] - cz, after[0] - cx);
    // The shorter way round; a tie goes behind the board (away from the camera).
    while (a1 - a0 > Math.PI) a1 -= Math.PI * 2;
    while (a1 - a0 < -Math.PI) a1 += Math.PI * 2;
    const steps = Math.max(4, Math.ceil((Math.abs(a1 - a0) * (E + m)) / 0.4));
    for (let k = 1; k < steps; k++) out.push(rim(a0 + ((a1 - a0) * k) / steps));
    i = j;
  }
  return out;
}

/**
 * A road's last stretch to the board: it stops exactly at the board's edge, and one that would pass the
 * bench (in front of the board, or the gap between them) goes round the bench's nearer end and comes in
 * at the board's side instead, so nothing of it runs under the bench.
 */
export function toBoardEdge(line: readonly P[], E: number, back = 0): P[] {
  const k = line.findIndex((p) => onBoard(p[0], p[1], E, 0.02, back));
  if (k <= 0) return [...line];
  // Exactly to the edge: halve the step that crosses it.
  let a = line[k - 1] as P;
  let b = line[k] as P;
  for (let i = 0; i < 20; i++) {
    const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (onBoard(m[0], m[1], E, 0.02, back)) b = m;
    else a = m;
  }
  let out: P[] = [...line.slice(0, k), a];
  // Round the bench: clear of it by the road's half width and a little.
  const bz = benchZone(E);
  const m = 1.3;
  const side = bz.side + m;
  const front = bz.far + m;
  const inZone = (p: P): boolean => Math.abs(p[0]) < side && p[1] > E - 0.3 && p[1] < front;
  const j = out.findIndex(inZone);
  if (j < 0) return out;
  const o = out[j - 1] ?? out[0];
  if (!o) return out;
  const s = Math.sign(o[0] || a[0] || 1);
  const z = E - 0.6;
  out = out.slice(0, Math.max(1, j));
  const last = out[out.length - 1] as P;
  if (Math.abs(last[0]) < side) out.push([s * side, Math.max(front, last[1])]);
  out.push([s * side, z], [s * (E + 0.02), z]);
  // Rounded twice over: the turn round the bench reads as a bend, not a kink.
  return densify(round(round(out)).map(([x, zz]) => [x, zz] as P)).map(([x, zz], i, all) =>
    // Rounding pulls the last point back off the edge: put it back.
    i === all.length - 1 ? ([s * (E + 0.02), z] as P) : ([x, zz] as P),
  );
}

/** Two passes of corner cutting: the map's lines bend at each sample. */
function round(src: readonly (readonly [number, number])[]): P[] {
  let line: P[] = src.map(([x, z]) => [x, z]);
  for (let k = 0; k < 2 && line.length > 2; k++) {
    const first = line[0] as P;
    const next: P[] = [[first[0], first[1]]];
    for (let i = 0; i < line.length - 1; i++) {
      const p = line[i] as P;
      const q = line[i + 1] as P;
      next.push(
        [p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25],
        [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75],
      );
    }
    const z = line[line.length - 1] as P;
    next.push([z[0], z[1]]);
    line = next;
  }
  return line;
}

/** A point every 0.4 or so along a line. */
function densify(pts: readonly P[]): P[] {
  const out: P[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i] as P;
    const b = pts[i + 1];
    out.push([a[0], a[1]]);
    if (!b) break;
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4);
    for (let k = 1; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

/** The distance from a point to a line. */
function distTo(pts: readonly P[], x: number, z: number): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1] as P;
    const b = pts[i] as P;
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
    best = Math.min(best, Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t)));
  }
  return best;
}

/** A field's footprint: centre, width (along x before its turn), depth and turn. */
export interface Rect {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly turn: number;
}

/** Whether a point is inside a field's footprint grown by `m`. */
export function inRect(px: number, pz: number, r: Rect, m: number): boolean {
  const c = Math.cos(r.turn);
  const s = Math.sin(r.turn);
  const dx = px - r.x;
  const dz = pz - r.z;
  // The inverse of three.js's turn about y.
  const u = dx * c - dz * s;
  const v = dx * s + dz * c;
  return Math.abs(u) < r.w / 2 + m && Math.abs(v) < r.d / 2 + m;
}

/**
 * The first point of a fine grid over a field (centre, size, turn) that meets `hit`, in the field's own
 * frame (along its width, along its depth), or null when none does.
 */
function firstHit(
  x: number,
  z: number,
  w: number,
  d: number,
  turn: number,
  hit: (px: number, pz: number) => boolean,
): [number, number] | null {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const ni = Math.max(4, Math.ceil(w / 0.3));
  const nj = Math.max(4, Math.ceil(d / 0.3));
  for (let i = 0; i <= ni; i++)
    for (let j = 0; j <= nj; j++) {
      const u = (i / ni - 0.5) * w;
      const v = (j / nj - 0.5) * d;
      if (hit(x + u * c + v * s, z - u * s + v * c)) return [u, v];
    }
  return null;
}

/** A flat strip of width `w` along a line, following the land's height; wound so its face looks up. */
function ribbon(
  pts: readonly (readonly [number, number])[],
  w: number,
  at: (x: number, z: number, i: number) => number,
  m: MeshStandardMaterial,
  /** Lit as flat and level everywhere (water), whatever its small slopes. */
  up = false,
): Mesh {
  const pos: number[] = [];
  const idx: number[] = [];
  pts.forEach((p, i) => {
    const prev = pts[Math.max(0, i - 1)] as readonly [number, number];
    const next = pts[Math.min(pts.length - 1, i + 1)] as readonly [number, number];
    const dx = next[0] - prev[0];
    const dz = next[1] - prev[1];
    const l = Math.hypot(dx, dz) || 1;
    const nx = (-dz / l) * (w / 2);
    const nz = (dx / l) * (w / 2);
    pos.push(
      p[0] + nx,
      at(p[0] + nx, p[1] + nz, i),
      p[1] + nz,
      p[0] - nx,
      at(p[0] - nx, p[1] - nz, i),
      p[1] - nz,
    );
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  if (up)
    geo.setAttribute(
      'normal',
      new Float32BufferAttribute(
        pos.map((_, k) => (k % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
  else geo.computeVertexNormals();
  const mesh = new Mesh(geo, m);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  return mesh;
}
