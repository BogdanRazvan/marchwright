/**
 * The act map's landmarks (spec 0075), drawn as an illuminated page: a lake, a wizard's tower, churches,
 * a windmill, standing stones, herds, orchard trees, haystacks, names in the margin's small caps and the
 * red and gilt border. Pure: positions in, SVG markup out. `mapScenery.ts` decides where they stand.
 */
import type { Season } from './mapScenery';

export const INK = '#4a3521';
const VELLUM = '#efe2c0';
const f1 = (v: number): string => (Math.round(v * 10) / 10).toString();
const ink = (w = 0.8): string => ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;

/** Seeded names: a lake, towns, castles, a tower and a wood. */
export const NAMES = {
  lake: ['Hollin Mere', 'Greywater', 'Swan Mere', 'Coldwater', 'Mirrormere', 'Black Tarn', 'Reedmere'],
  town: [
    'Thornby',
    'Ashford',
    'Wenlow',
    'Kettlebridge',
    'Harrowgate',
    'Oakham',
    'Brackenfold',
    'Millbury',
    'Stonehithe',
    'Fairwick',
  ],
  /** A siege's castle (spec 0097): never a town's name, so a castle is not taken for the town beside it. */
  castle: [
    'Ravenhold',
    'Greystone Keep',
    'Castle Dunmore',
    'Highwall',
    'Thornkeep',
    'Blackmoor Castle',
    'Eagle Crag',
    'Stonegarth',
    'Redmantle Keep',
    'Coldharbour Castle',
  ],
  tower: ['The Spire', 'Starwatch', 'The Hermitage', 'Moonhold'],
  fells: ['The Greyfells', 'Crag Moor', 'The Teeth', 'Highcairn', 'Ravenscar'],
  wood: ['Hob Wood', 'Wychwood', 'Greenhallow', 'Rook Wood', 'Old Mossy'],
} as const;

/** A closed curve through the points (Catmull-Rom as cubic Béziers). */
function closed(pts: readonly (readonly [number, number])[]): string {
  const n = pts.length;
  const P = (i: number): readonly [number, number] => pts[(i + n) % n] ?? [0, 0];
  let d = `M${f1(P(0)[0])} ${f1(P(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`;
  }
  return `${d}Z`;
}

/** The lake's outline: a wobbly ellipse. */
function lakeShape(x: number, y: number, rx: number, ry: number, k: number): [number, number][] {
  return Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2;
    const r = 1 + 0.08 * Math.sin(3 * a + k) + 0.05 * Math.sin(5 * a + k * 2);
    return [x + rx * r * Math.cos(a), y + ry * r * Math.sin(a)];
  });
}

/** The lake, with its season's life: skaters on the ice, ducks, a boat, or floating leaves. */
export function lake(
  x: number,
  y: number,
  rx: number,
  ry: number,
  k: number,
  season: Season,
  water: string,
  edge: string,
  shore: string,
  reed: string,
): string {
  const pts = lakeShape(x, y, rx, ry, k);
  const d = closed(pts);
  let o = `<path d="${d}" fill="none" stroke="${shore}" stroke-width="10" opacity=".5"/><path d="${d}" fill="${water}" stroke="${edge}" stroke-width="2.4"/><path d="${d}" fill="none"${ink(1.1)}/>`;
  o += `<ellipse cx="${f1(x - rx * 0.25)}" cy="${f1(y - ry * 0.3)}" rx="${f1(rx * 0.45)}" ry="${f1(ry * 0.18)}" fill="#fff" opacity=".22"/>`;
  for (let i = 0; i < 5; i++)
    o += `<path d="M${f1(x - rx * 0.6 + i * rx * 0.28)} ${f1(y + ry * (i % 2 ? 0.25 : -0.05))}h${f1(rx * 0.14)}" stroke="${INK}" stroke-width=".7" opacity=".45"/>`;
  if (season === 'winter') {
    o += `<path d="M${f1(x - rx * 0.6)} ${f1(y)}l${f1(rx * 0.25)} ${f1(-ry * 0.2)} ${f1(rx * 0.18)} ${f1(ry * 0.25)} ${f1(rx * 0.22)} ${f1(-ry * 0.15)}M${f1(x + rx * 0.1)} ${f1(y + ry * 0.4)}l${f1(rx * 0.16)} ${f1(-ry * 0.32)}" stroke="#fff" stroke-width="1.3" fill="none"/>`;
    for (const [dx, c] of [
      [-0.3, '#8e2e1c'],
      [0.3, '#2d3e7a'],
    ] as const)
      o += `<g transform="translate(${f1(x + rx * dx)} ${f1(y + ry * 0.15)})"><path d="M-7 3q7 3 14 0" stroke="#8aa6b8" stroke-width=".8" fill="none"/><rect x="-1.4" y="-7" width="2.8" height="7" rx="1" fill="${c}"${ink(0.4)}/><circle cy="-8.6" r="1.8" fill="#e6c2a0"${ink(0.4)}/></g>`;
    return `<g class="ml-lake">${o}</g>`;
  }
  if (season === 'summer')
    o += `<g transform="translate(${f1(x + rx * 0.25)} ${f1(y + ry * 0.2)})"><path d="M-10 0h20l-3.5 4.5h-13z" fill="#8a5a36"${ink(0.6)}/><path d="M0 0v-15" stroke="${INK}" stroke-width="1"/><path d="M0 -14l8 11h-8z" fill="#f6efe0"${ink(0.5)}/></g>`;
  if (season === 'spring')
    for (const [dx, dy] of [
      [-0.35, -0.1],
      [-0.2, 0.05],
      [0.4, 0.2],
    ] as const)
      o += `<g transform="translate(${f1(x + rx * dx)} ${f1(y + ry * dy)})"><ellipse rx="4" ry="2.2" fill="#fbf8ef"${ink(0.4)}/><circle cx="3" cy="-2.2" r="1.6" fill="#2f6b4a"/><path d="M4.3 -2.2l2 .4" stroke="#e7a43a" stroke-width="1"/></g>`;
  if (season === 'autumn')
    for (let i = 0; i < 6; i++)
      o += `<ellipse cx="${f1(x - rx * 0.5 + i * rx * 0.2)}" cy="${f1(y + ry * (((i * 7) % 5) / 5 - 0.4))}" rx="2.2" ry="1.2" fill="${i % 2 ? '#c8642a' : '#d9a03a'}" transform="rotate(${i * 40} ${f1(x - rx * 0.5 + i * rx * 0.2)} ${f1(y)})"/>`;
  // Reeds round the shore.
  pts
    .filter((_, i) => i % 3 === 1)
    .forEach(([a, b]) => {
      o += `<path d="M${f1(a - 2)} ${f1(b)}l-1 -6M${f1(a)} ${f1(b)}v-7M${f1(a + 2)} ${f1(b)}l1.5 -5" stroke="${reed}" stroke-width="1" fill="none"/>`;
    });
  return `<g class="ml-lake">${o}</g>`;
}

/** The wizard's tower: grey stone, a violet cone roof, a lit window and an orb that bobs beside it. */
export function tower(x: number, y: number, season: Season): string {
  const stone = '#a39c8c';
  const roof = season === 'winter' ? '#f4f7fb' : '#5b3f94';
  let o = `<ellipse cx="${f1(x + 4)}" cy="${f1(y + 2)}" rx="20" ry="6" fill="rgba(30,22,10,.22)"/><path d="M${f1(x - 15)} ${f1(y + 2)}c2-6 8-8 15-8s13 2 15 8z" fill="#8f887a"${ink(0.7)}/>`;
  o += `<path d="M${f1(x - 7)} ${f1(y - 1)}V${f1(y - 42)}h14V${f1(y - 1)}z" fill="${stone}"${ink(0.9)}/><path d="M${f1(x + 2)} ${f1(y - 1)}V${f1(y - 42)}h5V${f1(y - 1)}z" fill="#000" opacity=".14"/>`;
  for (let k = 1; k < 5; k++)
    o += `<path d="M${f1(x - 7)} ${f1(y - 1 - k * 8)}h14" stroke="${INK}" stroke-width=".5" opacity=".45"/>`;
  o += `<path d="M${f1(x - 9)} ${f1(y - 42)}h18v-4h-18z" fill="#8f887a"${ink(0.8)}/><path d="M${f1(x - 11)} ${f1(y - 46)}L${f1(x)} ${f1(y - 72)}L${f1(x + 11)} ${f1(y - 46)}z" fill="${roof}"${ink(0.9)}/><path d="M${f1(x)} ${f1(y - 72)}L${f1(x + 11)} ${f1(y - 46)}H${f1(x + 3)}z" fill="#000" opacity=".18"/>`;
  if (season === 'winter')
    o += `<path d="M${f1(x - 11)} ${f1(y - 46)}L${f1(x)} ${f1(y - 72)}L${f1(x + 11)} ${f1(y - 46)}" fill="none" stroke="#5b3f94" stroke-width="1.6"/>`;
  o += `<path d="M${f1(x)} ${f1(y - 72)}v-6" stroke="${INK}"/><path d="M${f1(x)} ${f1(y - 78)}l7 2.5-7 2.5z" fill="#c99a45"${ink(0.4)}/>`;
  o += `<circle cx="${f1(x)}" cy="${f1(y - 31)}" r="9" fill="#ffd66b" opacity=".16"/><path d="M${f1(x - 2.6)} ${f1(y - 28)}v-5.5a2.6 2.6 0 0 1 5.2 0v5.5z" fill="#ffd66b"${ink(0.4)}/><path d="M${f1(x - 2.2)} ${f1(y - 10)}v-4a2.2 2.2 0 0 1 4.4 0v4z" fill="${INK}"/>`;
  o += `<path d="M${f1(x - 5)} ${f1(y - 57)}l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#fff6c8"/>`;
  return `<g class="ml-tower">${o}</g>`;
}

/** The orb that floats by the tower (air layer, so it can bob). */
export const orb = (x: number, y: number): string =>
  `<g class="ml-orb"><circle cx="${f1(x + 14)}" cy="${f1(y - 58)}" r="6" fill="#b9a2ff" opacity=".25"/><circle cx="${f1(x + 14)}" cy="${f1(y - 58)}" r="2.6" fill="#b9a2ff"${ink(0.4)}/></g>`;

/** A church: nave, steeple with a cross, a round door. */
export function church(x: number, y: number, s: number, roof: string): string {
  const st = '#b0a898';
  return `<ellipse cx="${f1(x + s * 0.4)}" cy="${f1(y + 1)}" rx="${f1(s * 1.4)}" ry="${f1(s * 0.4)}" fill="rgba(30,22,10,.2)"/><rect x="${f1(x - s * 1.1)}" y="${f1(y - s)}" width="${f1(s * 1.6)}" height="${f1(s)}" fill="${st}"${ink()}/><path d="M${f1(x - s * 1.25)} ${f1(y - s)}L${f1(x - s * 0.3)} ${f1(y - s * 1.7)}L${f1(x + s * 0.65)} ${f1(y - s)}z" fill="${roof}"${ink()}/><rect x="${f1(x + s * 0.4)}" y="${f1(y - s * 1.8)}" width="${f1(s * 0.7)}" height="${f1(s * 1.8)}" fill="#c4bcac"${ink()}/><path d="M${f1(x + s * 0.32)} ${f1(y - s * 1.8)}L${f1(x + s * 0.75)} ${f1(y - s * 3.1)}L${f1(x + s * 1.18)} ${f1(y - s * 1.8)}z" fill="${roof}"${ink()}/><path d="M${f1(x + s * 0.75)} ${f1(y - s * 3.1)}v-4M${f1(x + s * 0.75 - 1.8)} ${f1(y - s * 3.1 - 2.6)}h3.6" stroke="${INK}" stroke-width=".9"/><path d="M${f1(x - s * 0.55)} ${f1(y)}v${f1(-s * 0.45)}a${f1(s * 0.16)} ${f1(s * 0.16)} 0 0 1 ${f1(s * 0.32)} 0v${f1(s * 0.45)}z" fill="${INK}"/><circle cx="${f1(x + s * 0.75)}" cy="${f1(y - s * 1.35)}" r="${f1(s * 0.14)}" fill="${INK}"/>`;
}

/** A windmill's body (land layer); its sails turn in the air layer (`sails`). */
export function windmill(x: number, y: number, cap: string): string {
  return `<ellipse class="ml-windmill" cx="${f1(x + 5)}" cy="${f1(y + 1)}" rx="14" ry="4" fill="rgba(30,22,10,.22)"/><path d="M${f1(x - 9)} ${f1(y)}L${f1(x - 6)} ${f1(y - 30)}H${f1(x + 6)}L${f1(x + 9)} ${f1(y)}z" fill="#efe2c2"${ink()}/><path d="M${f1(x - 7.5)} ${f1(y - 30)}a7.5 7 0 0 1 15 0z" fill="${cap}"${ink()}/><path d="M${f1(x - 2)} ${f1(y)}v-7a2 2 0 0 1 4 0v7z" fill="${INK}"/><rect x="${f1(x - 1.5)}" y="${f1(y - 21)}" width="3" height="3.5" fill="#6a5a3a"/>`;
}
export function sails(x: number, y: number, still: boolean): string {
  const sail = `<path d="M0 0L-2.6 -24H2.6z" fill="#f4ecd8"${ink(0.7)}/><path d="M-2 -7h4M-2.2 -13h4.4M-2.4 -19h4.8" stroke="${INK}" stroke-width=".5"/>`;
  return `<g transform="translate(${f1(x)} ${f1(y - 30)})"><g class="ml-sail${still ? ' still' : ''}">${[0, 90, 180, 270].map((r) => `<g transform="rotate(${r})">${sail}</g>`).join('')}<circle r="2.4" fill="#5a3d1e"${ink(0.4)}/></g></g>`;
}

/** A ring of standing stones on a worn patch of ground. */
export function stones(x: number, y: number, season: Season): string {
  let o = `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="22" ry="11" fill="rgba(74,53,33,.14)"/>`;
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2;
    const sx = x + Math.cos(a) * 16;
    const sy = y + Math.sin(a) * 8;
    o += `<rect x="${f1(sx - 2)}" y="${f1(sy - 8)}" width="4" height="8" rx="1" fill="${j % 2 ? '#9d978a' : '#b2ac9e'}"${ink(0.5)}/>`;
    if (season === 'winter')
      o += `<rect x="${f1(sx - 2)}" y="${f1(sy - 8)}" width="4" height="1.8" fill="#fff"/>`;
  }
  return `${o}<path d="M${f1(x - 5)} ${f1(y - 1)}h10v-3h-10z" fill="#8f887a"${ink(0.5)}/>`;
}

/** A cow (white with dark patches, or brown) or a sheep, facing left or right. */
export function beast(x: number, y: number, kind: 'cow' | 'sheep', brown: boolean, left: boolean): string {
  const f = left ? -1 : 1;
  if (kind === 'sheep')
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f} 1)"><ellipse cx="1" cy="1.6" rx="5" ry="1.4" fill="rgba(30,22,10,.18)"/><path d="M-3 0v2M2 0v2" stroke="#2a2420" stroke-width="1"/><circle cx="-2" cy="-2" r="2.6" fill="#fbfaf4"${ink(0.4)}/><circle cx="1" cy="-2.6" r="2.8" fill="#fbfaf4"${ink(0.4)}/><ellipse cx="4.6" cy="-2.4" rx="1.5" ry="1.2" fill="#2a2420"/></g>`;
  const c = brown ? '#8a5a36' : '#f8f5ee';
  return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f} 1)"><ellipse cx="1" cy="1.8" rx="6.2" ry="1.5" fill="rgba(30,22,10,.2)"/><path d="M-3.6 0v2.2M-1.6 0v2.2M2.2 0v2.2M3.8 0v2.2" stroke="#2a2420" stroke-width="1"/><rect x="-5" y="-4" width="10" height="4.6" rx="2" fill="${c}"${ink(0.5)}/>${brown ? '' : '<ellipse cx="-1.6" cy="-2.6" rx="1.8" ry="1.3" fill="#2a2420"/><ellipse cx="2.4" cy="-1" rx="1.2" ry="1" fill="#2a2420"/>'}<rect x="4" y="-5.4" width="3.2" height="3.2" rx="1.2" fill="${c}"${ink(0.5)}/><rect x="6" y="-3.6" width="1.6" height="1.4" rx=".6" fill="#e7b4a8"/></g>`;
}

/** A fenced pasture: grass, a rail fence with posts. */
export function pasture(
  x: number,
  y: number,
  w: number,
  h: number,
  ang: number,
  grass: string,
  winter: boolean,
): string {
  let o = `<rect x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="2" fill="${grass}" stroke="${winter ? '#8a7a6a' : '#7a5a36'}" stroke-width="1"/>`;
  const n = Math.max(4, Math.round(w / 10));
  for (let i = 0; i <= n; i++) {
    const u = -w / 2 + (i * w) / n;
    o += `<path d="M${f1(u)} ${f1(-h / 2 - 2)}v3.4M${f1(u)} ${f1(h / 2 - 1.4)}v3.4" stroke="#5a3d1e" stroke-width="1.3"/>`;
  }
  for (const v of [-h / 2, h / 2])
    o += `<path d="M${f1(-w / 2)} ${f1(v - 0.8)}H${f1(w / 2)}" stroke="#7a5a36" stroke-width=".7"/>`;
  return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(ang)})">${o}</g>`;
}

/** A small orchard tree: a round crown with fruit in summer and autumn, blossom in spring, bare in winter. */
export function fruitTree(x: number, y: number, season: Season, leaf: string): string {
  if (season === 'winter')
    return `<path d="M${f1(x)} ${f1(y)}v-5M${f1(x)} ${f1(y - 3)}l-3 -3M${f1(x)} ${f1(y - 4)}l3 -3" stroke="#5a3d1e" stroke-width="1.1" fill="none"/><ellipse cx="${f1(x)}" cy="${f1(y - 6)}" rx="3" ry="1.4" fill="#fff"/>`;
  const c = season === 'spring' ? '#f4d6de' : season === 'autumn' ? '#c8742a' : leaf;
  const fruit =
    season === 'summer' || season === 'autumn'
      ? `<circle cx="${f1(x + 1.4)}" cy="${f1(y - 6)}" r=".9" fill="#c0302a"/><circle cx="${f1(x - 1.6)}" cy="${f1(y - 4.6)}" r=".9" fill="#c0302a"/>`
      : '';
  return `<path d="M${f1(x)} ${f1(y)}v-3" stroke="#5a3d1e" stroke-width="1.2"/><circle cx="${f1(x)}" cy="${f1(y - 5.4)}" r="3.8" fill="${c}"${ink(0.5)}/>${fruit}`;
}

/** A haystack: a round bale in summer, a stook in autumn. */
export function haystack(x: number, y: number, season: Season): string {
  if (season === 'summer')
    return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="4.4" ry="3.3" fill="#e8c766"${ink(0.6)}/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.6" fill="none" stroke="${INK}" stroke-width=".5"/>`;
  if (season === 'autumn')
    return `<path d="M${f1(x - 5)} ${f1(y + 2)}a5 6 0 0 1 10 0z" fill="#d6a74c"${ink(0.6)}/><path d="M${f1(x - 2)} ${f1(y - 2)}h4" stroke="${INK}" stroke-width=".5"/>`;
  return '';
}

/** A name in the margin's small caps, haloed in vellum so it reads on any ground. */
export function label(x: number, y: number, text: string, size: number, italic: boolean): string {
  const face = italic ? "'IM Fell English', Georgia, serif" : "'IM Fell English SC', Georgia, serif";
  return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" font-family="${face}"${italic ? ' font-style="italic"' : ''} font-size="${size}" letter-spacing=".6" fill="${INK}" stroke="${VELLUM}" stroke-width="3.2" stroke-opacity=".85" paint-order="stroke">${text}</text>`;
}
/** How wide a label is, roughly, in px. */
export const labelWidth = (text: string, size: number): number => text.length * size * 0.56;

/** The page's border: a red band, a gilt rule, and a lapis roundel with a gilt star in each corner. */
export function border(w: number, h: number): string {
  const gilt = '#c99a45';
  let o = `<rect x="3" y="3" width="${f1(w - 6)}" height="${f1(h - 6)}" fill="none" stroke="#8e2e1c" stroke-width="6"/><rect x="9.5" y="9.5" width="${f1(w - 19)}" height="${f1(h - 19)}" fill="none" stroke="${gilt}" stroke-width="2.2"/><rect x="13" y="13" width="${f1(w - 26)}" height="${f1(h - 26)}" fill="none" stroke="${INK}" stroke-width=".6" opacity=".6"/>`;
  for (const [x, y] of [
    [22, 22],
    [w - 22, 22],
    [22, h - 22],
    [w - 22, h - 22],
  ] as const)
    o += `<g transform="translate(${f1(x)} ${f1(y)})"><circle r="14" fill="#2d3e7a" stroke="${gilt}" stroke-width="2"/><path d="M0 -10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="${gilt}"/></g>`;
  return o;
}

/** The vellum page's fibres, laid over the ground. */
export const fibres = (w: number, h: number): string =>
  `<defs><pattern id="ml-fibre" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M5 12l15 3M34 41l12-4M45 8l9 6M12 52l8-3M26 26l6 1" stroke="${INK}" stroke-width=".6" opacity=".22"/><circle cx="29" cy="20" r=".8" fill="${INK}" opacity=".25"/></pattern></defs><rect width="${f1(w)}" height="${f1(h)}" fill="url(#ml-fibre)"/>`;

const ROCK: Record<Season, [string, string]> = {
  spring: ['#a9a88a', '#6f6e58'],
  summer: ['#b8a582', '#7c6a4c'],
  autumn: ['#a88a6a', '#6e553e'],
  winter: ['#dfe6ec', '#9aa8b4'],
};

/** One inked peak seen from the south: a jagged ridge, a lit west face, a shaded east face cut by gullies,
 * and snow on the top when tall (always in winter). */
function peak(x: number, y: number, s: number, season: Season, r: () => number): string {
  const [lit, dark] = ROCK[season];
  const tx = x + (r() - 0.5) * s * 0.3;
  const ty = y - s;
  const wl = s * (0.75 + r() * 0.3);
  const wr = s * (0.75 + r() * 0.3);
  const ls: [number, number] = [x - wl * 0.5, y - s * (0.45 + r() * 0.15)];
  const rs: [number, number] = [x + wr * 0.55, y - s * (0.4 + r() * 0.2)];
  const out: [number, number][] = [
    [x - wl, y],
    ls,
    [tx - s * 0.08, ty + s * 0.08],
    [tx, ty],
    [tx + s * 0.1, ty + s * 0.12],
    rs,
    [x + wr, y],
  ];
  const face = `M${out.map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L')}Z`;
  const fx = x + s * 0.08;
  const shade = `M${f1(tx)} ${f1(ty)}L${f1(tx + s * 0.1)} ${f1(ty + s * 0.12)}L${f1(rs[0])} ${f1(rs[1])}L${f1(x + wr)} ${f1(y)}L${f1(fx)} ${f1(y)}L${f1(tx + s * 0.02)} ${f1(ty + s * 0.45)}Z`;
  const gullies = [0.3, 0.55, 0.78]
    .map((k) => {
      const gx = tx + (x + wr - tx) * k * 0.8;
      const gy = ty + s * (0.25 + k * 0.5);
      return `<path d="M${f1(gx)} ${f1(gy)}l${f1(s * 0.06)} ${f1(s * 0.22)}" stroke="${INK}" stroke-width=".8" opacity=".55"/>`;
    })
    .join('');
  const litLines = [0.35, 0.6]
    .map(
      (k) =>
        `<path d="M${f1(tx - s * 0.15 * k * 2)} ${f1(ty + s * (0.3 + k * 0.4))}l${f1(-s * 0.05)} ${f1(s * 0.14)}" stroke="${INK}" stroke-width=".6" opacity=".3"/>`,
    )
    .join('');
  const snowy = season === 'winter' || s > 40;
  const cap = snowy
    ? `<path d="M${f1(tx)} ${f1(ty)}L${f1(tx - s * 0.08)} ${f1(ty + s * 0.08)}L${f1(tx - s * 0.2)} ${f1(ty + s * 0.3)}l${f1(s * 0.08)} ${f1(-s * 0.04)}l${f1(s * 0.07)} ${f1(s * 0.09)}l${f1(s * 0.08)} ${f1(-s * 0.08)}l${f1(s * 0.09)} ${f1(s * 0.06)}l${f1(s * 0.06)} ${f1(-s * 0.1)}L${f1(tx + s * 0.1)} ${f1(ty + s * 0.12)}Z" fill="#f8fbfd"${ink(0.5)}/>`
    : '';
  return `<ellipse cx="${f1(x + s * 0.35)}" cy="${f1(y + 1)}" rx="${f1(s)}" ry="${f1(s * 0.15)}" fill="rgba(30,22,10,.2)"/><path d="${face}" fill="${lit}"/><path d="${shade}" fill="${dark}"/>${litLines}${gullies}${cap}<path d="${face}" fill="none"${ink(1)}/>`;
}

/** A range of peaks in an ellipse: small far peaks behind, tall near ones in front, foothills at the foot. */
export function mountains(
  x: number,
  y: number,
  rx: number,
  ry: number,
  season: Season,
  r: () => number,
): string {
  const parts: [number, string][] = [];
  const n = Math.max(3, Math.round(rx / 26));
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < n - row; i++) {
      const px = x - rx * 0.78 + ((i + 0.5 + row * 0.5) / n) * rx * 1.56 + (r() - 0.5) * 14;
      const mid = 1 - Math.abs(px - x) / rx;
      const py = y + (row === 0 ? -ry * 0.3 : ry * 0.3) + (r() - 0.5) * 10;
      const sz = (row === 0 ? 30 : 38) * (0.55 + mid * 0.7) + r() * 12;
      parts.push([py, peak(px, py, sz, season, r)]);
    }
  return `<g class="ml-fells">${parts
    .sort((a, b) => a[0] - b[0])
    .map((p) => p[1])
    .join('')}</g>`;
}

/** A low rounded hill with hachures on its shaded side. */
export function hill(x: number, y: number, s: number, season: Season): string {
  const fill = { spring: '#8fb85a', summer: '#98a84c', autumn: '#a08246', winter: '#f2f6f8' }[season];
  const d = `M${f1(x - s)} ${f1(y)}C${f1(x - s * 0.7)} ${f1(y - s * 0.7)} ${f1(x + s * 0.5)} ${f1(y - s * 0.75)} ${f1(x + s)} ${f1(y)}Z`;
  const hatch = [0.35, 0.55, 0.75]
    .map(
      (k) =>
        `<path d="M${f1(x + s * k)} ${f1(y - s * (0.5 - k * 0.45))}l${f1(s * 0.08)} ${f1(s * 0.14)}" stroke="${INK}" stroke-width=".7" opacity=".45"/>`,
    )
    .join('');
  return `<path d="${d}" fill="${fill}"${ink(0.8)}/><path d="M${f1(x + s * 0.15)} ${f1(y - s * 0.55)}C${f1(x + s * 0.55)} ${f1(y - s * 0.5)} ${f1(x + s * 0.85)} ${f1(y - s * 0.2)} ${f1(x + s)} ${f1(y)}L${f1(x + s * 0.3)} ${f1(y)}Z" fill="rgba(40,30,15,.26)"/>${hatch}`;
}

/**
 * A puffy cloud with an inked edge and a grey underside, centred on (0, 0) so it can drift. A rain or snow
 * cloud is heavier grey; `shade` is just its outline in one dark tone, for the shadow it casts.
 */
export function cloudPuff(
  s: number,
  r: () => number,
  tone: 'fair' | 'rain' | 'snow' | 'shade' = 'fair',
): string {
  const puffs: [number, number, number][] = [];
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1;
    puffs.push([
      t * s * 1.2,
      -Math.cos(t * 1.3) * s * 0.42 + (r() - 0.5) * s * 0.15,
      s * (0.42 + Math.cos(t * 1.2) * 0.33),
    ]);
  }
  const circles = (grow: number, dy = 0): string =>
    puffs.map(([cx, cy, pr]) => `<circle cx="${f1(cx)}" cy="${f1(cy + dy)}" r="${f1(pr + grow)}"/>`).join('');
  if (tone === 'shade') return `<g fill="#1e2818">${circles(0)}</g>`;
  const [under, top] =
    tone === 'rain'
      ? ['#6f747c', '#a3a8b0']
      : tone === 'snow'
        ? ['#a9b0b8', '#d6dbe0']
        : ['#d8d6cf', '#fffdf6'];
  return `<g fill="${INK}" opacity=".5">${circles(1.1)}</g><g fill="${under}">${circles(0)}</g><g fill="${top}">${circles(-0.5, -s * 0.12)}</g>`;
}
