/**
 * Placeholder-art generator: npm run assets [-- --force]
 * Writes one SVG per unit, item, map node type and trait to src/assets/<folder>/<id>.svg, using
 * only theme colours. Existing files are skipped unless --force is passed, so hand-made art is
 * never clobbered.
 */
import { itemArtSvg } from '../art/itemArt';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contentDb } from '../content';
import type { ItemDef, NodeType, TraitDef } from '../core/defs';
import { escapeXml, hashId } from '../assets/placeholder';
import { factionColors, nodeColors, palette, tierColors } from '../ui/theme';

const force = process.argv.includes('--force');
const assetsDir = fileURLToPath(new URL('../assets/', import.meta.url));
const INK = palette.ink;
const SERIF = "Georgia, 'Times New Roman', serif";

// ---------------------------------------------------------------- helpers

const f = (x: number): string => (Math.round(x * 100) / 100).toString();

function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Linear blend of two hex colours; t = 0 gives a, t = 1 gives b. */
function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  const c = (x: number, y: number): string =>
    Math.round(x + (y - x) * t)
      .toString(16)
      .padStart(2, '0');
  return `#${c(ar, br)}${c(ag, bg)}${c(ab, bb)}`;
}

const darken = (c: string, t: number): string => mix(c, INK, t);
const lighten = (c: string, t: number): string => mix(c, palette.parchment, t);
const tierColor = (tier: number): string =>
  tierColors[Math.min(Math.max(tier, 1), tierColors.length) - 1] ?? palette.dust;

function svg(size: number, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>\n`;
}

/** Place a glyph drawn in a 0..100 box at (x, y) with the given size. */
const place = (x: number, y: number, size: number, glyph: string): string =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${f(size / 100)})">${glyph}</g>`;

/** Glyph shapes keep a constant outline width however they are scaled. */
const NS = 'vector-effect="non-scaling-stroke"';
const shape = (tag: string, attrs: string, fill: string, sw = 1.5): string =>
  `<${tag} ${attrs} fill="${fill}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" ${NS}/>`;
const line = (d: string, color: string, sw: number, opacity = 1): string =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"${opacity < 1 ? ` stroke-opacity="${opacity}"` : ''} ${NS}/>`;
/** A stroke with a dark outline: the ink line underneath, the colour on top. */
const inkedLine = (d: string, color: string, sw: number): string =>
  line(d, INK, sw + 2.5) + line(d, color, sw);

function starPoints(n: number, cx: number, cy: number, ro: number, ri: number, rot = -Math.PI / 2): string {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? ro : ri;
    const a = rot + (Math.PI / n) * i;
    pts.push(`${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`);
  }
  return pts.join(' ');
}

const letterGlyph = (text: string, color: string): string =>
  `<text x="50" y="50" dy="0.35em" text-anchor="middle" font-family="${SERIF}" font-weight="bold" font-size="${text.length > 1 ? 44 : 64}" fill="${color}" stroke="${INK}" stroke-width="3" paint-order="stroke">${escapeXml(text)}</text>`;

const initialOf = (s: string): string => (/[a-z0-9]/i.exec(s)?.[0] ?? '?').toUpperCase();

// ---------------------------------------------------------------- faction emblems (0..100 box)

const factionEmblemArt: Record<string, (c: string) => string> = {
  // Cross pattee on a kite shield.
  templars: (c) =>
    shape('path', 'd="M14 10H86V46C86 70 70 86 50 94C30 86 14 70 14 46Z"', darken(c, 0.25), 2) +
    shape('path', 'd="M44 18H56L54 40L76 38V50L54 48L56 80H44L46 48L24 50V38L46 40Z"', lighten(c, 0.25), 1.8),
  // Four-point arcane star inside a ring.
  mages: (c) =>
    line('M50 50m-38 0a38 38 0 1 0 76 0a38 38 0 1 0 -76 0', lighten(c, 0.2), 2, 0.8) +
    shape('polygon', `points="${starPoints(4, 50, 50, 44, 11)}"`, c, 2) +
    shape('circle', 'cx="50" cy="50" r="8"', lighten(c, 0.5), 1.5),
  // Rising sun: a disc with twelve rays.
  empire: (c) =>
    shape('polygon', `points="${starPoints(12, 50, 50, 46, 30, -Math.PI / 2)}"`, c, 2) +
    shape('circle', 'cx="50" cy="50" r="22"', lighten(c, 0.25), 2),
  // Northmen (spec 0033): a six-armed snowflake over a round shield.
  northmen: (c) =>
    shape('circle', 'cx="50" cy="50" r="42"', darken(c, 0.3), 2) +
    inkedLine(
      'M50 14V86M19 32L81 68M19 68L81 32M50 24L42 16M50 24L58 16M50 76L42 84M50 76L58 84',
      lighten(c, 0.55),
      3,
    ) +
    shape('circle', 'cx="50" cy="50" r="7"', lighten(c, 0.3), 1.5),
  // The Barrow Host (spec 0050): a skull over a grave mound.
  barrow: (c) =>
    shape('path', 'd="M10 86C24 62 76 62 90 86Z"', darken(c, 0.35), 2) +
    shape('circle', 'cx="50" cy="42" r="26"', lighten(c, 0.45), 2) +
    shape('circle', 'cx="40" cy="40" r="6"', darken(c, 0.6), 1.5) +
    shape('circle', 'cx="60" cy="40" r="6"', darken(c, 0.6), 1.5) +
    line('M42 58V66M50 58V66M58 58V66', darken(c, 0.5), 2),
  // Elves: a drawn bow, its arrow pointing up through a leaf.
  elves: (c) =>
    shape('path', 'd="M50 8C76 30 78 56 50 80C22 56 24 30 50 8Z"', darken(c, 0.25), 2) +
    inkedLine('M12 52C22 88 78 88 88 52', lighten(c, 0.2), 5) +
    line('M12 52L50 92L88 52', lighten(c, 0.6), 1.5) +
    inkedLine('M50 92V26', lighten(c, 0.55), 3) +
    shape('polygon', 'points="50,14 41,32 59,32"', lighten(c, 0.6), 1.5),
  // Deepforge Dwarves (spec 0112): a hammer over an anvil.
  dwarves: (c) =>
    shape('path', 'd="M10 54H90L78 66H62V76L76 90H24L38 76V66H26Z"', darken(c, 0.3), 2) +
    inkedLine('M50 48V30', lighten(c, 0.5), 6) +
    shape('rect', 'x="24" y="10" width="52" height="22" rx="4"', lighten(c, 0.25), 2),
  // The Sun Sultanate (spec 0114): a rayed sun rising over two dunes.
  sultanate: (c) =>
    shape('polygon', `points="${starPoints(16, 50, 44, 40, 26, -Math.PI / 2)}"`, lighten(c, 0.2), 2) +
    shape('circle', 'cx="50" cy="44" r="18"', lighten(c, 0.5), 2) +
    shape('path', 'd="M6 90C22 64 40 62 58 78C70 66 84 66 94 90Z"', darken(c, 0.3), 2),
  // The Coven (spec 0115): a bubbling cauldron under a crescent moon.
  coven: (c) =>
    shape('path', 'd="M58 8A22 22 0 1 0 80 38A17 17 0 1 1 58 8Z"', lighten(c, 0.55), 2) +
    shape('path', 'd="M14 50H86C86 76 72 90 50 90C28 90 14 76 14 50Z"', darken(c, 0.35), 2) +
    shape('rect', 'x="10" y="44" width="80" height="9" rx="4"', darken(c, 0.1), 2) +
    shape('circle', 'cx="36" cy="40" r="5"', lighten(c, 0.35), 1.5) +
    shape('circle', 'cx="52" cy="36" r="4"', lighten(c, 0.35), 1.5),
  // The Legion (spec 0116): a tall shield under a laurel arc.
  legion: (c) =>
    shape('path', 'd="M14 34C20 14 80 14 86 34"', lighten(c, 0.55), 3) +
    shape('rect', 'x="30" y="26" width="40" height="62" rx="6"', c, 2) +
    shape('rect', 'x="46" y="26" width="8" height="62"', lighten(c, 0.35), 1.5) +
    shape('circle', 'cx="50" cy="57" r="9"', lighten(c, 0.5), 2),
  // The Orc Warbands (spec 0117): a tusked skull over two crossed cleavers.
  orcs: (c) =>
    shape('path', 'd="M12 86L80 18L88 26L20 94Z"', darken(c, 0.3), 2) +
    shape('path', 'd="M88 86L20 18L12 26L80 94Z"', darken(c, 0.3), 2) +
    shape('path', 'd="M28 46C28 24 72 24 72 46C72 60 64 66 50 66C36 66 28 60 28 46Z"', lighten(c, 0.5), 2) +
    shape('circle', 'cx="40" cy="46" r="5"', darken(c, 0.5), 1) +
    shape('circle', 'cx="60" cy="46" r="5"', darken(c, 0.5), 1) +
    shape('path', 'd="M38 62L34 74M62 62L66 74"', lighten(c, 0.7), 3),
  // The Grand Carnival (spec 0119): a striped big top under a pennant.
  circus: (c) =>
    shape('path', 'd="M50 10V22"', darken(c, 0.3), 3) +
    shape('polygon', 'points="50,10 70,15 50,20"', lighten(c, 0.4), 1.5) +
    shape('path', 'd="M10 86L50 22L90 86Z"', lighten(c, 0.6), 2) +
    shape('path', 'd="M50 22L26 86H40ZM50 22L60 86H74Z"', c, 1.5) +
    shape('path', 'd="M42 86C42 70 58 70 58 86Z"', darken(c, 0.45), 1.5),
  // The Moonbound (spec 0120): a wolf's head howling under a full moon.
  moonbound: (c) =>
    shape('circle', 'cx="62" cy="30" r="20"', lighten(c, 0.7), 2) +
    shape('path', 'd="M22 90L30 58L24 40L36 50L44 44L58 24L60 40L70 56L66 64L52 62L52 90Z"', c, 2) +
    shape('circle', 'cx="47" cy="52" r="3"', lighten(c, 0.8), 1) +
    shape('path', 'd="M58 24L64 20"', darken(c, 0.4), 2),
  // The Dragon Cult (spec 0122): a dragon's egg in a ring of flame.
  cult: (c) =>
    shape(
      'path',
      'd="M14 90C20 70 30 76 32 60C40 72 44 64 46 52C52 64 58 70 60 58C66 70 74 66 76 56C82 70 88 78 86 90Z"',
      c,
      2,
    ) +
    shape(
      'path',
      'd="M50 12C68 12 76 44 76 60C76 76 64 86 50 86C36 86 24 76 24 60C24 44 32 12 50 12Z"',
      lighten(c, 0.55),
      2,
    ) +
    shape('path', 'd="M34 46L44 52L52 44L62 52L68 46"', darken(c, 0.3), 2) +
    shape('circle', 'cx="50" cy="66" r="6"', '#d2a43a', 1.5),
  // The Mirror Order (spec 0123): a hand mirror, a crack across the glass.
  mirror: (c) =>
    shape('path', 'd="M44 64L56 64L58 92L42 92Z"', darken(c, 0.3), 2) +
    shape('ellipse', 'cx="50" cy="38" rx="28" ry="32"', c, 2) +
    shape('ellipse', 'cx="50" cy="38" rx="20" ry="24"', lighten(c, 0.6), 2) +
    shape('path', 'd="M36 26L48 36L44 44L60 52"', darken(c, 0.4), 2),
  // The Living Library (spec 0124): an open book, a red rubric line on each page.
  library: (c) =>
    shape('path', 'd="M14 30C28 24 42 26 50 34L50 82C42 74 28 72 14 78Z"', lighten(c, 0.55), 2) +
    shape('path', 'd="M86 30C72 24 58 26 50 34L50 82C58 74 72 72 86 78Z"', lighten(c, 0.45), 2) +
    shape('path', 'd="M22 44L42 42M58 42L78 44"', '#a02a24', 2) +
    shape('path', 'd="M22 54L42 52M58 52L78 54M22 64L40 62M60 62L78 64"', darken(c, 0.4), 1.5),
  // The Hourglass Monks (spec 0125): an hourglass, sand running from the top bulb into the bottom.
  hourglass: (c) =>
    shape('path', 'd="M28 16L72 16M28 84L72 84"', darken(c, 0.4), 4) +
    shape(
      'path',
      'd="M32 18C32 40 48 44 48 50C48 56 32 60 32 82L68 82C68 60 52 56 52 50C52 44 68 40 68 18Z"',
      lighten(c, 0.55),
      2,
    ) +
    shape('path', 'd="M38 26C40 36 48 40 50 46C52 40 60 36 62 26Z"', c, 1.5) +
    shape('path', 'd="M50 52L50 66M38 80C42 70 58 70 62 80Z"', c, 1.5),
  // The Dreamwalkers (spec 0126): a crescent moon over a sleeper's closed eye, two stars.
  dream: (c) =>
    shape('path', 'd="M62 14A30 30 0 1 0 84 62A24 24 0 0 1 62 14Z"', lighten(c, 0.5), 2) +
    shape('path', 'd="M30 70C38 78 54 78 62 70"', darken(c, 0.4), 3) +
    shape('path', 'd="M34 74L30 80M46 77L46 84M58 74L62 80"', darken(c, 0.4), 2) +
    shape('polygon', `points="${starPoints(5, 78, 26, 7, 3, 0)}"`, '#c07a9a', 1.5) +
    shape('polygon', `points="${starPoints(5, 22, 34, 5, 2, 0)}"`, '#c07a9a', 1.5),
  // The Chess Court (spec 0127): a carved knight's head over a board's corner of squares.
  chess: (c) =>
    shape('path', 'd="M18 70H82V86H18Z"', darken(c, 0.4), 2) +
    shape(
      'path',
      'd="M18 70H34V78H18ZM50 70H66V78H50ZM34 78H50V86H34ZM66 78H82V86H66Z"',
      lighten(c, 0.6),
      1,
    ) +
    shape(
      'path',
      'd="M36 66C34 52 38 40 46 30L44 18L54 26C66 28 74 38 72 50L62 48C58 54 54 58 56 66Z"',
      lighten(c, 0.5),
      2,
    ) +
    shape('circle', 'cx="58" cy="36" r="2.5"', darken(c, 0.4), 1),
  // The Bramble Pact (spec 0128): a thorned ring of briars.
  bramble: (c) =>
    shape('polygon', `points="${starPoints(8, 50, 50, 44, 30)}"`, lighten(c, 0.45), 2) +
    shape('circle', 'cx="50" cy="50" r="16"', darken(c, 0.35), 2) +
    shape('polygon', 'points="50,34 58,50 50,66 42,50"', c, 2),
  // The Unlit (spec 0129): a snuffed candle under a dark hood.
  unlit: (c) =>
    shape('path', 'd="M30 82V44C30 28 38 16 50 16C62 16 70 28 70 44V82Z"', c, 2) +
    shape('path', 'd="M42 82V42H58V82Z"', lighten(c, 0.55), 2) +
    shape('circle', 'cx="50" cy="36" r="6"', darken(c, 0.4), 1.5) +
    shape('path', 'd="M22 82H78"', lighten(c, 0.4), 2),
  // Cog with a glowing core.
  robots: (c) =>
    shape('polygon', `points="${starPoints(10, 50, 50, 44, 33, 0)}"`, c, 2) +
    shape('circle', 'cx="50" cy="50" r="26"', darken(c, 0.2), 2) +
    shape('circle', 'cx="50" cy="50" r="11"', lighten(c, 0.55), 1.5),
  // Oak leaf crossed by an arrow.
  rangers: (c) =>
    shape('path', 'd="M50 6C82 24 86 62 50 94C14 62 18 24 50 6Z"', c, 2) +
    line('M50 18V88M50 44L34 34M50 44L66 34M50 64L32 52M50 64L68 52', darken(c, 0.35), 1.5) +
    inkedLine('M12 88L82 18', lighten(c, 0.5), 3) +
    shape('polygon', 'points="88,12 72,18 82,28"', lighten(c, 0.5), 1.5),
  // Classes (spec 0030).
  // Vanguard: a tower shield with a boss.
  vanguard: (c) =>
    shape('path', 'd="M22 10H78V58C78 76 64 88 50 94C36 88 22 76 22 58Z"', c, 2) +
    line('M50 16V86M28 40H72', darken(c, 0.35), 2) +
    shape('circle', 'cx="50" cy="40" r="9"', lighten(c, 0.4), 1.5),
  // Blade: two crossed swords.
  blade: (c) =>
    inkedLine('M18 82L76 24', lighten(c, 0.45), 5) +
    inkedLine('M82 82L24 24', lighten(c, 0.45), 5) +
    inkedLine('M14 72L28 86M86 72L72 86', c, 5) +
    shape('polygon', 'points="76,24 88,12 82,30"', lighten(c, 0.6), 1.2) +
    shape('polygon', 'points="24,24 12,12 18,30"', lighten(c, 0.6), 1.2),
  // Mystic: a flame over an open hand of light, inside a ring.
  mystic: (c) =>
    line('M50 50m-40 0a40 40 0 1 0 80 0a40 40 0 1 0 -80 0', lighten(c, 0.2), 2, 0.8) +
    shape('path', 'd="M50 14C66 34 70 48 64 62C60 72 40 72 36 62C30 48 38 38 50 14Z"', c, 2) +
    shape(
      'path',
      'd="M50 40C58 50 58 58 54 64C52 67 48 67 46 64C42 58 44 50 50 40Z"',
      lighten(c, 0.55),
      1.2,
    ) +
    line('M28 80H72', lighten(c, 0.3), 3),
  // Marksman: an arrow through a target.
  marksman: (c) =>
    shape('circle', 'cx="50" cy="50" r="38"', darken(c, 0.2), 2) +
    shape('circle', 'cx="50" cy="50" r="24"', c, 1.5) +
    shape('circle', 'cx="50" cy="50" r="10"', lighten(c, 0.5), 1.5) +
    inkedLine('M14 86L50 50', lighten(c, 0.6), 3) +
    shape('polygon', 'points="50,50 38,54 46,46"', lighten(c, 0.6), 1.2) +
    line('M14 86L8 78M14 86L22 92', lighten(c, 0.6), 2.5),
};

function factionEmblem(factionId: string, color: string): string {
  const draw = factionEmblemArt[factionId];
  return draw ? draw(color) : letterGlyph(initialOf(factionId), color);
}

// ---------------------------------------------------------------- items (96x96)

interface ComponentArt {
  readonly color: string;
  readonly draw: (c: string) => string;
}

const componentArt: Record<string, ComponentArt> = {
  whetstone: {
    color: palette.dust,
    draw: (c) =>
      `<g transform="rotate(-24 50 50)">` +
      shape('rect', 'x="12" y="34" width="76" height="32" rx="12"', c, 2) +
      line('M26 44H70M32 52H76M24 58H56', lighten(c, 0.45), 1.5, 0.8) +
      `</g>`,
  },
  iron_plate: {
    color: palette.shield,
    draw: (c) =>
      shape(
        'path',
        'd="M28 14L42 22H58L72 14L86 28L78 48C78 72 66 86 50 92C34 86 22 72 22 48L14 28Z"',
        c,
        2,
      ) +
      line('M50 26V86', darken(c, 0.35), 1.5) +
      line('M30 40C40 46 60 46 70 40', darken(c, 0.25), 1.2),
  },
  heartstone: {
    color: palette.life,
    draw: (c) =>
      shape(
        'path',
        'd="M50 88C20 66 8 48 12 32C16 16 38 12 50 30C62 12 84 16 88 32C92 48 80 66 50 88Z"',
        c,
        2,
      ) +
      line('M12 32L32 40L50 30L68 40L88 32M32 40L50 88L68 40', darken(c, 0.3), 1.2) +
      shape('path', 'd="M24 28C28 22 36 22 40 28"', 'none', 0) +
      line('M22 30C26 23 34 22 38 26', lighten(c, 0.6), 2, 0.8),
  },
  quickfeather: {
    color: palette.heal,
    draw: (c) =>
      shape('path', 'd="M82 8C52 14 28 38 24 74L20 90L30 80C62 76 82 46 82 8Z"', c, 2) +
      line('M20 90L68 26', darken(c, 0.4), 1.5) +
      line('M36 66L56 64M44 54L66 50M52 42L72 36', darken(c, 0.25), 1.2),
  },
  focus_shard: {
    color: mix(palette.mana, palette.life, 0.35),
    draw: (c) =>
      shape('polygon', 'points="50,4 74,38 60,94 40,94 26,38"', c, 2) +
      line('M26 38H74M50 4L44 38L40 94M50 4L56 38L60 94', darken(c, 0.3), 1.2) +
      line('M38 24L46 12', lighten(c, 0.6), 2, 0.8),
  },
  mana_vial: {
    color: palette.mana,
    draw: (c) =>
      shape(
        'path',
        'd="M40 8H60V18H56V34C72 40 82 54 80 70C78 84 66 92 50 92C34 92 22 84 20 70C18 54 28 40 44 34V18H40Z"',
        lighten(palette.shield, 0.3),
        2,
      ) +
      shape('path', 'd="M22 64C34 58 66 58 78 64C78 82 66 90 50 90C34 90 22 82 22 64Z"', c, 0) +
      line('M30 50C32 44 36 40 40 38', palette.parchment, 2, 0.7) +
      shape('path', 'd="M40 8H60V18H40Z"', darken(palette.dust, 0.3), 1.5),
  },
};

const recipeInputs = new Map(contentDb.recipes.map((r) => [r.output, r.inputs] as const));

function itemColor(id: string, depth = 0): string {
  const art = componentArt[id];
  if (art) return art.color;
  const inputs = recipeInputs.get(id);
  const [i0, i1] = inputs ?? [];
  if (i0 && i1 && depth < 4) return mix(itemColor(i0, depth + 1), itemColor(i1, depth + 1), 0.5);
  const swatches = Object.values(factionColors);
  return swatches[hashId(id) % swatches.length] ?? palette.dust;
}

/** An item's icon in a 0..100 box: a component shape, or a combination of its inputs' icons. */
function itemGlyph(id: string, depth = 0): string {
  const art = componentArt[id];
  if (art) return art.draw(art.color);
  const inputs = recipeInputs.get(id);
  const [a, b] = inputs ?? [];
  if (a && b && depth < 4) {
    const ca = darken(itemColor(a), 0.55);
    const cb = darken(itemColor(b), 0.55);
    return (
      `<path d="M8 8H92L8 92Z" fill="${ca}"/><path d="M92 8V92H8Z" fill="${cb}"/>` +
      line('M92 8L8 92', INK, 1.2, 0.6) +
      place(4, 4, 54, itemGlyph(a, depth + 1)) +
      place(42, 42, 54, itemGlyph(b, depth + 1))
    );
  }
  // Unknown component: a hash-shaped gem with its initial.
  const c = itemColor(id);
  const n = 4 + (hashId(id) % 4);
  return (
    shape('polygon', `points="${starPoints(n, 50, 50, 40, 30)}"`, c, 2) +
    letterGlyph(initialOf(id), palette.parchment)
  );
}

/** Frame keyed by tier number: one ring per tier, corner studs from tier 2, tier pips below. */
function itemFrame(tier: number): string {
  const tc = tierColor(tier);
  const rings = Array.from({ length: Math.max(1, tier) }, (_, i) => {
    const o = 2 + i * 4;
    return `<rect x="${o}" y="${o}" width="${96 - o * 2}" height="${96 - o * 2}" rx="${Math.max(4, 12 - i * 3)}" fill="none" stroke="${i === 0 ? tc : darken(tc, 0.25)}" stroke-width="${i === 0 ? 2 : 1.2}"/>`;
  }).join('');
  const studs =
    tier >= 2
      ? [
          [8, 8],
          [88, 8],
          [8, 88],
          [88, 88],
        ]
          .map(
            ([x = 0, y = 0]) =>
              `<path d="M${x} ${y - 4}l4 4l-4 4l-4-4Z" fill="${tc}" stroke="${INK}" stroke-width="0.8"/>`,
          )
          .join('')
      : '';
  const pips = Array.from({ length: tier }, (_, i) => {
    const x = 48 - ((tier - 1) * 7) / 2 + i * 7;
    return `<circle cx="${f(x)}" cy="90" r="2" fill="${tc}" stroke="${INK}" stroke-width="0.6"/>`;
  }).join('');
  return rings + studs + pips;
}

function itemSvg(it: ItemDef): string {
  const grad = `hl-${it.id}`;
  const inset = 6 + Math.max(1, it.tier) * 4;
  const body =
    `<defs><radialGradient id="${grad}" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stop-color="${palette.slate}"/><stop offset="1" stop-color="${palette.ink}"/></radialGradient></defs>` +
    `<rect x="1" y="1" width="94" height="94" rx="14" fill="url(#${grad})"/>` +
    itemFrame(it.tier) +
    place(inset, inset, 96 - inset * 2, itemGlyph(it.id));
  return svg(96, body);
}

// ---------------------------------------------------------------- map nodes (64x64)

const swordD = 'M50 4L58 14V64H42V14Z';
const crossedSword = (rot: number, c: string): string =>
  `<g transform="rotate(${rot} 50 50)">` +
  shape('path', `d="${swordD}"`, lighten(c, 0.5), 1.5) +
  shape('rect', 'x="30" y="64" width="40" height="7" rx="3"', darken(c, 0.3), 1.5) +
  shape('rect', 'x="46" y="71" width="8" height="16"', darken(c, 0.45), 1.5) +
  `</g>`;

/** Kinds whose place is built have art; the rest get theirs with their step (spec 0059). */
const nodeGlyphArt: Partial<Record<NodeType, (c: string) => string>> = {
  battle: (c) => crossedSword(-40, c) + crossedSword(40, c),
  elite: (c) =>
    shape('path', 'd="M22 30C10 26 6 14 10 6C14 18 22 22 30 24Z"', lighten(c, 0.55), 1.5) +
    shape('path', 'd="M78 30C90 26 94 14 90 6C86 18 78 22 70 24Z"', lighten(c, 0.55), 1.5) +
    shape('path', 'd="M20 60C20 30 80 30 80 60V86H20Z"', lighten(c, 0.3), 2) +
    shape('path', 'd="M28 56H72V64H56V84H44V64H28Z"', palette.ink, 0),
  // The Fighting Pit (spec 0105): a sunken ring with two blades crossed over it.
  pit: (c) =>
    shape('ellipse', 'cx="50" cy="66" rx="40" ry="22"', darken(c, 0.25), 2) +
    shape('ellipse', 'cx="50" cy="64" rx="28" ry="13"', lighten(c, 0.35), 1.5) +
    `<g transform="translate(25 6) scale(0.5)">` +
    crossedSword(-40, c) +
    crossedSword(40, c) +
    `</g>`,
  event: (c) =>
    `<text x="50" y="52" dy="0.35em" text-anchor="middle" font-family="${SERIF}" font-weight="bold" font-size="78" fill="${lighten(c, 0.45)}" stroke="${INK}" stroke-width="4" paint-order="stroke">?</text>`,
  rest: () =>
    inkedLine('M18 88L82 70', darken(palette.goldDeep, 0.3), 7) +
    inkedLine('M18 70L82 88', darken(palette.goldDeep, 0.2), 7) +
    shape(
      'path',
      'd="M50 10C60 28 74 38 70 58C68 70 60 76 50 76C40 76 32 70 30 58C28 44 40 38 42 24C46 34 50 36 52 42C56 32 54 22 50 10Z"',
      palette.gold,
      2,
    ) +
    shape(
      'path',
      'd="M50 46C56 52 58 60 56 66C52 72 48 72 44 66C42 60 46 54 50 46Z"',
      lighten(palette.gold, 0.6),
      0,
    ),
  treasure: (c) =>
    shape('path', 'd="M12 46C12 26 88 26 88 46Z"', darken(c, 0.25), 2) +
    shape('rect', 'x="12" y="46" width="76" height="40" rx="3"', darken(c, 0.4), 2) +
    line('M12 58H88', c, 3) +
    shape('rect', 'x="42" y="50" width="16" height="18" rx="2"', lighten(c, 0.4), 1.5),
  boss: (c) =>
    shape('path', 'd="M10 80V28L30 52L50 16L70 52L90 28V80Z"', lighten(c, 0.2), 2) +
    shape('rect', 'x="10" y="72" width="80" height="12"', darken(c, 0.2), 2) +
    shape('circle', 'cx="50" cy="56" r="7"', palette.life, 1.5),
  // A tankard of ale under its foam: the inn, a warm stop on the road (spec 0099).
  inn: (c) =>
    shape('path', 'd="M24 36H66V82Q66 88 60 88H30Q24 88 24 82Z"', lighten(c, 0.15), 2) +
    shape(
      'path',
      'd="M66 44H76Q84 44 84 52V66Q84 74 76 74H66V67H75Q77 67 77 65V53Q77 51 75 51H66Z"',
      darken(c, 0.2),
      2,
    ) +
    shape('path', 'd="M20 38Q16 26 28 24Q32 14 44 18Q54 10 62 20Q72 20 70 38Z"', palette.parchment, 2) +
    line('M36 46V80', darken(c, 0.35), 3) +
    line('M54 46V80', darken(c, 0.35), 3),
  // An anvil on its foot with a hammer laid across it (spec 0161).
  smithy: (c) =>
    shape(
      'path',
      'd="M8 44H28V40H90V48Q74 50 68 62V74H78L84 90H28L34 74H44V64Q40 56 30 56Q14 56 8 44Z"',
      lighten(c, 0.15),
      2,
    ) +
    inkedLine('M14 24H52', darken(palette.goldDeep, 0.2), 6) +
    shape('rect', 'x="46" y="10" width="28" height="22" rx="3"', darken(c, 0.35), 2),
  // An open chest spilling coins with a crown on top: the prize at the end of a risky detour (spec 0060).
  hoard: (c) =>
    shape('path', 'd="M10 58C10 40 90 40 90 58Z"', darken(c, 0.25), 2) +
    shape('rect', 'x="10" y="58" width="80" height="30" rx="3"', darken(c, 0.4), 2) +
    line('M10 70H90', c, 3) +
    shape('circle', 'cx="30" cy="50" r="8"', palette.gold, 1.5) +
    shape('circle', 'cx="50" cy="46" r="8"', palette.gold, 1.5) +
    shape('circle', 'cx="70" cy="50" r="8"', palette.gold, 1.5) +
    shape('path', 'd="M30 34V12L40 24L50 8L60 24L70 12V34Z"', lighten(palette.gold, 0.25), 2),
  // A castle gate at the end of a dead end spur (spec 0071).
  excursion: (c) =>
    shape('path', 'd="M14 90V22H28V32H42V22H58V32H72V22H86V90Z"', lighten(c, 0.25), 2) +
    shape('path', 'd="M38 90V64A12 12 0 0 1 62 64V90Z"', palette.ink, 0) +
    line('M14 42H86', darken(c, 0.35), 2.5),
  // A rolled scroll of errands (spec 0059 step 3).
  quest: (c) =>
    shape('rect', 'x="22" y="18" width="56" height="64" rx="3"', lighten(c, 0.45), 2) +
    shape('rect', 'x="14" y="10" width="72" height="12" rx="6"', darken(c, 0.15), 2) +
    shape('rect', 'x="14" y="78" width="72" height="12" rx="6"', darken(c, 0.15), 2) +
    line('M32 36H68', darken(c, 0.5), 3) +
    line('M32 48H68', darken(c, 0.5), 3) +
    line('M32 60H58', darken(c, 0.5), 3),
  // A barred cell door with its lock (spec 0059 step 3).
  prisoner: (c) =>
    shape('path', 'd="M20 90V30C20 14 80 14 80 30V90Z"', darken(c, 0.45), 2) +
    inkedLine('M36 22V90', lighten(c, 0.35), 6) +
    inkedLine('M50 18V90', lighten(c, 0.35), 6) +
    inkedLine('M64 22V90', lighten(c, 0.35), 6) +
    inkedLine('M20 52H80', lighten(c, 0.2), 6) +
    shape('rect', 'x="60" y="56" width="14" height="14" rx="2"', palette.gold, 1.5),
  // Two banners crossed on their poles: a band met on the road (spec 0059 step 3).
  encounter: (c) =>
    inkedLine('M18 92L74 10', darken(palette.goldDeep, 0.2), 6) +
    inkedLine('M82 92L26 10', darken(palette.goldDeep, 0.2), 6) +
    shape('path', 'd="M70 16L94 22L86 34L94 46L62 40Z"', lighten(c, 0.25), 2) +
    shape('path', 'd="M30 16L6 22L14 34L6 46L38 40Z"', darken(c, 0.1), 2),
  // A notice nailed to a post, sealed in red wax (spec 0059 step 4).
  bounty: (c) =>
    inkedLine('M50 60V94', darken(palette.goldDeep, 0.2), 8) +
    shape('rect', 'x="18" y="10" width="64" height="56" rx="2"', lighten(palette.parchment, 0.05), 2) +
    line('M28 24H72', darken(c, 0.6), 3) +
    line('M28 34H64', darken(c, 0.6), 3) +
    shape('circle', 'cx="50" cy="12" r="4"', palette.dust, 1.5) +
    shape('circle', 'cx="60" cy="52" r="10"', c, 2),
  // A tower under fire: flames from its battlements (spec 0059 step 4).
  siege: (c) =>
    shape('path', 'd="M26 92V34H34V24H44V34H56V24H66V34H74V92Z"', lighten(c, 0.2), 2) +
    shape('rect', 'x="42" y="64" width="16" height="28" rx="2"', darken(c, 0.5), 1.5) +
    shape('path', 'd="M58 22C58 12 66 10 64 2C74 8 78 18 70 26Z"', palette.life, 1.5) +
    shape('path', 'd="M30 26C30 18 36 16 34 10C42 14 44 22 38 28Z"', palette.life, 1.5),
  // A dice cup tipped over and a die rolled out of it (spec 0059 step 5).
  minigame: (c) =>
    shape('path', 'd="M8 30L40 14L58 50L26 66Z"', darken(c, 0.25), 2) +
    shape('ellipse', 'cx="49" cy="32" rx="9" ry="20" transform="rotate(-27 49 32)"', darken(c, 0.55), 2) +
    shape('rect', 'x="52" y="54" width="34" height="34" rx="6"', lighten(palette.parchment, 0.1), 2) +
    shape('circle', 'cx="61" cy="63" r="3.5"', palette.ink, 0) +
    shape('circle', 'cx="69" cy="71" r="3.5"', palette.ink, 0) +
    shape('circle', 'cx="77" cy="79" r="3.5"', palette.ink, 0),
};

const NODE_TYPES = Object.keys(nodeGlyphArt) as NodeType[];

function nodeSvg(type: NodeType): string {
  const c = nodeColors[type] ?? palette.dust;
  const body =
    `<circle cx="32" cy="32" r="29" fill="${darken(c, 0.62)}" stroke="${c}" stroke-width="2"/>` +
    `<circle cx="32" cy="32" r="25" fill="none" stroke="${INK}" stroke-width="1"/>` +
    `<path d="M14 22A21 21 0 0 1 30 10" fill="none" stroke="${palette.parchment}" stroke-width="1.5" stroke-opacity="0.25" stroke-linecap="round"/>` +
    place(13, 13, 38, nodeGlyphArt[type]?.(c) ?? '');
  return svg(64, body);
}

// ---------------------------------------------------------------- traits (48x48)

function traitSvg(t: TraitDef): string {
  const c = factionColors[t.id] ?? palette.dust;
  const glyph = factionEmblem(t.id, lighten(c, 0.15));
  // A hexagon in the faction colour.
  const frame = `<polygon points="${starPoints(3, 24, 24, 22, 22, -Math.PI / 2)}" fill="${darken(c, 0.55)}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`;
  return svg(48, frame + place(10, 10, 28, glyph));
}

// ---------------------------------------------------------------- write

let wrote = 0;
let skipped = 0;

function emit(folder: string, id: string, content: string): void {
  const dir = join(assetsDir, folder);
  mkdirSync(dir, { recursive: true });
  const path = join(dir, `${id}.svg`);
  const rel = `src/assets/${folder}/${id}.svg`;
  if (existsSync(path) && !force) {
    skipped++;
    console.log(`skip   ${rel} (exists; --force to overwrite)`);
    return;
  }
  writeFileSync(path, content);
  wrote++;
  console.log(`write  ${rel}`);
}

const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : undefined;
const want = (folder: string): boolean => only === undefined || only === folder;

// Spec 0101: items with a hand-drawn look use it; any other item gets the generated icon.
if (want('items'))
  for (const it of Object.values(contentDb.items))
    emit('items', it.id, itemArtSvg(it.id, it.tier) ?? itemSvg(it));
if (want('nodes')) for (const type of NODE_TYPES) emit('nodes', type, nodeSvg(type));
if (want('traits')) for (const t of Object.values(contentDb.traits)) emit('traits', t.id, traitSvg(t));

console.log(`\n${wrote} written, ${skipped} skipped${force ? ' (--force)' : ''}.`);
