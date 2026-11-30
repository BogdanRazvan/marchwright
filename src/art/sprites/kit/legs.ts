/**
 * The run cycle for legs (spec 0027): each leg built from bones (thigh, shin, foot) and stepped through
 * eight phases (plant, load, carry, push off, heel kick, swing, knee up, reach), the two legs half a
 * cycle apart. The near leg is always drawn in front and lit, the far leg behind and darker, so the
 * legs never swap places or look crossed. Every phase shares one origin (the near hip); `RUN_LEGS`
 * gives where each frame's lowest foot lands, so the planted foot always meets the ground.
 *
 * Letters: legs 1 2 3 4 (light to dark), feet 5 6 7, as the kit.
 */
import type { SpritePart } from '../types';

/** Bone angles per phase, degrees from straight down (+ forward): thigh, shin. */
const CYCLE: readonly (readonly [number, number])[] = [
  [24, 6], // plant: heel strikes ahead
  [12, -14], // load: knee bends under the weight
  [-4, -6], // carry: leg under the hip
  [-24, -16], // push off: leg straight behind
  [-20, -72], // heel kick: shin folds up behind
  [8, -64], // swing: knee comes through
  [36, -22], // knee up
  [36, 8], // reach: shin swings forward to plant
];
/** The far leg runs half a cycle behind the near one. */
const OFFSET = 4;
/** The body rides lowest when loaded, highest pushing off and in the air. */
const BOB = [0, 1, 0, -1, -1, 0, 0, -1] as const;

const THIGH = 7;
const SHIN = 7;
/** Origin of every run part: the near hip sits here. */
const HIP: readonly [number, number] = [10, 2];
const W = 24;
const H = 20;

type Grid = string[][];

function put(g: Grid, x: number, y: number, ch: string): void {
  if (x >= 0 && y >= 0 && x < W && y < H) (g[y] as string[])[x] = ch;
}

/** A limb segment, `w` pixels thick, lit on its front (right) edge for the near leg. */
function bone(
  g: Grid,
  a: readonly [number, number],
  b: readonly [number, number],
  w: number,
  far: boolean,
): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len] as const;
  const n = [-d[1], d[0]] as const;
  const lanes = w >= 5 ? [-2, -1, 0, 1, 2] : w >= 4 ? [-2, -1, 0, 1] : [-1, 0, 1];
  for (let t = 0; t <= len; t += 0.25) {
    for (const lane of lanes) {
      const x = Math.round(a[0] + d[0] * t + n[0] * lane);
      const y = Math.round(a[1] + d[1] * t + n[1] * lane);
      // the edge facing the light (up and left) is lit
      const lit = n[0] * lane < 0 || (n[0] === 0 && n[1] * lane < 0);
      const edge = lane === lanes[0] || lane === lanes[lanes.length - 1];
      const ch = far ? (edge && !lit ? '4' : '3') : edge ? (lit ? '1' : '3') : '2';
      put(g, x, y, ch);
    }
  }
}

/** A boot: heel to toe along the ground direction of the foot. */
function foot(g: Grid, ankle: readonly [number, number], shinAngle: number, far: boolean): void {
  // the foot points forward, tipping with the shin when it is off the ground
  const a = ((90 + Math.max(-40, Math.min(30, shinAngle * 0.6))) * Math.PI) / 180;
  const d = [Math.sin(a), -Math.cos(a)] as const;
  for (let t = -1; t <= 3; t += 0.5) {
    for (const lane of [0, 1]) {
      const x = Math.round(ankle[0] + d[0] * t);
      const y = Math.round(ankle[1] + d[1] * t + lane);
      put(g, x, y, far ? (lane ? '7' : '6') : lane ? '6' : '5');
    }
  }
}

function leg(g: Grid, hip: readonly [number, number], phase: number, far: boolean): void {
  const [ta, sa] = CYCLE[phase] as readonly [number, number];
  const t = (ta * Math.PI) / 180;
  const s = (sa * Math.PI) / 180;
  const knee: [number, number] = [hip[0] + Math.sin(t) * THIGH, hip[1] + Math.cos(t) * THIGH];
  const ankle: [number, number] = [knee[0] + Math.sin(s) * SHIN, knee[1] + Math.cos(s) * SHIN];
  bone(g, hip, knee, 5, far);
  bone(g, knee, ankle, 4, far);
  foot(g, ankle, sa, far);
}

export interface RunFrame {
  readonly part: SpritePart;
  /** Rows from the part's top to its lowest pixel (the planted foot). */
  readonly bottom: number;
  /** Extra rise of the body this frame (negative: up). */
  readonly bob: number;
}

/** The eight run frames, `run0` to `run7`. */
export const RUN_LEGS: readonly RunFrame[] = Array.from({ length: 8 }, (_, i) => {
  const g: Grid = Array.from({ length: H }, () => new Array<string>(W).fill('.'));
  // far leg first: behind and a step back at the hip
  leg(g, [HIP[0] - 2, HIP[1] - 1], (i + OFFSET) % 8, true);
  leg(g, HIP, i, false);
  // the hips: a band joining both legs to the torso
  for (let x = HIP[0] - 4; x <= HIP[0] + 2; x++) {
    put(g, x, HIP[1] - 1, '2');
    put(g, x, HIP[1], x === HIP[0] - 4 ? '3' : '2');
  }
  const rows = g.map((r) => r.join(''));
  let bottom = 0;
  rows.forEach((r, y) => {
    if (/[^.]/.test(r)) bottom = y;
  });
  return { part: { id: `run${i}`, rows }, bottom, bob: BOB[i] ?? 0 };
});

/** Where the near hip sits inside every run part. */
export const RUN_HIP = HIP;
