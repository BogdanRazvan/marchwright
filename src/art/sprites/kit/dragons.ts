/**
 * Dragons (spec 0154): the Cult's own, from the whelp to the great one, the wyverns its riders sit on, and the egg
 * all of it is about. One anatomy, drawn from joints: a long neck, a deep chest, a tail that ends in a barb, and
 * wings of skin stretched between long fingers.
 *
 * Scales in 0 % & @, belly plates in Y G H, wing skin in 4 9 g, horns in W z d, fire in 1 2 3.
 */
import { anim, at, frame } from '../build';
import type { SpriteAnim, SpriteDef, SpriteFrame, SpriteKey, SpritePart, SpriteRole } from '../types';
import { beast } from './carnivalBeasts';
import { Ink, lerp, scatter, type Pt, type Tones } from './ink';
import { joint, type Pose } from './joints';

const SCALE: Tones = ['0', '%', '&'];
const FAR_SCALE: Tones = ['%', '&', '@'];
const BELLY: Tones = ['Y', 'G', 'H'];
const SKIN: Tones = ['4', '9', 'g'];
const FAR_SKIN: Tones = ['9', 'g', 'g'];
const HORN: Tones = ['W', 'z', 'd'];
const TEAM: Tones = ['T', 'U', 'V'];

const turn = (deg: number): Pt => [Math.sin((deg * Math.PI) / 180), -Math.cos((deg * Math.PI) / 180)];
const off = (p: Pt, deg: number, len: number): Pt => [p[0] + turn(deg)[0] * len, p[1] + turn(deg)[1] * len];
const inside = (x: number, y: number, poly: readonly Pt[]): boolean => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i] as Pt;
    const [xj, yj] = poly[j] as Pt;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

/**
 * A wing of skin on long fingers, off the shoulder. `dir` is the side it opens to, `open` 0 folded back to 1
 * raised, `size` its reach.
 */
export function skinWing(
  ink: Ink,
  root: Pt,
  dir: 1 | -1,
  size: number,
  open: number,
  skin: Tones,
  bone: Tones,
): void {
  const swing = (deg: number): number => dir * deg;
  const wrist = off(root, swing(lerp(74, 22, open)), size * 0.46);
  const fingers = [lerp(62, 12, open), lerp(88, 48, open), lerp(112, 84, open), lerp(136, 122, open)].map(
    (a, i) => off(wrist, swing(a), size * ([0.62, 0.72, 0.66, 0.5][i] as number)),
  );
  const heel: Pt = [root[0] + dir * size * 0.2, root[1] + size * 0.12];
  const edge: Pt[] = [root, wrist];
  fingers.forEach((tip, i) => {
    const next = fingers[i + 1] ?? heel;
    edge.push(tip, [
      lerp((tip[0] + next[0]) / 2, wrist[0], 0.26),
      lerp((tip[1] + next[1]) / 2, wrist[1], 0.26),
    ]);
  });
  edge.push(heel);
  const angle = (q: Pt): number => {
    const a = Math.atan2(dir * (q[0] - wrist[0]), -(q[1] - wrist[1]));
    return a < -0.6 ? a + Math.PI * 2 : a;
  };
  const rays = [...fingers, heel].map(angle);
  const xs = edge.map((q) => q[0]);
  const ys = edge.map((q) => q[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
      if (!inside(x, y, edge)) continue;
      const a = angle([x, y]);
      let f = 0.5;
      for (let i = 0; i + 1 < rays.length; i++) {
        const [from, to] = [rays[i] as number, rays[i + 1] as number];
        if (a >= from && a <= to) f = (a - from) / Math.max(0.01, to - from);
      }
      ink.set(x, y, f < 0.3 ? skin[2] : f < 0.74 ? skin[1] : skin[0]);
    }
  const r = Math.max(0.6, size * 0.028);
  for (const tip of fingers) ink.limb(wrist, tip, r, bone);
  ink.limb(root, wrist, r * 1.9, bone);
  ink.limb(wrist, off(wrist, swing(-30), size * 0.09), r * 0.8, HORN);
}

/** Fire: a tongue of it, `h` high, licking with `wave`. */
export function flame(ink: Ink, [x, y]: Pt, h: number, r: number, wave: number): void {
  for (const [k, t] of [
    [1, ['3', '3', '3']],
    [0.76, ['2', '2', '2']],
    [0.46, ['1', '1', '1']],
  ] as const) {
    ink.blob(x, y, r * k, r * k * 0.9, t);
    for (const o of [-0.5, 0, 0.55]) {
      const top = h * k * (o ? 0.66 : 1) * (0.86 + Math.sin(wave * 2 + o * 7) * 0.14);
      ink.leaf(
        [x + o * r * k, y + 1],
        [x + o * r * 1.3 * k + Math.sin(wave + o * 4) * 1.2, y - top],
        r * k * 0.6,
        t,
      );
    }
  }
}

/** Breath: a cone of it from the mouth, `len` long, falling a little. */
export function breath(ink: Ink, [x, y]: Pt, len: number, wave: number): void {
  for (const [k, t] of [
    [1, ['3', '3', '3']],
    [0.78, ['2', '2', '2']],
    [0.5, ['1', '1', '1']],
    [0.26, ['Y', 'Y', 'Y']],
  ] as const)
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      const l = len * k * (0.72 + scatter(i * 3 + Math.round(wave * 2)) * 0.28);
      const a = (u - 0.4) * 0.72;
      const tip: Pt = [x + Math.cos(a) * l, y + Math.sin(a) * l + 1];
      const mid: Pt = [x + Math.cos(a) * l * 0.55, y + Math.sin(a * 0.8) * l * 0.5];
      ink.limb([x, y], mid, 1 + len * 0.045 * k, t);
      ink.leaf(mid, tip, 1 + len * 0.05 * k, t);
    }
}

export interface HeadLook {
  readonly z: number;
  /** 0 nubs, 1 swept back, 2 a crown of them. */
  readonly horns: 0 | 1 | 2;
  readonly tones?: Tones;
  readonly far?: Tones;
  readonly eye?: Tones;
}

/** A dragon's head from the side, looking right, about the eye. */
export function dragonHead(ink: Ink, [x, y]: Pt, k: HeadLook, open: number): void {
  const { z } = k;
  const t = k.tones ?? SCALE;
  const far = k.far ?? FAR_SCALE;
  const p = (dx: number, dy: number): Pt => [x + dx * z, y + dy * z];
  const horn = (from: Pt, mid: Pt, tip: Pt, r: number, tone: Tones): void => {
    ink.limb(p(...from), p(...mid), r * z, tone);
    ink.limb(p(...mid), p(...tip), r * 0.62 * z, tone);
  };
  const DIM: Tones = ['z', 'd', 'D'];
  if (k.horns === 0) {
    horn([0, -4], [-1.6, -6.4], [-2.4, -8], 1.2, DIM);
    horn([-3, -3.4], [-5, -5.6], [-6, -7], 1.2, HORN);
  } else {
    horn([1, -4], [-6, -9.4], [-13, -9], 1.5, DIM);
    if (k.horns === 2) {
      horn([-4, 2], [-10, 3], [-14, 0.4], 1.3, DIM);
      horn([-3, -1], [-10, -3], [-16, -1.4], 1.4, HORN);
    }
    horn([-2, -3.4], [-9, -7], [-16.6, -5.4], 1.8, HORN);
  }
  // Frill at the hinge.
  for (const [dx, dy] of [
    [-6.4, 1.4],
    [-6.6, 4],
    [-4.4, 6.4],
  ] as const)
    ink.limb(p(-2, 2), p(dx, dy), 1 * z, far);
  const hinge = p(-0.6, 3);
  const chin = p(11.6 - open * 2, 4.6 + open * 5.6);
  ink.limb(hinge, chin, 1.7 * z, far);
  if (open > 0.3) {
    ink.limb([hinge[0] + 2 * z, hinge[1]], [chin[0] - 2 * z, chin[1] - 2 * z], 1.6 * z, ['2', '2', '3']);
    ink.limb([hinge[0] + 4 * z, hinge[1] + 0.4 * z], [chin[0] - 1.4 * z, chin[1] - 2.2 * z], 0.7 * z, [
      '1',
      '1',
      '1',
    ]);
  }
  ink.limb([chin[0] - 3 * z, chin[1] + 0.6 * z], [chin[0] - 5 * z, chin[1] + 3 * z], 0.8 * z, HORN);
  ink.blob(x - 0.6 * z, y, 5.6 * z, 4.6 * z, t);
  ink.limb(p(2, 0.4), p(11, 1.6), 2.9 * z, t);
  // The nose, higher than the snout behind it.
  ink.blob(...p(12, 0.2), 1.9 * z, 1.9 * z, t);
  ink.set(...p(12.8, 0), 'F');
  ink.limb(p(3, 4), p(13, 4), 0.55 * z, [far[2], far[2], far[2]]);
  for (const i of [5, 7.6, 10.2, 12.8])
    ink.limb(p(i, 4), p(i - 0.3, (i > 12 || i < 6) && k.horns ? 6.6 : 5.6), 0.55 * z, ['W', 'W', 'z']);
  ink.limb(p(1, -1.6), p(4, -0.4), 1.1 * z, k.eye ?? ['Y', 'Y', '2']);
  ink.set(...p(3, -0.8), 'F');
  // A brow that has never once been raised in doubt.
  ink.limb(p(-1.4, -3.4), p(5.6, -1.9), 0.95 * z, [t[0], t[1], far[2]]);
  ink.limb(p(4.6, -2.2), p(3, -4.4), 0.7 * z, HORN);
}

export interface DragonLook extends HeadLook {
  readonly legs: 2 | 4;
  /** Leg, trunk, depth of the chest, neck, wing and tail, in pixels. */
  readonly leg: number;
  readonly long: number;
  readonly deep: number;
  readonly neck: number;
  readonly wing: number;
  readonly tail: number;
  /** Gold plates over the brow and chest. */
  readonly barding?: boolean;
  /** Fire showing between the scales. */
  readonly molten?: boolean;
}

export interface DragonMarks {
  readonly saddle: Pt;
  readonly mouth: Pt;
  readonly eye: Pt;
}

/**
 * A whole dragon, its hips at `x`. `rider` is drawn once the body and wings are there and before the neck, so
 * whoever sits up there sits behind it.
 */
export function drawDragon(
  ink: Ink,
  x: number,
  floor: number,
  p: Pose,
  k: DragonLook,
  rider?: (m: Pt) => void,
): DragonMarks {
  const wave = p.wave ?? 0;
  const flow = p.flow ?? 0;
  const lunge = p.main[0] > 17 ? 1 : 0;
  const rear = p.main[1] < -5 ? 1 : 0;
  const gait = p.gait;
  const { deep, long } = k;
  const drop =
    gait !== undefined
      ? ([1, 0, -1.4, -2, -1, 0, 1.4, 1.4][gait] ?? 0)
      : Math.min(k.leg * 0.62, (p.sink ?? 0) * (k.leg / 16));
  const pitch = gait === undefined ? 0 : Math.sin((gait / 8) * Math.PI * 2) * deep * 0.16;
  const hip: Pt = [x + (p.dx ?? 0), floor - k.leg + drop - pitch + rear * 2];
  const chest: Pt = [
    hip[0] + long + lunge * deep * 0.4 - rear * 2,
    hip[1] - (k.legs === 2 ? deep * 0.8 : deep * 0.16) + pitch * 2 - rear * deep * 0.6 + lunge * deep * 0.2,
  ];
  const step = (o: number): Pt => {
    if (gait === undefined) return [0, 0];
    const g = ((gait + o) % 8) / 8;
    const s = k.leg * 0.62;
    return g < 0.5
      ? [s - g * 4 * s, 0]
      : [-s + (g - 0.5) * 4 * s, -Math.sin((g - 0.5) * Math.PI * 2) * k.leg * 0.34];
  };
  const thick = deep * 0.4;
  const leg = (from: Pt, at_: number, fore: boolean, far: boolean): void => {
    const [sx, sy] = step((fore ? 3 : 0) + (far ? 4 : 0));
    const claw = fore && lunge && !far;
    const foot: Pt = [
      at_ + sx + (far ? deep * 0.5 : 0) + (claw ? deep * 1.1 : 0),
      floor - 1.6 + sy - (claw ? k.leg * 0.4 : 0) - (fore ? rear * k.leg * (far ? 0.2 : 0.45) : 0),
    ];
    const t = far ? FAR_SCALE : SCALE;
    if (fore) {
      const knee = joint(from, foot, k.leg * 0.52, k.leg * 0.52, 1);
      ink.limb(from, knee, thick, t);
      ink.limb(knee, foot, thick * 0.72, t);
    } else {
      const hock: Pt = [foot[0] - k.leg * 0.24, foot[1] - k.leg * 0.36 + drop * 0.3];
      const bent = joint(from, hock, k.leg * 0.44, k.leg * 0.4, -1);
      const knee: Pt = [Math.max(bent[0], from[0] - 1), Math.max(bent[1], from[1] + 1)];
      ink.blob(from[0], from[1] + 1, thick * 1.7, thick * 1.7, t);
      ink.limb(from, knee, thick * 1.4, t);
      ink.limb(knee, hock, thick * 0.8, t);
      ink.limb(hock, foot, thick * 0.6, t);
    }
    ink.limb(
      [foot[0] - 0.4, foot[1]],
      [foot[0] + thick * 1.5, foot[1] + 0.2],
      Math.max(1.3, thick * 0.55),
      t,
    );
    for (const c of [1, 1.7, 2.3]) ink.set(foot[0] + thick * c, foot[1] + 1.4, 'W');
  };

  const flap =
    (gait !== undefined ? 0.62 + Math.sin((gait / 8) * Math.PI * 2) * 0.28 : 0.72 + Math.sin(wave) * 0.07) +
    rear * 0.26 -
    lunge * 0.18 -
    Math.min(0.6, (p.sink ?? 0) * 0.06);
  const shoulder: Pt = [chest[0] - deep * 0.5, chest[1] - deep * 0.6];
  skinWing(
    ink,
    [shoulder[0] + deep * 0.7, shoulder[1]],
    -1,
    k.wing * 0.94,
    Math.min(1.24, flap + 0.24),
    FAR_SKIN,
    FAR_SCALE,
  );
  leg([hip[0] + deep * 0.3, hip[1] + deep * 0.2], hip[0] + deep * 0.1, false, true);
  if (k.legs === 4) leg([chest[0] + deep * 0.2, chest[1] + deep * 0.4], chest[0] - deep * 0.1, true, true);

  // The tail, thinning to its barb.
  let from: Pt = [hip[0] - deep * 0.5, hip[1]];
  const n = 16;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const to: Pt = [
      hip[0] - deep * 0.5 - Math.sin(t * 1.9) * k.tail * 0.94,
      hip[1] +
        Math.sin(t * 2.5) * k.leg * 0.5 -
        t * t * k.leg * 0.74 +
        Math.sin(wave + t * 3.4) * t * 2.2 -
        flow * t * 3,
    ];
    ink.limb(from, to, Math.max(1, deep * 0.56 * (1 - t) + 0.6), SCALE);
    if (i % 2 && i < n - 1)
      ink.leaf(
        [to[0], to[1] - deep * 0.5 * (1 - t)],
        [to[0] - 2, to[1] - deep * 0.5 * (1 - t) - 2.4 - deep * 0.14],
        1,
        SKIN,
      );
    from = to;
  }
  const barb = 2.4 + deep * 0.34;
  ink.leaf([from[0] + 1, from[1]], [from[0] - barb * 1.2, from[1] - barb], barb * 0.6, SKIN);
  ink.leaf([from[0] + 1, from[1]], [from[0] - barb * 1.3, from[1] + barb * 0.5], barb * 0.5, SKIN);

  // The trunk.
  ink.blob(hip[0], hip[1], deep * 0.84, deep * 0.8, SCALE);
  ink.limb(hip, chest, deep * 0.8, SCALE);
  ink.blob(chest[0], chest[1], deep, deep, SCALE);
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const c: Pt = [lerp(hip[0] + deep * 0.3, chest[0] + deep * 0.5, t), lerp(hip[1], chest[1], t)];
    const r = deep * lerp(0.62, 0.7, t);
    ink.blob(c[0], c[1] + r * 0.8, deep * 0.3, deep * 0.3, i % 2 ? BELLY : ['G', 'G', 'H']);
  }
  // Scales catch the light in rows.
  for (let i = 0; i < 26; i++) {
    const t = scatter(i * 5 + 1);
    const c: Pt = [
      lerp(hip[0] - deep * 0.4, chest[0] + deep * 0.4, t),
      lerp(hip[1], chest[1], t) - deep * 0.6 + scatter(i * 7 + 2) * deep * 0.8,
    ];
    ink.set(c[0], c[1], i % 3 ? '&' : '0');
    ink.set(c[0] + 1, c[1] + (i % 3 ? 0 : 0), i % 3 ? '&' : '0');
  }
  if (k.molten)
    for (const [u, v, dx, dy] of [
      [0.1, -0.3, 3, 4],
      [0.45, -0.1, -3, 4],
      [0.8, -0.4, 3, 5],
      [1, 0.1, -3, 4],
    ] as const) {
      const q: Pt = [lerp(hip[0], chest[0], u), lerp(hip[1], chest[1], u) + v * deep];
      ink.limb(q, [q[0] + dx, q[1] + dy], 0.7, ['1', '2', '2']);
      ink.limb([q[0] + dx, q[1] + dy], [q[0] + dx * 0.3, q[1] + dy + 3], 0.5, ['2', '2', '3']);
    }
  // Spines down the back.
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const q: Pt = [
      lerp(hip[0] - deep * 0.4, shoulder[0] - deep * 0.5, t),
      lerp(hip[1], chest[1], t) - deep * 0.74,
    ];
    ink.leaf(q, [q[0] - 2.4, q[1] - 2 - deep * 0.22], 1.4, SKIN);
  }
  leg([hip[0], hip[1] + deep * 0.3], hip[0] - deep * 0.2, false, false);
  if (k.legs === 4) leg([chest[0] - deep * 0.1, chest[1] + deep * 0.5], chest[0] - deep * 0.5, true, false);
  skinWing(ink, shoulder, -1, k.wing, Math.min(1.1, flap), SKIN, SCALE);
  const saddle: Pt = [chest[0] - deep * 0.1, chest[1] - deep * 0.8];
  rider?.(saddle);

  // ---- neck and head ----
  const [hx, hy] = p.head ?? [0, 0];
  const lift = k.neck * (0.86 + rear * 0.2 - lunge * 0.44 - (gait === undefined ? 0 : 0.16));
  const eye: Pt = [
    chest[0] + deep * 0.5 + k.neck * ((k.legs === 2 ? 0.86 : 0.5) + lunge * 0.4 - rear * 0.24) + hx * k.z,
    Math.min(
      floor - 11 * k.z,
      chest[1] - deep * 0.3 - lift + hy * k.z * 1.4 + Math.sin(wave) * 0.6 + flow * 1.4 + (p.sink ?? 0) * 0.5,
    ),
  ];
  const bend: Pt = [chest[0] + deep * 0.9 - (1 - lunge) * k.neck * 0.06, lerp(chest[1], eye[1], 0.62) + 1];
  const curve = (t: number): Pt => [
    (1 - t) ** 2 * chest[0] + 2 * t * (1 - t) * bend[0] + t * t * (eye[0] - 2 * k.z),
    (1 - t) ** 2 * (chest[1] - deep * 0.2) + 2 * t * (1 - t) * bend[1] + t * t * eye[1],
  ];
  const girth = (t: number): number => lerp(deep * 0.78, 3.5 * k.z, t ** 0.7);
  for (let i = 0; i < 6; i++) {
    const t = 0.16 + i * 0.13;
    const [a, b] = [curve(t), curve(t + 0.06)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const out: Pt = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
    const r = girth(t);
    ink.leaf(
      [a[0] + out[0] * r * 0.7, a[1] + out[1] * r * 0.7],
      [a[0] + out[0] * (r + 2.6 + deep * 0.12) - 1, a[1] + out[1] * (r + 2)],
      1.4,
      SKIN,
    );
  }
  const steps = Math.max(10, Math.round(k.neck));
  for (let i = 0; i < steps; i++) ink.limb(curve(i / steps), curve((i + 1) / steps), girth(i / steps), SCALE);
  for (let i = 1; i < steps - 1; i++) {
    const t = i / steps;
    const [a, b] = [curve(t), curve(t + 0.05)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const out: Pt = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
    const r = girth(t);
    ink.blob(
      a[0] + out[0] * r * 0.62,
      a[1] + out[1] * r * 0.62,
      r * 0.4,
      r * 0.4,
      i % 3 === 0 ? ['H', 'H', 'H'] : BELLY,
    );
  }
  // Its side's colour, round the neck of something that agreed to it.
  const c = curve(0.3);
  const c2 = curve(0.42);
  const w: Pt = [-(c2[1] - c[1]), c2[0] - c[0]];
  const wl = Math.hypot(...w) || 1;
  const g = girth(0.34) + 0.6;
  for (const [q, t] of [
    [c, TEAM],
    [c2, ['U', 'V', 'X'] as Tones],
  ] as const)
    ink.limb(
      [q[0] - (w[0] / wl) * g, q[1] - (w[1] / wl) * g],
      [q[0] + (w[0] / wl) * g, q[1] + (w[1] / wl) * g],
      Math.max(1.4, deep * 0.2),
      t,
    );
  ink.blob(
    c2[0] + (w[0] / wl) * g * 0.6,
    c2[1] + (w[1] / wl) * g * 0.6 + 1,
    Math.max(1.3, deep * 0.2),
    Math.max(1.3, deep * 0.2),
    BELLY,
  );

  const open = lunge ? 1 : rear ? 0.6 : gait !== undefined ? 0.4 : 0;
  dragonHead(ink, eye, k, open);
  if (k.barding) {
    ink.limb([eye[0] - 3 * k.z, eye[1] - 4 * k.z], [eye[0] + 8 * k.z, eye[1] - 2 * k.z], 1.1 * k.z, BELLY);
    ink.leaf([eye[0] + 2 * k.z, eye[1] - 3.4 * k.z], [eye[0] - 2 * k.z, eye[1] - 10 * k.z], 1.6 * k.z, BELLY);
  }
  return { saddle, mouth: [eye[0] + 13 * k.z, eye[1] + 4 * k.z], eye };
}

/** The same dragon, at rest for good. */
export function fallenDragon(ink: Ink, x: number, floor: number, k: DragonLook): void {
  const { deep, long } = k;
  const y = floor - deep * 0.8;
  skinWing(ink, [x + long * 0.6, y - deep * 0.3], -1, k.wing * 0.7, 0.1, FAR_SKIN, FAR_SCALE);
  let from: Pt = [x - deep * 0.4, y + 1];
  for (let i = 1; i <= 10; i++) {
    const t = i / 10;
    const to: Pt = [x - deep * 0.4 - t * k.tail * 0.9, lerp(y + 1, floor - 1.4, Math.min(1, t * 2))];
    ink.limb(from, to, Math.max(1, deep * 0.5 * (1 - t) + 0.6), SCALE);
    from = to;
  }
  for (const o of [0.1, 0.9])
    ink.limb([x + long * o, y + 2], [x + long * o + k.leg * 0.6, floor - 1.6], deep * 0.32, FAR_SCALE);
  ink.blob(x, y, deep * 0.84, deep * 0.8, SCALE);
  ink.limb([x, y], [x + long, y], deep * 0.8, SCALE);
  ink.blob(x + long, y, deep * 0.94, deep * 0.8, SCALE);
  ink.limb([x + 2, floor - 1.6], [x + long, floor - 1.6], deep * 0.22, BELLY);
  const eye: Pt = [x + long + deep * 0.7 + k.neck * 0.72, floor - 6 * k.z];
  ink.limb([x + long, y], [eye[0] - 3 * k.z, eye[1] + 1], deep * 0.44, SCALE);
  ink.limb(
    [x + long + deep * 0.7, y - deep * 0.6],
    [x + long + deep * 0.9, floor - 2],
    Math.max(1.6, deep * 0.24),
    TEAM,
  );
  dragonHead(ink, eye, k, 0);
  ink.limb(
    [eye[0] + 0.6 * k.z, eye[1] - 1.4 * k.z],
    [eye[0] + 4.4 * k.z, eye[1] - 0.2 * k.z],
    1.1 * k.z,
    SCALE,
  );
  skinWing(ink, [x + long * 0.8, y - deep * 0.3], -1, k.wing * 0.8, -0.1, SKIN, SCALE);
}

/** A dragon with nobody on it. */
export function dragon(
  unit: string,
  keys: Readonly<Record<string, SpriteKey>>,
  k: DragonLook,
  stage: { readonly w: number; readonly h: number; readonly ax: number },
): SpriteDef {
  const floor = stage.h - 4;
  const x = stage.ax - k.long * 0.5;
  return beast(unit, keys, {
    w: stage.w,
    h: stage.h,
    floor,
    anchor: [stage.ax, floor + 2],
    fx: [stage.ax - 26 + k.long * 0.4, floor - 70],
    slashX: 62 + k.neck * 0.6,
    draw: (ink, p) => {
      const m = drawDragon(ink, x, floor, p, k);
      if (p.main[0] > 17) breath(ink, m.mouth, 9 + k.deep * 1.7, p.wave ?? 0);
    },
    down: (ink) => fallenDragon(ink, x, floor, k),
  });
}

// ---------- the egg ----------

const EGG = { w: 48, h: 42, floor: 38, x: 24 } as const;

function drawEgg(ink: Ink, glow: 0 | 1 | 2, broken: boolean): void {
  const { floor, x } = EGG;
  const coins = (seed: number, n: number, y: number, wide: number): void => {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const q: Pt = [x + (u - 0.5) * wide, y + scatter(i + seed) * 2.4];
      ink.blob(q[0], q[1], 2.6, 1.5, i % 3 ? BELLY : ['G', 'H', '8']);
      ink.set(q[0] - 0.6, q[1] - 0.6, 'Y');
    }
  };
  coins(3, 9, floor - 6, 32);
  const cy = floor - 16;
  const half = (y: number): number => {
    const v = (y - cy) / (y < cy ? 15.6 : 12);
    return Math.abs(v) > 1 ? -1 : 11.4 * Math.sqrt(1 - v * v) * (y < cy ? 1 - v * v * 0.12 : 1);
  };
  for (let y = cy - 16; y <= cy + 12; y++) {
    if (broken && y < cy + 1 + Math.abs(((x * 7 + y) % 5) - 2)) continue;
    const r = half(y);
    for (let i = -Math.floor(r); i <= r; i++) {
      if (broken && y < cy + 4 + (Math.abs(i) % 4) * 1.6 - Math.abs(i) * 0.3) continue;
      // Scales, a row at a time, each lapping the next.
      const row = Math.floor((y + 60) / 4);
      const v = (y + 60) % 4;
      const u = (((i + 60 + (row % 2) * 3) % 6) + 6) % 6;
      const lap = v === 3 ? u === 0 || u === 5 : v === 2 ? u === 0 : false;
      const lit = i + (y - cy) * 0.7;
      const base = lit < -7 ? 0 : lit < 5 ? 1 : 2;
      const shine = v === 0 && u === 2 && lit < 3 ? -1 : 0;
      ink.set(x + i, y, 'PQRS'.charAt(Math.max(0, Math.min(3, base + (lap ? 1 : shine)))));
    }
  }
  if (!broken) {
    const crack: readonly Pt[] = [
      [-1, -13],
      [2, -9],
      [-2, -5],
      [3, -1],
      [0, 3],
      [3, 6],
    ];
    const hot: Tones = glow === 2 ? ['Y', '1', '1'] : glow ? ['1', '2', '2'] : ['1', '2', '3'];
    crack.forEach((q, i) => {
      const next = crack[i + 1];
      if (next) ink.limb([x + q[0], cy + q[1]], [x + next[0], cy + next[1]], glow === 2 ? 1.3 : 0.9, hot);
    });
    ink.limb([x - 2, cy - 5], [x - 7, cy - 3], 0.6, hot);
    ink.limb([x + 3, cy - 1], [x + 8, cy - 4], 0.6, hot);
    if (glow) ink.limb([x - 7, cy - 3], [x - 8, cy + 2], 0.6, hot);
    if (glow === 2)
      for (const [dx, dy] of [
        [-9, -12],
        [9, -13],
        [12, -6],
        [-12, -5],
      ] as const)
        ink.set(x + dx, cy + dy, '2');
  } else {
    ink.limb([x + 13, floor - 6], [x + 18, floor - 3], 2, ['P', 'Q', 'R']);
    ink.limb([x - 17, floor - 4], [x - 13, floor - 6], 1.8, ['Q', 'R', 'S']);
  }
  // A cloth in its side's colour, and the hoard it sits on.
  ink.pleats(floor - 7, floor - 2, (t) => [x - 12 - t * 3, x + 11 + t * 3], 'TUVX', 0);
  coins(11, 11, floor - 2.6, 38);
  for (const [dx, ch] of [
    [-14, 'r'],
    [5, 'a'],
    [15, 'r'],
  ] as const)
    ink.blob(x + dx, floor - 3, 1.4, 1.4, [ch === 'r' ? 'P' : '1', ch === 'r' ? 'q' : '2', 'u']);
}

/** The egg: it rocks, it glows, and if they break it first that is all it ever does. */
export function dragonsEgg(unit: string, keys: Readonly<Record<string, SpriteKey>>): SpriteDef {
  const cut = (id: string, glow: 0 | 1 | 2, broken = false): { part: SpritePart; x: number; y: number } => {
    const ink = new Ink(EGG.w, EGG.h, EGG.floor);
    drawEgg(ink, glow, broken);
    const c = ink.toPart(id);
    if (!c) throw new Error('an egg is never nothing');
    return c;
  };
  const looks = [
    cut('egg_cold', 0),
    cut('egg_warm', 1),
    cut('egg_hot', 2),
    cut('egg_broken', 0, true),
  ] as const;
  const f = (n: 0 | 1 | 2 | 3, dx = 0, hold = 1, flash = false): SpriteFrame =>
    frame([at(looks[n].part.id, looks[n].x + dx, looks[n].y)], hold, flash);
  const flare = (contact?: number): SpriteAnim =>
    anim([f(1), f(2, 0, 2), f(2, 1), f(2, 0, 3), f(1, -1), f(0, 0, 2)], false, contact);
  const anims: Record<SpriteRole, SpriteAnim> = {
    idle: anim([f(0, 0, 6), f(0, 0, 4), f(1, 0, 2), f(0, 0, 6), f(1, 1, 2), f(0, 0, 3)], true),
    run: anim([f(0, 0, 3), f(0, 1, 3), f(1, 0, 3), f(0, -1, 3), f(0, 0, 2), f(1, 0, 2)], true),
    attack: flare(3),
    cast: flare(3),
    hit: anim([f(2, -1, 1, true), f(2, 1), f(1, -1), f(1, 1), f(0), f(0)], false),
    guard: flare(),
    death: anim([f(2, 1), f(2, -1), f(2, 1), f(3, 0, 2), f(3, 0, 4), f(3, 0, 6)], false),
    dodge: flare(),
    victory: anim([f(1), f(2, 0, 2), f(1), f(2, 0, 2), f(1), f(2, 0, 3)], false),
    stunned: anim([f(0, 0, 4), f(0, 1, 2), f(0, 0, 4), f(0, -1, 2), f(0, 0, 4), f(0)], true),
  };
  return {
    unit,
    keys,
    parts: looks.map((l) => l.part),
    size: { w: EGG.w, h: EGG.h },
    anchor: { x: EGG.x, y: EGG.floor + 2 },
    anims,
  };
}
