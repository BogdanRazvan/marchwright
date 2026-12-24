/**
 * The Orc Warbands' war wolves (spec 0150), drawn from joints on the rider's frame: heavy in the shoulder, low
 * behind, a mane that stands up when it is angry and a mouth with too much in it. They bound: both hind legs
 * push, both fore legs land. Coat in 0 % & @, lit to dark; harness in the rider's letters; a b c burning blood.
 */
import { lerp, scatter, type Ink, type Pt, type Tones } from './ink';
import { joint, type Pose } from './joints';

const COAT: Tones = ['0', '%', '&'];
const FAR_COAT: Tones = ['%', '&', '@'];
const DARK: Tones = ['&', '@', '@'];
const IRON: Tones = ['5', '6', '7'];
const BONE: Tones = ['W', 'z', 'd'];
const FIRE: Tones = ['a', 'b', 'c'];
const TEAM: Tones = ['T', 'U', 'V'];

/** Where the rider sits when the wolf stands. */
export const WOLF_SEAT: Pt = [44, 53];
export function wolfDrop(p: Pose): number {
  if (p.gait !== undefined) return [1, 0, -2, -3, -2, 0, 2, 2][p.gait] ?? 0;
  const sink = p.sink ?? 0;
  return sink >= 7 ? sink * 1.7 : Math.min(3, sink * 0.7);
}

/** The head, turned to what it means to eat: `open` is the jaw. */
export function wolfHead(ink: Ink, [x, y]: Pt, star: 1 | 2 | 3, open: number, wave: number): void {
  for (const [dx, t] of [
    [2.4, FAR_COAT],
    [-2.6, COAT],
  ] as const) {
    ink.limb([x + dx, y - 4], [x + dx - 2.6, y - 11], 1.4, t);
    ink.limb([x + dx + 0.8, y - 4], [x + dx - 1.6, y - 8], 1.6, t);
  }
  // Lower jaw first, then the skull and muzzle over it.
  const hinge: Pt = [x + 2, y + 3];
  const chin: Pt = [x + 14 - open, y + 5 + open * 5];
  ink.limb(hinge, chin, 1.8, FAR_COAT);
  if (open > 0.2) ink.limb([hinge[0] + 2, hinge[1] - 0.5], [chin[0] - 2, chin[1] - 2], 1.2, ['P', 'Q', 'R']);
  for (let i = 0; i < 4; i++) {
    const t = 0.4 + i * 0.19;
    ink.limb(
      [lerp(hinge[0], chin[0], t), lerp(hinge[1], chin[1], t) - 1.4],
      [lerp(hinge[0], chin[0], t), lerp(hinge[1], chin[1], t) - 3.4],
      0.5,
      BONE,
    );
  }
  ink.blob(x, y, 7, 6, COAT);
  ink.limb([x + 4, y + 0.6], [x + 15, y + 1.6], 3.2, COAT);
  ink.limb([x + 6, y - 2.4], [x + 14, y - 1.2], 0.6, ['0', '0', '0']);
  ink.limb([x + 7, y + 3.4], [x + 15, y + 4], 0.8, ['@', '@', '@']);
  ink.blob(x + 17, y, 1.8, 1.6, ['F', 'F', 'F']);
  for (const i of [8, 11, 14.6])
    ink.limb([x + i, y + 4], [x + i - 0.3, y + 6.4 + (i === 14.6 ? 1 : 0)], 0.6, BONE);
  // The eye under a heavy brow.
  ink.limb([x + 2.4, y - 1.4], [x + 5, y - 0.6], 0.9, star === 3 ? ['a', 'a', 'b'] : ['Y', 'Y', 'Y']);
  if (star < 3) ink.set(x + 4, y - 1, 'F');
  ink.limb([x + 0.6, y - 3.4], [x + 6, y - 2], 0.8, DARK);
  if (star > 1) {
    // An iron plate down the brow, spiked.
    ink.limb([x - 3, y - 5], [x + 9, y - 2.8], 1.3, IRON);
    for (const i of [-1, 3, 7])
      ink.limb(
        [x + i, y - 5 + i * 0.16],
        [x + i - 1, y - 9 + i * 0.2],
        0.7,
        star === 3 ? FIRE : ['s', '5', '6'],
      );
  }
  if (star === 3)
    for (let i = 0; i < 3; i++)
      ink.set(x + 15 - i * 3, y + 9 + ((wave * 1.6 + i * 3) % 6), i % 2 ? 'b' : 'c');
}

export function drawWolf(ink: Ink, p: Pose, star: 1 | 2 | 3, floor: number): void {
  const wave = p.wave ?? 0;
  const flow = p.flow ?? 0;
  const drop = wolfDrop(p);
  const x = (p.dx ?? 0) * 0.6;
  const big = 1 + (star - 1) * 0.06;
  const pitch = p.gait === undefined ? 0 : Math.sin((p.gait / 8) * Math.PI * 2) * 2.4;
  const hind: Pt = [28 + x, 70 + drop - pitch];
  const chest: Pt = [61 + x, 65 + drop + pitch];

  const leg = (from: Pt, stand: number, fore: boolean, far: boolean): void => {
    const g = p.gait === undefined ? null : ((p.gait + (fore ? 3 : 0) + (far ? 0.8 : 0)) % 8) / 8;
    const reach =
      g === null
        ? (p.near?.[0] ?? 0) * (fore ? -0.5 : 0.5) + (fore && p.main[0] > 17 ? 4 : 0)
        : g < 0.5
          ? 15 - g * 58
          : -14 + (g - 0.5) * 58;
    const up =
      g === null ? Math.max(0, -(p.near?.[1] ?? 0)) : g < 0.5 ? 0 : Math.sin((g - 0.5) * Math.PI * 2) * 9;
    const foot: Pt = [stand + x + reach + (far ? 7 : 0), floor - 1.6 - up];
    const t = far ? FAR_COAT : COAT;
    if (fore) {
      const knee = joint(from, foot, 14, 14.6, -1);
      ink.limb(from, knee, 4.2 * big, t);
      ink.limb(knee, foot, 2.7 * big, t);
    } else {
      // Thigh, then the hock that points back.
      const hock: Pt = [foot[0] - 4.6, foot[1] - 9];
      const knee = joint(from, hock, 10.4, 9.6, -1);
      ink.limb(from, knee, 5.4 * big, t);
      ink.limb(knee, hock, 3, t);
      ink.limb(hock, foot, 2.1, t);
    }
    ink.limb([foot[0] - 0.4, foot[1]], [foot[0] + 4, foot[1] + 0.4], 2.1, t);
    for (const c of [2, 4, 6]) ink.set(foot[0] + c, foot[1] + 1.6, star === 3 ? 'b' : 'W');
  };

  leg([hind[0] + 4, hind[1] + 3], 27, false, true);
  leg([chest[0] + 3, chest[1] + 4], 59, true, true);
  // The brush.
  let from: Pt = [hind[0] - 6, hind[1] - 4];
  for (let i = 1; i <= 9; i++) {
    const t = i / 9;
    const to: Pt = [
      hind[0] - 6 - t * 17 - flow,
      hind[1] - 4 + t * (10 - flow * 4) + Math.sin(wave + t * 3) * 2 * t,
    ];
    ink.limb(from, to, 1.6 + Math.sin(t * Math.PI * 0.9) * 3, t > 0.75 ? (star === 3 ? FIRE : DARK) : COAT);
    from = to;
  }
  // Trunk: low haunch, tucked belly, great chest.
  ink.blob(hind[0] + 2, hind[1], 9.4 * big, 8.6 * big, COAT);
  ink.limb([hind[0] + 4, hind[1] - 1], [chest[0] - 4, chest[1]], 7.2 * big, COAT);
  ink.blob(chest[0], chest[1] + 1, 11.4 * big, 11.6 * big, COAT);
  for (let i = 0; i < 9; i++) {
    const bx = lerp(hind[0] + 6, chest[0] + 4, i / 8);
    ink.limb(
      [bx, lerp(hind[1], chest[1], i / 8) + 6 * big + (i > 5 ? 4 : 0)],
      [bx - 1.4, lerp(hind[1], chest[1], i / 8) + 9.4 * big + (i > 5 ? 4 : 0) + (i % 2)],
      1,
      DARK,
    );
  }
  const eye: Pt = [
    chest[0] + 17 + flow,
    chest[1] - 12 + (p.head?.[1] ?? 0) + flow * 2.6 + Math.sin(wave) * 0.6,
  ];
  ink.limb([chest[0] + 3, chest[1] - 3], [eye[0] - 3, eye[1] + 2], 7.4 * big, COAT);
  // The mane, in spikes from the skull to the withers.
  for (const [row, len] of [
    [0, 11],
    [1, 8],
  ] as const)
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const root: Pt = [
        lerp(eye[0] - 4, chest[0] - 9, t),
        lerp(eye[1] - 3, chest[1] - 8, t) + row * 6 + Math.sin(t * Math.PI) * -1,
      ];
      const reach = len * (0.8 + scatter(i + row * 11) * 0.5);
      const tip: Pt = [
        root[0] - reach * 0.8 - flow * 1.6,
        root[1] - reach * (row ? -0.5 : 0.55) + Math.sin(wave + i) * 0.8,
      ];
      ink.limb(root, [lerp(root[0], tip[0], 0.6), lerp(root[1], tip[1], 0.6)], 2.2, row ? COAT : FAR_COAT);
      ink.limb(
        [lerp(root[0], tip[0], 0.6), lerp(root[1], tip[1], 0.6)],
        tip,
        1,
        star === 3 && !row ? FIRE : row ? COAT : FAR_COAT,
      );
    }
  if (star === 3)
    // The mane burns.
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const root: Pt = [lerp(eye[0] - 5, chest[0] - 12, t), lerp(eye[1] - 4, chest[1] - 7, t)];
      const up = 6 + 4 * Math.sin(wave * 2 + i * 2.1);
      ink.limb(root, [root[0] - 3 - flow, root[1] - up * 0.6], 2, ['b', 'c', 'c']);
      ink.limb([root[0] - 3 - flow, root[1] - up * 0.6], [root[0] - 6 - flow * 2, root[1] - up], 0.9, [
        'b',
        'b',
        'c',
      ]);
      ink.blob(root[0], root[1] - 1, 1.2, 1.2, ['a', 'a', 'b']);
    }
  leg([hind[0], hind[1] + 3], 24, false, false);
  leg([chest[0] - 2, chest[1] + 4], 56, true, false);
  // Harness: a girth, and a cloth in the side's colour.
  const seat = hind[1] * 0.5 + chest[1] * 0.5 - 8 * big;
  ink.pleats(
    seat,
    seat + 13 + star * 1.4,
    (t) => [35 + x - t * 2 - flow * t, 53 + x + t * 2 - flow * t + Math.sin(wave + t * 3) * t],
    'TUVX',
    wave,
  );
  // A hide hem with teeth hung from it, one more to each star.
  const hem = seat + 13 + star * 1.4;
  const left = 33 + x - flow;
  const right = 55 + x - flow + Math.sin(wave + 3);
  ink.limb([left + 1, hem - 1], [right - 1, hem - 1], 1, ['1', '2', '3']);
  for (let i = 0; i < 3 + star; i++) {
    const tx = lerp(left + 2, right - 2, i / (2 + star));
    ink.limb([tx, hem + 0.6], [tx - flow * 0.4, hem + 2.4], 0.6, ['z', 'z', 'd']);
  }
  for (let i = 30; i < 60; i++) {
    const y = Math.round(seat + 13 + star * 1.4);
    if ('TUVX'.includes(ink.get(i + x, y) || '-')) {
      ink.set(i + x, y, i % 3 ? 'P' : 'W');
      if (i % 3 === 0 && star > 1) ink.set(i + x, y + 1, 'z');
    }
  }
  ink.limb([chest[0] - 7, chest[1] - 8], [chest[0] + 5, chest[1] + 10], 1.2, ['L', 'M', 'N']);
  if (star > 1) {
    // Skulls on the breast strap.
    for (const t of [0.35, 0.75]) {
      const s: Pt = [lerp(chest[0] - 7, chest[0] + 5, t), lerp(chest[1] - 8, chest[1] + 10, t)];
      ink.blob(s[0], s[1], 2.6, 2.4, BONE);
      ink.set(s[0] - 1, s[1], 'F');
      ink.set(s[0] + 1, s[1], 'F');
    }
  }
  ink.limb([eye[0] - 8, eye[1] - 1], [eye[0] - 4, eye[1] + 7], 1.6, TEAM);
  wolfHead(ink, eye, star, (p.main[0] > 17 ? 1 : 0.35) + (p.gait !== undefined ? 0.25 : 0), wave);
}

/** Down on its side, still showing its teeth. */
export function fallenWolf(ink: Ink, star: 1 | 2 | 3, x: number, floor: number): void {
  ink.limb([x + 4, floor - 3], [x - 12, floor - 1.4], 3, COAT);
  for (const o of [6, 12, 34, 40]) ink.limb([x + o, floor - 5], [x + o + 9, floor - 1.6], 2.2, FAR_COAT);
  ink.blob(x + 6, floor - 7, 9, 7.4, COAT);
  ink.limb([x + 6, floor - 7], [x + 32, floor - 8], 7, COAT);
  ink.blob(x + 32, floor - 8.6, 10, 8.6, COAT);
  ink.pleats(floor - 15, floor - 3, (t) => [x + 11 - t, x + 26 + t], 'TUVX', 0);
  wolfHead(ink, [x + 48, floor - 6.4], star === 3 ? 2 : star, 0, 0);
  ink.limb([x + 50, floor - 8], [x + 53, floor - 7], 0.8, DARK);
}
