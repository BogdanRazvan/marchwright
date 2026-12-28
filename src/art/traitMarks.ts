/**
 * The faction and class icons (spec 0168): one simple mark on a solid coin, readable at 24 px. Factions
 * are round coins, classes square tiles, gods (spec 0173) stars. `npm run trait-art` writes them to src/assets/traits. A new
 * faction or class adds its entry; `tests/traitMarks.test.ts` checks contrast and that no two look alike.
 */
import type { TraitDef } from '../core/defs';

/** One shape of a mark, in a 24 by 24 box: filled (holes cut out), or drawn as a line this wide. */
export interface MarkPath {
  readonly d: string;
  readonly line?: number;
}

export interface TraitMark {
  /** The coin's colour. */
  readonly coin: string;
  /** The mark's colour, at least 3:1 against the coin. */
  readonly mark: string;
  readonly paths: readonly MarkPath[];
}

export const TRAIT_MARKS: Readonly<Record<string, TraitMark>> = {
  templars: {
    coin: '#f1e6c4',
    mark: '#a3202a',
    paths: [{ d: 'M8 2h8l-2.4 8.4 8.4-2.4v8l-8.4-2.4L16 22H8l2.4-8.4L2 16V8l8.4 2.4z' }],
  },
  empire: {
    coin: '#c8281e',
    mark: '#ffe9c9',
    paths: [
      { d: 'M1 3.5q11 3 22 0v3.7q-11 2-22 0zM3.5 11h17v2.6h-17zM5.2 7h3.2v15H5.2zM15.6 7h3.2v15h-3.2z' },
    ],
  },
  northmen: {
    coin: '#2479ae',
    mark: '#f0fbff',
    paths: [
      { d: 'M12 1.5v21M2.9 6.75l18.2 10.5M21.1 6.75L2.9 17.25', line: 2.7 },
      { d: 'M8.6 3l3.4 3.4L15.4 3M8.6 21l3.4-3.4 3.4 3.4', line: 2 },
    ],
  },
  barrow: {
    coin: '#4d6b50',
    mark: '#e6f2c8',
    paths: [
      {
        d: 'M12 2C6 2 2.5 6 2.5 11c0 3 1.5 5 4 6v5h11v-5c2.5-1 4-3 4-6 0-5-3.5-9-9.5-9zM5.699999999999999 11.3a2.5 2.5 0 1 0 5.0 0a2.5 2.5 0 1 0 -5.0 0zM13.3 11.3a2.5 2.5 0 1 0 5.0 0a2.5 2.5 0 1 0 -5.0 0zM12 14l1.3 2.4h-2.6zM9.6 18.8h1.2V22H9.6zM13.2 18.8h1.2V22h-1.2z',
      },
    ],
  },
  elves: {
    coin: '#b84a0b',
    mark: '#fff3d6',
    paths: [
      {
        d: 'M21.5 2C8.5 2 2.8 7.5 2.8 14.5c0 1.2.2 2.3.5 3.3L1.5 21.3 3.3 23l2.6-3C14.5 21 21.5 15.5 21.5 2zM17.5 6.3L7 18l-1.3-1.2z',
      },
    ],
  },
  dwarves: {
    coin: '#7d4f18',
    mark: '#ffdf9c',
    paths: [{ d: 'M2.5 2.5H18l3.8 4.2L18 11H2.5zM8.3 12.2h4.4V22.5H8.3z' }],
  },
  sultanate: {
    coin: '#f0b429',
    mark: '#0c5059',
    paths: [
      { d: 'M5 17a7 7 0 0 1 14 0zM1.5 18.8h21v3h-21z' },
      { d: 'M12 2v5M4.2 5.7l3 3.2M19.8 5.7l-3 3.2M.8 13.6h3M20.2 13.6h3', line: 2.5 },
    ],
  },
  coven: {
    coin: '#7a2fb8',
    mark: '#f3dcff',
    paths: [
      {
        d: 'M14 1.5l5 2.3-3.6 1.4 3.4 11q-6.8 2.8-13.6 0L10.5 5zM1 16.5q1.5 1 3.5 1.6 7.5 2.6 15 0 2-.6 3.5-1.6-1 5.8-11 5.8T1 16.5z',
      },
    ],
  },
  legion: {
    coin: '#8c1f35',
    mark: '#ffd98a',
    paths: [
      {
        d: 'M1.5 12A10.5 10 0 0 1 22.5 12h-4.3a6.2 6 0 0 0-12.4 0zM7 12.2a5 5 0 0 1 10 0V22h-3.3v-5.5h-3.4V22H7z',
      },
    ],
  },
  orcs: {
    coin: '#457518',
    mark: '#f3ffd0',
    paths: [
      {
        d: 'M2.5 2c-2.5 9-.5 14 6.3 15.5 1-4.2-1.3-6-1.5-9.3C5 7.5 3.5 5.5 2.5 2zM21.5 2c2.5 9 .5 14-6.3 15.5-1-4.2 1.3-6 1.5-9.3 2.3-.7 3.8-2.7 4.8-6.2zM5.5 19h13v3.2h-13z',
      },
    ],
  },
  circus: {
    coin: '#d42468',
    mark: '#ffffff',
    paths: [
      {
        d: 'M11.2 .8h6l-2.2 1.7 2.2 1.7h-4.4V5l9.7 8.5h-21L11.2 5zM3 14.8h4.2V22H3zM9.9 14.8h4.2V22H9.9zM16.8 14.8H21V22h-4.2z',
      },
    ],
  },
  moonbound: {
    coin: '#3f5390',
    mark: '#e9efff',
    paths: [{ d: 'M15.5 1.8A10.5 10.5 0 1 0 22.3 16 9 9 0 0 1 15.5 1.8z' }],
  },
  cult: {
    coin: '#4a120c',
    mark: '#ff8a3a',
    paths: [
      {
        d: 'M12.5 .8c.5 5 7 7.7 7 14.2a7.5 7.5 0 0 1-15 0c0-3 1.5-5 3-6.2.1 2 .7 3.2 2 3.7C8.7 8 10 4 12.5 .8zM12 12.8c-2.3 3-2.3 5 0 7.6 2.3-2.6 2.3-4.6 0-7.6z',
      },
    ],
  },
  mirror: {
    coin: '#a9c3d4',
    mark: '#1f3c52',
    paths: [
      {
        d: 'M12 1a7.8 8.2 0 1 0 0 16.4A7.8 8.2 0 1 0 12 1zM12 3.8a5 5.4 0 1 1 0 10.8A5 5.4 0 1 1 12 3.8zM8.8 9.8l4.5-4.5 1.5 1.5-4.5 4.5zM10.2 17h3.6v6h-3.6z',
      },
    ],
  },
  library: {
    coin: '#e2c796',
    mark: '#6b2a16',
    paths: [
      {
        d: 'M1.5 4c4-1.3 7.5-1.3 9.6.8v16.7c-2.3-2-5.6-2-9.6-1zM22.5 4c-4-1.3-7.5-1.3-9.6.8v16.7c2.3-2 5.6-2 9.6-1z',
      },
    ],
  },
  hourglass: {
    coin: '#1f6b70',
    mark: '#ffdf9a',
    paths: [{ d: 'M3.5 1.5h17v3.3h-17zM3.5 19.2h17v3.3h-17zM5.5 6h13L13.7 12l4.8 6h-13l4.8-6z' }],
  },
  chess: {
    coin: '#211d1a',
    mark: '#f7efdc',
    paths: [
      {
        d: 'M7.7 5.8a4.3 4.3 0 1 0 8.6 0a4.3 4.3 0 1 0 -8.6 0zM7.3 10.8h9.4v2.5h-2.4c.2 2.8 1.2 4.2 3.2 5.9h-11c2-1.7 3-3.1 3.2-5.9H7.3zM4.8 20.1h14.4v2.7H4.8z',
      },
    ],
  },
  dream: {
    coin: '#b48ad9',
    mark: '#2c1747',
    paths: [
      {
        d: 'M2.5 8.5h11.8v3.2L7.4 18.6h6.9V22H2v-3.2l6.9-6.9H2.5zM14 1.8h8.5v2.5l-4.4 4.2h4.4V11h-8.9V8.5L18 4.3h-4z',
      },
    ],
  },
  bramble: {
    coin: '#1f5a38',
    mark: '#ffb3c4',
    paths: [
      { d: 'M12 5.3a6.7 6.7 0 1 0 0.01 0z', line: 3 },
      {
        d: 'M19.81 10.25L23.61 14.11L19.81 13.75zM18.76 16.29L18.72 21.7L16.29 18.76zM13.75 19.81L9.89 23.61L10.25 19.81zM7.71 18.76L2.3 18.72L5.24 16.29zM4.19 13.75L0.39 9.89L4.19 10.25zM5.24 7.71L5.28 2.3L7.71 5.24zM10.25 4.19L14.11 0.39L13.75 4.19zM16.29 5.24L21.7 5.28L18.76 7.71zM9.4 12a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0z',
      },
    ],
  },
  unlit: {
    coin: '#1d2547',
    mark: '#ffcf5c',
    paths: [
      {
        d: 'M12 .8c3.6 3.9 3.7 5.5 3.7 6.5a3.7 3.7 0 0 1-7.4 0c0-1 .1-2.6 3.7-6.5zM8 12h8v8.3H8zM3.5 20.3h17V23h-17z',
      },
    ],
  },
  vanguard: {
    coin: '#526a85',
    mark: '#ffffff',
    paths: [{ d: 'M3 2h18v9c0 6-4 9.5-9 12-5-2.5-9-6-9-12z' }],
  },
  blade: {
    coin: '#6b6b76',
    mark: '#ffffff',
    paths: [
      {
        d: 'M22.5 1.5l-1.3 5.7L10.7 17.7l-4.4-4.4L16.8 2.8zM3.7 12.5l7.8 7.8-1.9 1.9-2.7-2.7-3 3.3L1.2 20l3.3-3-2.7-2.6z',
      },
    ],
  },
  mystic: {
    coin: '#0f7f6d',
    mark: '#ffffff',
    paths: [
      {
        d: 'M12 .8c1 7.5 3.7 10.2 11.2 11.2-7.5 1-10.2 3.7-11.2 11.2C11 15.7 8.3 13 .8 12 8.3 11 11 8.3 12 .8z',
      },
    ],
  },
  marksman: {
    coin: '#96551f',
    mark: '#ffffff',
    paths: [{ d: 'M12 3.2a8.8 8.8 0 1 0 .01 0z', line: 3 }, { d: 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z' }],
  },
  herald: {
    coin: '#7f7a12',
    mark: '#ffffff',
    paths: [{ d: 'M1 3.5h2.4v1.7h12.6l6.8-3.7v10.6L16 8.4H3.4v1.7H1zM5 10h10.5v12.5l-5.25-3.8L5 22.5z' }],
  },
  // The gods (spec 0173), on a star.
  aurex: {
    coin: '#8a5a00',
    mark: '#fff1c2',
    paths: [{ d: 'M3 7h18M3 12h18M3 17h18M12 3v18', line: 2.6 }],
  },
  caelis: {
    coin: '#1f5f8b',
    mark: '#eef8ff',
    paths: [{ d: 'M9 18a3 3 0 1 1-2-2.8V5l12-2.5v12.7a3 3 0 1 1-2-2.8V7L9 8.7z' }],
  },
  dorrun: {
    coin: '#55606a',
    mark: '#f4f6f7',
    paths: [{ d: 'M1 21L9 6l4 7 3-4 7 12z' }],
  },
  vessa: {
    coin: '#7a2f63',
    mark: '#ffeaf7',
    paths: [
      { d: 'M12 21C5 15 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 3.500-2 6.500-9 12.500z' },
    ],
  },
  ulmar: {
    coin: '#4b3f9e',
    mark: '#fff3a8',
    paths: [{ d: 'M14 1L4 14h6l-2 9L20 9h-7z' }],
  },
  hesh: {
    coin: '#2b3a42',
    mark: '#e6f4f1',
    paths: [{ d: 'M4 4l16 16M20 4L4 20', line: 3.4 }],
  },
  sable: {
    coin: '#581042',
    mark: '#f1d9a0',
    paths: [{ d: 'M5 2h14v3l-5 7 5 7v3H5v-3l5-7-5-7z' }],
  },
  ilven: {
    coin: '#c2571a',
    mark: '#fff6df',
    paths: [
      {
        d: 'M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.600 2.600M16.400 16.400L19 19M19 5l-2.600 2.600M7.600 16.400L5 19M12 9.500v5',
        line: 2.4,
      },
    ],
  },
  tamsin: {
    coin: '#b0245c',
    mark: '#ffeceb',
    paths: [
      {
        d: 'M6 3l12 15M18 3L6 18M8.500 19.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0M20.500 19.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0',
        line: 2.2,
      },
    ],
  },
  pip: {
    coin: '#1f6b4a',
    mark: '#f3fff5',
    paths: [
      {
        d: 'M3 3h18v18H3zM6 8a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 16a2 2 0 1 0 4 0a2 2 0 1 0-4 0M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
      },
    ],
  },
  maro: {
    coin: '#005f73',
    mark: '#e8fdff',
    paths: [{ d: 'M2 8q3.300-4 6.600 0t6.600 0 6.600 0M2 15q3.300-4 6.600 0t6.600 0 6.600 0', line: 2.6 }],
  },
  umbriel: {
    coin: '#5b3a8c',
    mark: '#f4ecff',
    paths: [
      {
        d: 'M8 2a5 5 0 0 1 5 5 5 5 0 0 1-2 4c3 1 4 4 4 9H1c0-5 1-8 4-9a5 5 0 0 1 3-9zM16 5a4 4 0 0 1 2 7c3 1 5 4 5 8h-5',
      },
    ],
  },
};

/** A god's coin: a star of eight points, in the icon's 48 by 48 box. */
export const GOD_COIN: readonly (readonly [number, number])[] = Array.from({ length: 16 }, (_, k) => {
  const r = k % 2 === 0 ? 23.5 : 18.5;
  const a = (Math.PI * k) / 8;
  return [Number((24 + r * Math.sin(a)).toFixed(1)), Number((24 - r * Math.cos(a)).toFixed(1))] as const;
});

/** The icon as a 48 by 48 SVG file. */
export function traitMarkSvg(id: string, kind: TraitDef['kind']): string | null {
  const m = TRAIT_MARKS[id];
  if (!m) return null;
  const coin =
    kind === 'class'
      ? `<rect x="2" y="2" width="44" height="44" rx="9" fill="${m.coin}"/>`
      : kind === 'god'
        ? `<polygon points="${GOD_COIN.map((p) => p.join(',')).join(' ')}" fill="${m.coin}"/>`
        : `<circle cx="24" cy="24" r="23" fill="${m.coin}"/>`;
  const paths = m.paths
    .map((p) =>
      p.line === undefined
        ? `<path d="${p.d}" fill="${m.mark}" fill-rule="evenodd"/>`
        : `<path d="${p.d}" fill="none" stroke="${m.mark}" stroke-width="${p.line}"/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">${coin}<g transform="translate(11 11) scale(${(26 / 24).toFixed(4)})">${paths}</g></svg>\n`;
}
