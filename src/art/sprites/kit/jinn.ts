/**
 * The spirits of the Sun Sultanate (spec 0147): a trunk of muscle that trails off into turning smoke. The djinn
 * are drawn whole by `sultan.ts`; the Master of Djinn's rise out of his lamp with the same hand, smaller.
 * Skin a b c = turquoise, lit to dark; gold G H I J; h i j the hair.
 */
import { part } from '../build';
import { lerp, type Ink, type Pt, type Tones } from './ink';
import { joint } from './joints';

const art = (block: string): readonly string[] => part('', block).rows;
const FLESH: Tones = ['a', 'b', 'c'];
const FAR_FLESH: Tones = ['b', 'c', '='];
const GOLD: Tones = ['G', 'H', 'I'];

/** Its face, 13 wide: a heavy brow, long ears, eyes like coals. */
const FACE = art(`
  ....aaaaaa....
  ...aaaaaaabb..
  a..aaaaaabbb..
  aa.====a===b.b
  .abWKObbWKObbc
  ..aaabaabbbbc.
  ..Ybabbbbbbc..
  .Y.bb====bcc..
  .Y..bbWWbcc...
  .....bbbcc....
`);
const TOPKNOT = {
  at: [1, -8],
  rows: art(`
    ...hhh.....
    ..hhhhi....
    .hhi.hi....
    .hi..GHH...
    .h...GGH...
    .....hhi...
    ....hhhii..
    ...hhhhhii.
    ..hh....ii.
  `),
} as const;
const HORNS = {
  at: [-4, -9],
  rows: art(`
    .W..................W.
    WW..................Wd
    Wz.......K.K.K......zd
    WWz......G.G.G.....zzd
    .WWz....GGGGGHH...zzd.
    ..WWz..GGKGGHKHH.zzd..
    ...WWzGGGGGGHHHHHzd...
    ....WWGHHHHHHHIIId....
    .....d...........d....
  `),
} as const;
const CIRCLET = {
  at: [0, -7],
  rows: art(`
    .....hh......
    .....hhi.....
    ....GGHH.....
    ....hhii.....
    ...hhhiii....
    ..hhhhhiii...
    ..GGGKGHHH...
  `),
} as const;

export interface Spirit {
  /** Between the shoulders. */
  readonly chest: Pt;
  /** Where the smoke comes from. */
  readonly tip: Pt;
  readonly size: number;
  readonly star: 1 | 2 | 3;
  readonly wave: number;
  readonly head?: Pt;
  /** Far then near; a second pair for the greatest. */
  readonly hands: readonly Pt[];
  /** A sash in the side's colour. */
  readonly sash: boolean;
}

/** Smoke from its narrow end up to where it is widest, light turning round it. */
export function smoke(ink: Ink, from: Pt, to: Pt, wide: number, wave: number, tones = 'abc='): void {
  const n = Math.max(8, Math.ceil(Math.abs(from[1] - to[1]) * 1.6));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const r = 0.7 + wide * t ** 1.3;
    const m: Pt = [
      lerp(from[0], to[0], t ** 0.8) + Math.sin(t * 5.4 + wave) * 4.2 * t * (1 - t) * 2.2,
      lerp(from[1], to[1], t),
    ];
    for (let x = -r; x <= r; x += 0.5) {
      const u = x / r;
      const band = Math.sin(t * 13 - u * 1.5 - wave);
      const shade = 1.2 + u * 1.2 - band * 0.8;
      ink.set(m[0] + x, m[1], tones.charAt(Math.max(0, Math.min(3, Math.round(shade)))));
    }
  }
}

function arm(ink: Ink, from: Pt, to: Pt, s: number, far: boolean, star: number): void {
  const reach = Math.min(9 * s, Math.max(6.6 * s, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.5 + 1));
  const elbow = joint(from, to, reach, reach, from[0] < to[0] === far ? 1 : -1);
  const t = far ? FAR_FLESH : FLESH;
  ink.blob(from[0], from[1], 4.2 * s, 4 * s, t);
  ink.limb(from, elbow, 3.4 * s, t);
  ink.limb(elbow, to, 2.7 * s, t);
  const cuff = (f: number): Pt => [lerp(elbow[0], to[0], f), lerp(elbow[1], to[1], f)];
  ink.limb(cuff(star > 1 ? 0.3 : 0.55), cuff(0.8), 3 * s, far ? ['H', 'I', 'J'] : GOLD);
  if (star > 1) ink.limb(cuff(0.5), cuff(0.56), 3 * s, FAR_FLESH);
  ink.blob(to[0], to[1], 2.9 * s, 2.7 * s, t);
}

export function drawSpirit(ink: Ink, g: Spirit): void {
  const { size: s, star, wave } = g;
  const [cx, cy] = g.chest;
  const waist: Pt = [cx - 1, cy + 13 * s];
  smoke(ink, g.tip, [waist[0], waist[1] + 1], 6.2 * s, wave);
  const wide = 9.4 * s;
  const far: Pt = [cx + wide, cy + 3.8 * s];
  const near: Pt = [cx - wide, cy + 3.8 * s];
  if (g.hands[2] && g.hands[3]) {
    arm(ink, [far[0] - 1, far[1] + 3], g.hands[2], s * 0.9, true, star);
    arm(ink, [near[0] + 1, near[1] + 3], g.hands[3], s * 0.9, true, star);
  }
  if (g.hands[0]) arm(ink, far, g.hands[0], s, true, star);
  // The trunk: shoulders, two slabs of chest, a belly in blocks.
  ink.form(
    cy,
    waist[1] + 1,
    (t) => {
      const half = lerp(wide, 5.2 * s, t ** 0.9);
      return [cx - half - t, cx + half - 1 - t];
    },
    FLESH,
  );
  ink.blob(cx - 4 * s, cy + 3.6 * s, 4.2 * s, 3.2 * s, ['a', 'a', 'b']);
  ink.blob(cx + 4 * s, cy + 3.6 * s, 4 * s, 3.2 * s, ['a', 'b', 'c']);
  for (let x = -7; x <= 6; x++)
    if (Math.abs(x) > 0) ink.set(cx + x * s, cy + 7 * s + (Math.abs(x) > 5 ? -1 : 0), '=');
  ink.limb([cx - 0.4, cy + 2], [cx - 0.8, waist[1] - 2], 0.4, ['c', 'c', '=']);
  for (const f of [0.68, 0.86])
    for (const x of [-3, -2, 2, 3]) ink.set(cx - 0.6 + x * s, lerp(cy, waist[1], f), 'c');
  if (star > 1)
    // A broad collar of gold.
    for (let i = -7; i <= 7; i++) {
      const y = cy + 3.4 * s - (i * i) / 16;
      ink.set(cx + i * s, y, i % 3 ? 'H' : 'K');
      ink.set(cx + i * s, y - 1, 'G');
    }
  if (g.sash) {
    ink.limb([waist[0] - 5.6 * s, waist[1] - 0.6], [waist[0] + 5 * s, waist[1] - 0.6], 1.9, ['T', 'U', 'V']);
    // Its two ends stream in the smoke.
    for (const [o, len] of [
      [-3.4, 14],
      [1.6, 11],
    ] as const)
      for (let i = 0; i < len * s; i++) {
        const t = i / (len * s);
        const x = waist[0] + o * s - t * 5 + Math.sin(wave + t * 4) * t * 2;
        ink.limb([x, waist[1] + i], [x + 4.6 * s, waist[1] + i], 0.6, t > 0.86 ? GOLD : ['T', 'U', 'V']);
      }
    ink.blob(waist[0] - 1, waist[1] - 0.6, 2.2, 2.2, GOLD);
    ink.set(waist[0] - 1, waist[1] - 1, 'K');
  }
  // The head, a neck like a bull's under it.
  const [hx, hy] = g.head ?? [0, 0];
  const [x, y] = [Math.round(cx) - 6 + hx, Math.round(cy) - 9 + hy];
  ink.limb([cx, cy + 1], [cx + hx * 0.5, cy - 2], 4 * s, FAR_FLESH);
  ink.stamp(FACE, x, y);
  const gear = star === 1 ? TOPKNOT : star === 2 ? CIRCLET : HORNS;
  ink.stamp(gear.rows, x + gear.at[0] + (star === 1 ? 1 : 0), y + gear.at[1]);
  // A beard: a tuft, a braid in a ring, or open fire.
  const chin: Pt = [x + 6.5, y + 9];
  if (star === 3)
    for (let i = -4; i <= 4; i++)
      ink.limb(
        [chin[0] + i, chin[1] - (Math.abs(i) > 2 ? 2 : 0)],
        [
          chin[0] + i * 0.9 + Math.sin(wave + i) * 0.8,
          chin[1] + 7 - Math.abs(i) * 1.1 + Math.sin(wave * 2 + i * 2),
        ],
        0.9,
        Math.abs(i) > 2 ? ['O', 'q', 'q'] : Math.abs(i) > 0 ? ['O', 'O', 'q'] : ['K', 'K', 'O'],
      );
  else {
    ink.limb([chin[0] - 1, chin[1]], [chin[0], chin[1] + (star === 2 ? 5 : 2.6)], 1.3, ['h', 'i', 'j']);
    if (star === 2) ink.limb([chin[0] - 1.4, chin[1] + 3], [chin[0] + 1.4, chin[1] + 3], 0.7, GOLD);
  }
  if (g.hands[1]) arm(ink, near, g.hands[1], s, false, star);
}

/** An oil lamp, its spout to the right; `x`, `y` its foot. */
export const LAMP = art(`
  .....GG.......
  .....GH.......
  .HH.GGHH....GG
  G..GGYGHHH.GGH
  G.GGYGGHHHHHH.
  .HHGGGGHHHHI..
  ...GGHHHHII...
  .....GHI......
  ....GGHHI.....
`);
/** A small one, for the hand. */
export const HAND_LAMP = art(`
  ...GG.....
  .HGGHH..GG
  G.GYGHHHHH
  .HGGHHHHI.
  ...GHII...
  ..GGHHI...
`);
