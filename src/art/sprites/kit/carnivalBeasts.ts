/**
 * The Grand Carnival's animals (spec 0151), drawn from joints: the tamer's lions, who have done this a thousand
 * times and are still lions, and the bear, who really does dance. Coat in 0 % & @, mane in 1 2 3.
 */
import { at, frame, tones } from '../build';
import type { SpriteDef, SpritePart, SpritePlacement } from '../types';
import { carnivalKeys, DEEPER, GOLD, stageStar } from './carnival';
import { Ink, scatter, type Pt, type Tones } from './ink';
import { BOLT, drawnOnce, joint, jointAnims, SLASH, type Beat, type Hold, type Pose } from './joints';

const COAT: Tones = ['0', '%', '&'];
const FAR_COAT: Tones = ['%', '&', '@'];
const PALE: Tones = ['W', 'z', 'd'];
const ROSE: Tones = ['P', 'Q', 'R'];
const TEAM: Tones = ['T', 'U', 'V'];
const MANE: Tones = ['1', '2', '3'];
const BLACK: Tones = ['F', 'F', 'F'];

/** A hand's reach means nothing to a lion but how far it lunges. */
const POUNCE: Record<Beat, Hold> = {
  rest: { main: [12, 9], off: [-9, 12], angle: 0 },
  up: { main: [4, -8], off: [-10, 6], angle: 0 },
  fwd: { main: [16, -4], off: [-8, 8], angle: 0 },
  strike: { main: [20, 4], off: [-6, 12], angle: 0 },
};

export type Beast = {
  w: number;
  h: number;
  floor: number;
  anchor: Pt;
  draw: (ink: Ink, p: Pose) => void;
  down: (ink: Ink) => void;
  /** Where effects sit from where a person's would, and where the arc of a blow lands. */
  fx?: Pt;
  slashX?: number;
};

export function beast(unit: string, keys: SpriteDef['keys'], b: Beast): SpriteDef {
  const fxAt = b.fx ?? [14, -6];
  const lazy = drawnOnce(1, { w: b.w, h: b.h }, { x: b.anchor[0], y: b.anchor[1] }, () => {
    const parts = new Map<string, SpritePart>([
      ['bolt', { id: 'bolt', rows: BOLT }],
      ['slash', { id: 'slash', rows: SLASH }],
    ]);
    const seen = new Map<string, SpritePlacement[]>();
    const cut = (id: string, draw: (ink: Ink) => void): SpritePlacement[] => {
      const ink = new Ink(b.w, b.h, b.floor);
      draw(ink);
      const part = ink.toPart(id);
      if (!part) return [];
      parts.set(id, part.part);
      return [at(id, part.x, part.y)];
    };
    const draw = (p: Pose): SpritePlacement[] => {
      const { fx = [], ...shape } = p;
      const key = JSON.stringify(shape);
      let body = seen.get(key);
      if (!body) seen.set(key, (body = cut(`p${seen.size}`, (ink) => b.draw(ink, p))));
      return [
        ...body,
        ...fx.map((f) => ({ ...f, x: Math.min(f.x + fxAt[0], b.w - 9), y: Math.max(2, f.y + fxAt[1]) })),
      ];
    };
    const anims = jointAnims({
      holds: POUNCE,
      style: 'melee',
      hover: false,
      armBusy: false,
      shield: false,
      slashX: b.slashX ?? 70,
      draw,
      fall: (reel, pose) => {
        const down = cut('fallen', b.down);
        return [
          frame(pose('rest', reel)),
          frame(pose('rest', { ...reel, sink: 3 })),
          frame(pose('rest', { sink: 6, head: [1, 2] }), 2),
          frame(pose('rest', { sink: 9, head: [1, 4] }), 2),
          frame(down),
          frame(down, 6),
        ];
      },
    });
    return { anims, parts: [...parts.values()] };
  });
  return {
    unit,
    keys,
    get parts() {
      return lazy.parts;
    },
    get anims() {
      return lazy.anims;
    },
    size: lazy.size,
    anchor: lazy.anchor,
  };
}

/** The head in its mane: `open` is how much it means it. */
function lionHead(ink: Ink, [x, y]: Pt, great: boolean, open: number, wave: number): void {
  const n = great ? 17 : 14;
  for (const [ring, reach, half] of [
    [0, great ? 13 : 10.2, 2.6],
    [1, great ? 9.6 : 8.4, 2.4],
  ] as const)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.2;
      const r = reach * (0.86 + scatter(i + ring * 31) * 0.2);
      const tip: Pt = [x - 3 + Math.cos(a) * r, y + 1 + Math.sin(a) * r + Math.sin(wave + i) * 0.5];
      const lit = Math.cos(a) + Math.sin(a) < -0.4;
      ink.limb(
        [x - 3, y + 1],
        tip,
        half,
        ring ? (lit ? ['1', '1', '2'] : MANE) : lit ? MANE : ['2', '3', '3'],
      );
    }
  for (const o of [-4.4, 4]) {
    ink.blob(x + o, y - 5.4, 2.2, 2.2, COAT);
    ink.set(x + o, y - 5, 'M');
  }
  // Jaw, then the broad flat face over it.
  if (open > 0.2) {
    ink.limb([x + 2, y + 5], [x + 7 - open, y + 5 + open * 4.4], 2.2, FAR_COAT);
    ink.limb([x + 3, y + 4], [x + 6.6, y + 4 + open * 2.6], 1.4, ROSE);
  } else ink.limb([x + 1, y + 5], [x + 6, y + 5.4], 1.8, PALE);
  ink.blob(x, y, 6, 6, COAT);
  ink.limb([x + 1.6, y - 3], [x + 5, y + 1], 2, COAT);
  ink.blob(x + 5, y + 2.6, 3.6, 2.6, PALE);
  ink.limb([x + 5.6, y + 0.4], [x + 8, y + 0.6], 1.1, BLACK);
  ink.set(x + 7, y + 2.4, 'F');
  ink.limb([x + 5, y + 4], [x + 8, y + 4], 0.5, BLACK);
  if (open > 0.2)
    for (const o of [4, 7.4]) ink.limb([x + o, y + 4.6], [x + o, y + 6.4], 0.5, ['W', 'W', 'W']);
  for (const o of [-1.4, 3.2]) {
    ink.limb([x + o - 1, y - 1.4], [x + o + 0.6, y - 0.6], 0.6, ['Y', 'Y', 'Y']);
    ink.set(x + o + 0.4, y - 0.6, 'F');
    ink.limb([x + o - 1.6, y - 3], [x + o + 1, y - 2], 0.6, ['&', '@', '@']);
  }
}

function drawLion(ink: Ink, p: Pose, great: boolean, floor: number): void {
  const wave = p.wave ?? 0;
  const flow = p.flow ?? 0;
  const x = (p.dx ?? 0) * 1.4;
  const drop = p.gait !== undefined ? ([1, 0, -2, -3, -2, 0, 2, 2][p.gait] ?? 0) : Math.min(8, p.sink ?? 0);
  const pitch = p.gait === undefined ? 0 : Math.sin((p.gait / 8) * Math.PI * 2) * 2;
  const pounce = p.main[0] > 17 ? 1 : 0;
  const rear = p.main[1] < -5 ? 1 : 0;
  const big = great ? 1.1 : 1;
  const hind: Pt = [24 + x, floor - 18 + drop - pitch + rear * 3];
  const chest: Pt = [49 + x + pounce * 3, floor - 19 + drop + pitch - rear * 4];
  const leg = (from: Pt, stand: number, fore: boolean, far: boolean): void => {
    const g = p.gait === undefined ? null : ((p.gait + (fore ? 3 : 0) + (far ? 0.8 : 0)) % 8) / 8;
    const reach =
      g === null
        ? fore
          ? pounce * (far ? 5 : 11)
          : -pounce * 2
        : g < 0.5
          ? 12 - g * 46
          : -11 + (g - 0.5) * 46;
    const up =
      g === null
        ? fore
          ? pounce * (far ? 2 : 8) + rear * (far ? 3 : 8)
          : 0
        : g < 0.5
          ? 0
          : Math.sin((g - 0.5) * Math.PI * 2) * 7;
    const foot: Pt = [stand + x + reach + (far ? 6 : 0), floor - 1.8 - up];
    const t = far ? FAR_COAT : COAT;
    if (fore) {
      const knee = joint(from, foot, 9.4, 9.4, -1);
      ink.limb(from, knee, 3.8 * big, t);
      ink.limb(knee, foot, 2.8 * big, t);
    } else {
      const hock: Pt = [foot[0] - 3.4, foot[1] - 6.6];
      const knee = joint(from, hock, 7.4, 6.8, -1);
      ink.limb(from, knee, 5 * big, t);
      ink.limb(knee, hock, 2.9, t);
      ink.limb(hock, foot, 2.2, t);
    }
    ink.limb([foot[0] - 0.4, foot[1]], [foot[0] + 3.4, foot[1] + 0.2], 2.4, t);
    for (const c of [2.6, 4.6]) ink.set(foot[0] + c, foot[1] + 1.8, great ? 'Y' : 'W');
  };
  leg([hind[0] + 4, hind[1] + 3], 24, false, true);
  leg([chest[0] + 3, chest[1] + 4], 49, true, true);
  // The tail: up, over, and a tuft that keeps time.
  let from: Pt = [hind[0] - 6, hind[1] - 3];
  for (let i = 1; i <= 10; i++) {
    const t = i / 10;
    const to: Pt = [
      hind[0] - 6 - Math.sin(t * 2.6) * 10 - flow * t * 2,
      hind[1] - 3 - t * 13 + flow * t * 4 + Math.sin(wave + t * 3) * 2 * t,
    ];
    ink.limb(from, to, 1.2, COAT);
    from = to;
  }
  ink.blob(from[0], from[1], 2.8, 3.2, MANE);
  ink.blob(hind[0] + 1, hind[1], 8 * big, 7.4 * big, COAT);
  ink.limb([hind[0] + 4, hind[1] - 0.6], [chest[0] - 4, chest[1]], 6.4 * big, COAT);
  ink.blob(chest[0], chest[1] + 0.6, 8.4 * big, 8.4 * big, COAT);
  ink.limb([hind[0] + 7, hind[1] + 6 * big], [chest[0] - 4, chest[1] + 7 * big], 1.2, PALE);
  // His cloth: the side's colour, a star, a gold fringe.
  const seat = (hind[1] + chest[1]) / 2 - 7.4 * big;
  const deep = great ? 13 : 11;
  ink.pleats(seat, seat + deep, (t) => [27 + x - t - flow * t, 42 + x + t - flow * t], 'TUVX', wave);
  ink.limb([26 + x - flow, seat + deep], [43 + x - flow, seat + deep], 1, great ? ROSE : GOLD);
  for (let i = 0; i < 7; i++) ink.set(26.6 + x - flow + i * 2.7, seat + deep + 2, i % 2 ? 'G' : 'Y');
  stageStar(ink, [Math.round(34.6 + x - flow * 0.5), Math.round(seat + deep / 2 + 0.6)], great ? 5 : 4);
  leg([hind[0], hind[1] + 3], 21, false, false);
  leg([chest[0] - 2, chest[1] + 4], 46, true, false);
  const [hx, hy] = p.head ?? [0, 0];
  const eye: Pt = [
    chest[0] + 10 + flow + hx,
    chest[1] - (great ? 7.6 : 8) + hy + flow * 1.4 + pounce * 3 - rear * 2 + Math.sin(wave) * 0.5,
  ];
  // The ruff goes on before the lion can object.
  for (let i = 0; i < 7; i++) {
    const a = 1.1 + i * 0.36;
    const q: Pt = [eye[0] - 5 + Math.cos(a) * 11.6, eye[1] + 2 + Math.sin(a) * 11.6];
    ink.blob(q[0], q[1], 2.8, 2.8, i % 2 ? ROSE : PALE);
  }
  lionHead(ink, eye, great, pounce ? 1 : rear || p.gait !== undefined ? 0.5 : 0, wave);
  if (great) {
    // A small crown. He has never been told it is brass.
    const [x1, y1] = [eye[0] - 1, eye[1] - 7.4];
    ink.limb([x1 - 4, y1], [x1 + 4, y1], 1.1, GOLD);
    for (const o of [-4, 0, 4]) ink.limb([x1 + o, y1], [x1 + o, y1 - 3], 0.7, ['Y', 'Y', 'G']);
    ink.set(x1, y1, 'Q');
  }
}

export function performingLion(unit: string, coat: string, mane: string, great: boolean): SpriteDef {
  const floor = 62;
  return beast(
    unit,
    { ...carnivalKeys(unit), ...tones(coat, '0%&'), '@': { ramp: coat, tone: 2 }, ...tones(mane, '123') },
    {
      w: 96,
      h: 66,
      floor,
      anchor: [38, floor + 2],
      draw: (ink, p) => drawLion(ink, p, great, floor),
      down: (ink) => {
        for (const o of [22, 28, 46, 52]) ink.limb([o, floor - 5], [o + 7, floor - 2], 2.4, FAR_COAT);
        ink.limb([20, floor - 4], [8, floor - 1.4], 1.2, COAT);
        ink.blob(7, floor - 2, 2.8, 2, MANE);
        ink.blob(25, floor - 6, 8, 6.4, COAT);
        ink.limb([26, floor - 6], [48, floor - 6.6], 6, COAT);
        ink.pleats(floor - 13, floor - 3, (t) => [28 - t, 43 + t], 'TUVX', 0);
        lionHead(ink, [59, floor - 7], great, 0, 0);
        for (const o of [-1.4, 3.2])
          ink.limb([59 + o - 1, floor - 8], [59 + o + 1, floor - 7.6], 0.8, ['&', '@', '@']);
      },
    },
  );
}

/** On his hind legs, in a skirt and a fez, and light on his feet. */
function drawBear(ink: Ink, p: Pose, floor: number): void {
  const wave = p.wave ?? 0;
  const flow = p.flow ?? 0;
  const sink = Math.min(10, p.sink ?? 0);
  const x0 = 34 + (p.dx ?? 0);
  const hip: Pt = [x0, floor - 13 + sink];
  const chest: Pt = [x0 + 2 + (p.lean ?? 0), hip[1] - 14 + Math.max(0, sink - 6) * 0.4];
  for (const [side, d, t] of [
    [1, p.far, FAR_COAT],
    [-1, p.near, COAT],
  ] as const) {
    const foot: Pt = [x0 + side * 6 + (d?.[0] ?? 0), floor - 2 + (d?.[1] ?? 0)];
    const from: Pt = [hip[0] + side * 5, hip[1] + 1];
    const knee = joint(from, foot, 6.4, 6.4, -1);
    ink.limb(from, knee, 5, t);
    ink.limb(knee, foot, 3.8, t);
    ink.limb([foot[0] - 1, foot[1]], [foot[0] + 5, foot[1] + 0.2], 2.6, t);
    for (const c of [4, 6, 7.4]) ink.set(foot[0] + c, foot[1] + 2, 'W');
  }
  ink.blob(hip[0] - 0.4, hip[1] - 3, 13, 10.6, COAT);
  ink.limb(hip, chest, 10.6, COAT);
  ink.blob(hip[0] + 4, hip[1] - 5, 7.4, 8.4, PALE);
  // The waistcoat does not close, and has not for years.
  for (const side of [-1, 1]) {
    ink.limb([chest[0] + side * 7, chest[1] - 2], [hip[0] + side * 9 + 1.6, hip[1] - 4], 2.8, TEAM);
    ink.limb([chest[0] + side * 4.6 + 1, chest[1]], [hip[0] + side * 6.4 + 2, hip[1] - 4], 0.6, GOLD);
  }
  // The skirt.
  for (let i = 2; i >= 0; i--) {
    const r = 15 + i * 1.4;
    for (let j = -r; j <= r; j++) {
      const dip = (j / r) ** 2 * (3.6 - i * 0.6) + Math.sin(j * 0.9 + wave) * 0.7;
      const t = i % 2 ? PALE : ROSE;
      for (let d = 0; d < 3; d++)
        ink.set(
          hip[0] + j - flow,
          hip[1] + i * 2 + dip + d,
          d === 2 ? (i % 2 ? 'P' : 'W') : j < -4 ? t[0] : j < 8 ? t[1] : t[2],
        );
    }
  }
  ink.limb([hip[0] - 13, hip[1]], [hip[0] + 13, hip[1]], 1, GOLD);
  const over = new Ink(ink.w, ink.h, ink.floor);
  const beneath = (x: number, y: number): string => over.get(x, y) || ink.get(x, y);
  const paw = (i: Ink, side: 1 | -1, to: Pt, t: Tones): void => {
    const from: Pt = [chest[0] + side * 8.4, chest[1] + 1];
    const elbow = joint(from, to, 9, 9, side > 0 ? 1 : -1);
    i.limb(from, elbow, 4.4, t);
    i.limb(elbow, to, 3.8, t);
    i.blob(to[0], to[1], 4, 3.8, t);
    for (const c of [-2, 0, 2])
      i.limb([to[0] + 2.6, to[1] + c], [to[0] + 5, to[1] + c + 0.6], 0.6, ['W', 'W', 'z']);
    i.limb([to[0] - 3 * side, to[1] + 2.6], [to[0] - 5 * side, to[1] + 4], 1.4, GOLD);
  };
  // Arms out: this is the part with the waltz in it.
  const idle = p.main[0] === POUNCE.rest.main[0];
  const far: Pt = idle
    ? [chest[0] + 20, chest[1] - 3 + Math.sin(wave) * 2]
    : [chest[0] + p.main[0] + 3, chest[1] + p.main[1]];
  const near: Pt = idle ? [chest[0] - 17, chest[1] - 8 - Math.sin(wave) * 2] : [chest[0] - 16, chest[1] + 4];
  over.raise(1, (i) => paw(i, 1, far, FAR_COAT), beneath, DEEPER);
  const [hx, hy] = p.head ?? [0, 0];
  const [x, y]: Pt = [chest[0] + 2 + hx, chest[1] - 11 + hy + Math.sin(wave) * 0.4];
  for (let i = 0; i < 9; i++)
    over.blob(
      chest[0] - 10 + i * 2.7,
      chest[1] - 3.4 + Math.sin((i / 8) * Math.PI) * 2.6,
      2.6,
      2.6,
      i % 2 ? ROSE : PALE,
    );
  over.raise(
    1,
    (i) => {
      for (const o of [-6.6, 5]) {
        i.blob(x + o, y - 5, 3, 3, COAT);
        i.blob(x + o + 0.4, y - 4.6, 1.4, 1.4, ['M', 'M', 'N']);
      }
      i.blob(x, y, 8, 7.4, COAT);
      const open = p.main[0] > 17;
      if (open) i.limb([x + 4, y + 4], [x + 8, y + 6.4], 2, ROSE);
      i.blob(x + 6, y + 2, 4.6, 3.4, PALE);
      i.limb([x + 8, y - 0.4], [x + 10, y], 1.2, BLACK);
      i.limb([x + 5, y + 3.6], [x + 9, y + 3.4], 0.5, BLACK);
      if (open) for (const o of [5.4, 8.6]) i.set(x + o, y + 5, 'W');
      for (const o of [-1.4, 4]) {
        i.blob(x + o, y - 1.6, 1, 1.2, BLACK);
        i.set(x + o - 0.6, y - 2.4, 'W');
      }
      // The fez.
      i.form(y - 13, y - 6.6, (t) => [x - 3.4 - t * 1.4, x + 3 + t * 1.4], ROSE);
      i.limb([x - 4.4, y - 7], [x + 4, y - 7], 0.7, GOLD);
      i.limb([x, y - 13], [x - 6 - flow, y - 11.6 + Math.sin(wave) * 0.6], 0.6, GOLD);
      i.blob(x - 6 - flow, y - 9.8, 1.2, 1.8, GOLD);
    },
    beneath,
    DEEPER,
  );
  over.raise(1, (i) => paw(i, -1, near, COAT), beneath, DEEPER);
  over.each((px, py, ch) => ink.set(px, py, ch));
}

export function dancingBear(unit: string): SpriteDef {
  const floor = 70;
  return beast(
    unit,
    { ...carnivalKeys(unit), ...tones('horseChestnut', '0%&@'), ...tones('hairBrown', '123') },
    {
      w: 88,
      h: 74,
      floor,
      anchor: [34, floor + 2],
      draw: (ink, p) => drawBear(ink, p, floor),
      down: (ink) => {
        for (const o of [12, 18]) ink.limb([o + 6, floor - 6], [o - 6, floor - 2.6], 3.6, FAR_COAT);
        ink.blob(28, floor - 9, 14, 9, COAT);
        ink.limb([28, floor - 8], [44, floor - 7], 7.6, COAT);
        ink.limb([20, floor - 16], [22, floor - 1], 2.6, ROSE);
        ink.limb([17, floor - 15], [19, floor - 1], 1.2, PALE);
        ink.limb([34, floor - 14], [36, floor - 3], 3, TEAM);
        ink.limb([42, floor - 5], [30, floor - 2], 3.4, COAT);
        ink.blob(56, floor - 6.6, 8, 6.6, COAT);
        for (const o of [51, 60]) ink.blob(o, floor - 12.6, 2.6, 2.4, COAT);
        ink.blob(62, floor - 4, 4.4, 3, PALE);
        ink.limb([64.6, floor - 6], [66.4, floor - 6], 1.1, BLACK);
        for (const o of [55, 60]) ink.limb([o - 1, floor - 8], [o + 1, floor - 7.6], 0.6, BLACK);
        ink.form(floor - 6, floor, (t) => [72 - t, 78 + t], ROSE);
        ink.limb([71, floor - 0.6], [79, floor - 0.6], 0.7, GOLD);
      },
    },
  );
}
