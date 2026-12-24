/**
 * What keeps company with the Coven (spec 0148): the black cat at any size, crows, and a toad. The cat is drawn
 * from joints, so the kitten on a shoulder, the familiar and the beast a witch rides are one animal.
 * Fur and feathers $ * ^ (night), eyes a b (hex light), collar T U V, bone W z.
 */
import { part } from '../build';
import { lerp, type Ink, type Pt, type Tones } from './ink';
import { joint } from './joints';

const art = (block: string): readonly string[] => part('', block).rows;
const FUR: Tones = ['$', '*', '^'];
const FAR_FUR: Tones = ['*', '^', '^'];

export interface CatPose {
  /** The middle of the body over the ground, and the ground. */
  readonly x: number;
  readonly floor: number;
  readonly size: number;
  readonly wave: number;
  /** The step of the run, 0 to 7. */
  readonly gait?: number;
  /** Belly to the ground: 0 standing, 1 flat. */
  readonly crouch?: number;
  /** Fore paws thrown forward, as in a pounce. */
  readonly reach?: number;
  /** Off the ground. */
  readonly lift?: number;
  readonly head?: Pt;
  readonly asleep?: boolean;
}

/** The tail, from the rump up in a hook. */
export function catTail(ink: Ink, from: Pt, size: number, wave: number, up = 1): void {
  let a = from;
  for (let i = 1; i <= 12; i++) {
    const t = i / 12;
    const b: Pt = [
      from[0] - Math.sin(t * 2.6) * 6 * size + Math.sin(wave + t * 3) * t * 1.6 * size,
      from[1] - t * 14 * size * up + Math.cos(t * 5) * size,
    ];
    ink.limb(a, b, (1.5 - t * 0.5) * size, FUR);
    a = b;
  }
}

/** Its face, turned a little to us: ears, two lit eyes, whiskers. */
export function catHead(ink: Ink, [x, y]: Pt, s: number, asleep = false): void {
  for (const [side, t] of [
    [1, FAR_FUR],
    [-1, FUR],
  ] as const) {
    const root = x + side * 3.1 * s;
    for (let i = 0; i <= 5 * s; i++) {
      const k = 1 - i / (5 * s + 0.5);
      ink.limb(
        [root - 1.7 * s * k + side * i * 0.25, y - 2.6 * s - i],
        [root + 1.7 * s * k + side * i * 0.25, y - 2.6 * s - i],
        0.5,
        t,
      );
    }
    if (s > 0.8) ink.limb([root, y - 3 * s], [root + side * 0.8 * s, y - 5 * s], 0.5 * s, ['c', 'c', 'c']);
  }
  ink.blob(x, y, 5 * s, 4.2 * s, FUR);
  ink.blob(x + 1.6 * s, y + 1.7 * s, 3 * s, 2 * s, ['$', '$', '*']);
  for (const side of [-1, 1]) {
    const e: Pt = [x + 1 * s + side * 2.1 * s, y - 0.4 * s];
    if (asleep) ink.limb([e[0] - s, e[1]], [e[0] + s, e[1]], 0.4, ['^', '^', '^']);
    else {
      ink.limb([e[0] - 0.7 * s, e[1]], [e[0] + 0.7 * s, e[1] - 0.3 * s], Math.max(0.5, 0.8 * s), [
        'a',
        'a',
        'b',
      ]);
      if (s > 1.3) ink.limb([e[0], e[1] - s], [e[0], e[1] + 0.8 * s], 0.5, ['F', 'F', 'F']);
    }
  }
  ink.set(x + 2 * s, y + 1.2 * s, 'm');
  if (s > 1.3) {
    // Fangs, and whiskers.
    for (const o of [0.6, 3.2])
      ink.limb([x + o * s, y + 3 * s], [x + o * s, y + 3.8 * s], 0.4, ['W', 'W', 'W']);
    for (const o of [-0.6, 0.6])
      ink.limb([x + 5 * s, y + 1.6 * s + o], [x + 7.6 * s, y + 1.2 * s + o * 3], 0.4, ['z', 'z', 'z']);
  }
}

export function drawCat(ink: Ink, c: CatPose): void {
  const { size: s, wave } = c;
  const crouch = c.crouch ?? 0;
  const reach = c.reach ?? 0;
  const ground = c.floor - (c.lift ?? 0);
  const y = ground - lerp(12, 6, crouch) * s;
  const hind: Pt = [c.x - 8 * s, y + reach * 2 * s];
  const chest: Pt = [c.x + 7 * s, y - reach * 2 * s];
  const step = (o: number): Pt => {
    if (c.gait === undefined) return [0, 0];
    const t = (((c.gait + o) % 8) + 8) % 8;
    return t < 4
      ? [(5 - t * 2.5) * s, 0]
      : [(-5 + (t - 4) * 2.5) * s, -Math.sin(((t - 4) / 4) * Math.PI) * 3.4 * s];
  };
  const paw = (from: Pt, o: number, fore: boolean, far: boolean): void => {
    const d = step(o);
    const foot: Pt = [
      from[0] + d[0] + (far ? 3.4 : 0) * s + (fore ? reach * 7 * s + crouch * 5 * s : crouch * 2 * s),
      ground - 0.8 * s + d[1] - (fore ? reach * 5 * s : 0),
    ];
    const knee = joint(from, foot, 5.8 * s, 6 * s, fore ? 1 : -1);
    const t = far ? FAR_FUR : FUR;
    ink.limb(from, knee, (fore ? 1.9 : 2.5) * s, t);
    ink.limb(knee, foot, 1.35 * s, t);
    ink.limb([foot[0], foot[1] - 0.2 * s], [foot[0] + 1.8 * s, foot[1]], 1.3 * s, t);
  };
  paw([hind[0] + s, hind[1] + 2 * s], 4, false, true);
  paw([chest[0] + s, chest[1] + 2 * s], 1, true, true);
  catTail(ink, [hind[0] - 3 * s, hind[1] - 1.5 * s], s, wave, crouch > 0.6 ? 0.5 : 1);
  ink.blob(hind[0] + s, hind[1] + 0.6 * s, 5.2 * s, 5 * s, FUR);
  ink.limb(hind, chest, 3.9 * s, FUR);
  ink.blob(chest[0], chest[1] + 0.6 * s, 4.6 * s, 4.8 * s, FUR);
  paw([hind[0], hind[1] + 2 * s], 0, false, false);
  paw([chest[0] - 0.6 * s, chest[1] + 2 * s], 5, true, false);
  const [hx, hy] = c.head ?? [0, 0];
  const face: Pt = [chest[0] + 6.6 * s + hx, chest[1] - lerp(6.6, 3.6, crouch) * s + hy];
  ink.limb(chest, [face[0] - s, face[1] + 2 * s], 3.2 * s, FUR);
  // A collar in the side's colour, a bone on it.
  const neck: Pt = [lerp(chest[0], face[0], 0.55), lerp(chest[1], face[1], 0.45)];
  ink.limb([neck[0] - 3 * s, neck[1] - 1.4 * s], [neck[0] + 3 * s, neck[1] + 2.6 * s], 1.3 * s, [
    'T',
    'U',
    'V',
  ]);
  ink.limb([neck[0] + 2.4 * s, neck[1] + 3.6 * s], [neck[0] + 2.4 * s, neck[1] + 5 * s], 0.7 * s, [
    'W',
    'W',
    'z',
  ]);
  catHead(ink, face, s, c.asleep);
}

/** A cat sitting up, its tail round its feet; `dir` is the way it looks. */
export function sittingCat(ink: Ink, x: number, floor: number, s: number, dir: 1 | -1, wave: number): void {
  ink.limb([x - dir * 4 * s, floor - s], [x + dir * 3 * s, floor - s], 1.1 * s, FAR_FUR);
  ink.blob(x - dir * s, floor - 4 * s, 4.4 * s, 4.6 * s, FUR);
  ink.limb([x, floor - 5 * s], [x + dir * s, floor - 10 * s], 3 * s, FUR);
  ink.limb([x + dir * 2 * s, floor - 7 * s], [x + dir * 2.4 * s, floor - s], 1.1 * s, FUR);
  ink.limb([x - 2.4 * s, floor - 9.4 * s], [x + 2.8 * s, floor - 9.4 * s], 0.8 * s, ['T', 'U', 'V']);
  catHead(ink, [x + dir * s - s, floor - 13 * s + Math.sin(wave) * 0.4], s * 0.95);
}

const PERCHED = art(`
  ...***....
  ..***a*qq.
  ..****qq..
  .$*****...
  $*$****...
  *$****....
  **^**.....
  *^.q.q....
  *.........
`);
const WINGS_UP = art(`
  .*.....*....
  .**...**....
  .$**.***....
  ..$*****....
  *..$****a*qq
  ***$*****q..
  ..*******...
  ....**......
`);
const WINGS_DOWN = art(`
  *...***a*qq.
  **$*****q...
  .$*******...
  .$**.***....
  $**...**....
  **.....*....
`);
const flip = (rows: readonly string[]): readonly string[] => rows.map((r) => [...r].reverse().join(''));

/** A crow on something, its feet at `x`, `y`. */
export const perchedCrow = (ink: Ink, x: number, y: number, left = false): void =>
  ink.stamp(left ? flip(PERCHED) : PERCHED, Math.round(x) - (left ? 5 : 4), Math.round(y) - 7);
export const flyingCrow = (ink: Ink, x: number, y: number, beat: number, left = false): void => {
  const rows = Math.sin(beat) > 0 ? WINGS_UP : WINGS_DOWN;
  ink.stamp(left ? flip(rows) : rows, Math.round(x) - 5, Math.round(y) - 4);
};
/** The crow that flies as a shot, in both beats of its wings. */
export const CROW_SHOT = WINGS_UP;

export const TOAD = art(`
  ...AA..AA...
  ..AYFAAYFB..
  .AAAAAAAAAB.
  AAAWWWWWWWB.
  ABAAAAAAABBC
  AABBAAABBBBC
  .ABBCBBBCBC.
  AAB.....BCCC
`);
