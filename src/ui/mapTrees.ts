/**
 * Woods of standing trees on the act map (spec 0084): oaks, beeches, pines, poplars, birches and
 * cherries drawn side on, like the map's tower and mountains, in sepia ink on vellum. Each tree is its
 * own group (`ml-tree`) so a gust can sway it from its foot; `--d` delays the sway by its x, so the wind
 * runs west to east across the map. Pure: numbers in, SVG markup out.
 */
import { INK } from './mapLandmarks';
import type { Season } from './mapScenery';

export type Species = 'oak' | 'beech' | 'birch' | 'cherry' | 'pine' | 'poplar';
/** What a wood is mostly made of; the rest of its trees come from `mixFor`. */
export type WoodKind = 'oak' | 'beech' | 'birch' | 'cherry' | 'pine';
export const WOOD_KINDS: readonly WoodKind[] = ['oak', 'beech', 'birch', 'cherry', 'pine'];

const VELLUM = '#efe2c0';
const TRUNK = '#5a3d1e';
const f1 = (v: number): string => (Math.round(v * 10) / 10).toString();
function mix(a: string, b: string, k: number): string {
  const p = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const A = p(a);
  const B = p(b);
  return `#${A.map((v, i) =>
    Math.round(v + ((B[i] ?? 0) - v) * k)
      .toString(16)
      .padStart(2, '0'),
  ).join('')}`;
}
const lt = (c: string, k: number): string => mix(c, '#ffffff', k);
const dk = (c: string, k: number): string => mix(c, '#1d1508', k);
const ink = (w: number): string => ` stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;

/** Each species' leaf in spring, summer and autumn; winter is bare (pines keep their needles). */
const LEAF: Record<Species, Record<Exclude<Season, 'winter'>, string>> = {
  oak: { spring: '#79ab55', summer: '#4f7c40', autumn: '#c8642a' },
  beech: { spring: '#8cbc62', summer: '#5d8a4a', autumn: '#d9902e' },
  birch: { spring: '#b0cf6e', summer: '#93b553', autumn: '#e2bd3c' },
  cherry: { spring: '#f0bfcc', summer: '#68994a', autumn: '#a8402a' },
  pine: { spring: '#3f6b48', summer: '#355d3e', autumn: '#3a5a40' },
  poplar: { spring: '#6f9e48', summer: '#557f3c', autumn: '#c9a03a' },
};
/** A species' leaf in a season, toned toward the page like the rest of the land. */
export const leaf = (sp: Species, season: Season): string =>
  mix(season === 'winter' ? (sp === 'pine' ? '#3d5a48' : '#8f7d66') : LEAF[sp][season], VELLUM, 0.12);

/** The species of one tree in a wood: mostly the wood's own kind, with pines, poplars and birches mixed in. */
export function mixFor(kind: WoodKind, x: number): Species {
  if (kind === 'pine') return x < 0.8 ? 'pine' : 'birch';
  if (x < 0.62) return kind;
  if (x < 0.82) return 'pine';
  return x < 0.92 ? 'poplar' : 'birch';
}

/** How far a tree of size s reaches: its half width and its height above the foot. */
export const reach = (sp: Species, s: number): { half: number; tall: number } =>
  sp === 'pine'
    ? { half: s * 0.85, tall: s * 2.3 }
    : sp === 'poplar'
      ? { half: s * 0.45, tall: s * 2.7 }
      : sp === 'birch'
        ? { half: s * 0.7, tall: s * 2.1 }
        : { half: s * 1.1, tall: s * 2.2 };

const shade = (x: number, y: number, s: number): string =>
  `<ellipse cx="${f1(x + s * 0.35)}" cy="${f1(y + s * 0.12)}" rx="${f1(s * 0.9)}" ry="${f1(s * 0.3)}" fill="rgba(30,22,10,.22)"/>`;

function broadleaf(x: number, y: number, s: number, c: string): string {
  const cr: [number, number, number][] = [
    [x - s * 0.45, y - s * 1.0, s * 0.62],
    [x + s * 0.45, y - s * 1.0, s * 0.62],
    [x, y - s * 1.45, s * 0.72],
  ];
  const edge = cr.map(
    ([a, b, r]) => `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(r + 0.8)}" fill="${INK}"/>`,
  );
  const fill = cr.map(([a, b, r]) => `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(r)}" fill="${c}"/>`);
  return `<rect x="${f1(x - s * 0.1)}" y="${f1(y - s * 0.7)}" width="${f1(s * 0.2)}" height="${f1(s * 0.7)}" fill="${TRUNK}"${ink(0.5)}/>${edge.join('')}${fill.join('')}<path d="M${f1(x + s * 0.9)} ${f1(y - s)}a${f1(s * 0.6)} ${f1(s * 0.6)} 0 0 1 ${f1(-s * 0.7)} ${f1(s * 0.5)}" fill="none" stroke="${dk(c, 0.3)}" stroke-width="${f1(s * 0.25)}" stroke-linecap="round" opacity=".6"/><path d="M${f1(x - s * 0.4)} ${f1(y - s * 1.6)}a${f1(s * 0.5)} ${f1(s * 0.5)} 0 0 1 ${f1(s * 0.45)} ${f1(-s * 0.3)}" fill="none" stroke="${lt(c, 0.4)}" stroke-width="${f1(s * 0.18)}" stroke-linecap="round"/>`;
}

function pine(x: number, y: number, s: number, c: string, snow: boolean): string {
  const tiers: [number, number][] = [
    [y - s * 0.25, s * 0.85],
    [y - s * 0.85, s * 0.68],
    [y - s * 1.4, s * 0.5],
  ];
  return `<rect x="${f1(x - s * 0.08)}" y="${f1(y - s * 0.4)}" width="${f1(s * 0.16)}" height="${f1(s * 0.4)}" fill="${TRUNK}"/>${tiers
    .map(
      ([b, w]) =>
        `<path d="M${f1(x)} ${f1(b - s * 0.9)}L${f1(x + w)} ${f1(b)}H${f1(x - w)}Z" fill="${c}"${ink(0.6)}/><path d="M${f1(x)} ${f1(b - s * 0.9)}L${f1(x + w)} ${f1(b)}H${f1(x)}Z" fill="${dk(c, 0.25)}"/>${snow ? `<path d="M${f1(x)} ${f1(b - s * 0.9)}l${f1(w * 0.45)} ${f1(s * 0.42)}h${f1(-w * 0.9)}z" fill="#f6f9fb"/>` : ''}`,
    )
    .join('')}`;
}

const poplar = (x: number, y: number, s: number, c: string): string =>
  `<rect x="${f1(x - s * 0.08)}" y="${f1(y - s * 0.5)}" width="${f1(s * 0.16)}" height="${f1(s * 0.5)}" fill="${TRUNK}"/><ellipse cx="${f1(x)}" cy="${f1(y - s * 1.45)}" rx="${f1(s * 0.42)}" ry="${f1(s * 1.2)}" fill="${c}"${ink(0.7)}/><path d="M${f1(x + s * 0.2)} ${f1(y - s * 2.2)}q${f1(s * 0.2)} ${f1(s * 0.8)} 0 ${f1(s * 1.5)}" fill="none" stroke="${dk(c, 0.3)}" stroke-width="${f1(s * 0.16)}" opacity=".6"/>`;

const birch = (x: number, y: number, s: number, c: string): string =>
  `<rect x="${f1(x - s * 0.09)}" y="${f1(y - s * 1.1)}" width="${f1(s * 0.18)}" height="${f1(s * 1.1)}" fill="#f4efe4"${ink(0.5)}/><path d="M${f1(x - s * 0.09)} ${f1(y - s * 0.3)}h${f1(s * 0.1)}M${f1(x)} ${f1(y - s * 0.7)}h${f1(s * 0.09)}" stroke="${INK}" stroke-width=".8"/><ellipse cx="${f1(x - s * 0.2)}" cy="${f1(y - s * 1.35)}" rx="${f1(s * 0.45)}" ry="${f1(s * 0.55)}" fill="${c}"${ink(0.5)}/><ellipse cx="${f1(x + s * 0.25)}" cy="${f1(y - s * 1.6)}" rx="${f1(s * 0.4)}" ry="${f1(s * 0.5)}" fill="${lt(c, 0.12)}"${ink(0.5)}/>`;

const bare = (x: number, y: number, s: number): string =>
  `<path d="M${f1(x)} ${f1(y)}V${f1(y - s * 1.5)}M${f1(x)} ${f1(y - s * 0.8)}l${f1(-s * 0.55)} ${f1(-s * 0.6)}M${f1(x)} ${f1(y - s * 1.05)}l${f1(s * 0.5)} ${f1(-s * 0.55)}M${f1(x - s * 0.3)} ${f1(y - s * 1.1)}l${f1(-s * 0.1)} ${f1(-s * 0.35)}" stroke="${TRUNK}" stroke-width="${f1(Math.max(0.8, s * 0.12))}" stroke-linecap="round" fill="none"/><ellipse cx="${f1(x)}" cy="${f1(y - s * 1.5)}" rx="${f1(s * 0.35)}" ry="${f1(s * 0.14)}" fill="#fff"/>`;

/** One standing tree, its foot at (x, y), as a group that sways in the gust. */
export function standingTree(sp: Species, x: number, y: number, s: number, season: Season): string {
  const c = leaf(sp, season);
  const body =
    sp === 'pine'
      ? pine(x, y, s, c, season === 'winter')
      : season === 'winter'
        ? bare(x, y, s)
        : sp === 'poplar'
          ? poplar(x, y, s, c)
          : sp === 'birch'
            ? birch(x, y, s, c)
            : broadleaf(x, y, s, c);
  return `${shade(x, y, s)}<g class="ml-tree" style="--d:${f1(x * 1.4)}ms">${body}</g>`;
}
