/** What abilities throw, and the plain shot of each kind of weapon (specs 0091 and 0167). */
import { arrow, comet, drawn, hurled, tossed, type ShotArt } from './brush';

export const PROPS = {
  bolt: arrow({ head: 'leaf', tail: 'plain', len: 13, shaft: 's', tip: 'hHh', feather: 'wv' }),
  quarrel: arrow({ head: 'broad', tail: 'band', len: 7, shaft: 'S', tip: 'dhH', feather: 'wv' }),
  harpoon: arrow({ head: 'barbed', tail: 'bare', len: 17, shaft: 's', tip: 'dhH', feather: 's', wrap: 'a' }),
  ofuda: drawn('wwwwwwww\nwrwrrrww\nwrrrwrrw\nwwwwwwww', { fly: 'sway', trail: 'w', burst: 'wwr' }),
  shuriken: hurled(
    '....h....\n....H....\n...hHh...\n..hHWHh..\nhHHWWWHHh\n..hHWHh..\n...hHh...\n....H....\n....h....',
    { spin: 4, arc: [0, 0.03, 0.25], burst: 'WHh' },
  ),
  ball: drawn('.kkkk.\nkhKKKk\nkKKKdk\nkKKKdk\nkKKddk\n.kkkk.', {
    trail: 'v',
    burst: 'FfK',
    arc: [0, 0.1, 0.9],
  }),
  cog: hurled(
    '..yy.yy..\n.yoooooo.\nyoy...oss\nyo.....os\n.o.....o.\nyo.....os\nooo...oss\n.oooosss.\n..ss.ss..',
    { spin: 4, burst: 'yos' },
  ),
  axe: hurled('.hhh......\nhHHHh.....\nhHHHhs....\n.hhhsssSSS\n...h......', { size: 2, burst: 'Hhs' }),
  flask: tossed('..ss..\n..gg..\n.gGGg.\ngGWGGg\ngGGGGg\ngGGGGg\n.gggg.', {
    size: 2,
    burst: 'GgW',
    motes: 'G',
  }),
  herbs: tossed('.g...g.\ngGg.gGg\n.gGgGg.\n..gGg..\n..vvv..\n.vwwwv.\n.vwwwv.\n..vvv..', {
    size: 2,
    burst: 'Ggw',
  }),
  hook: drawn('KK.KK.....hh.\n.KK.KK...h..h\n..........h..\n.......h..h..\n........hh...', {
    size: 2,
    burst: 'Hh',
  }),
  bone: hurled('ww......ww\nvwwwwwwwwv\nvv......vv', { size: 2, burst: 'wv' }),
  rune: tossed('.hhhh.\nhhBhhh\nhBBBhh\nhhBhhh\nhhBhhh\n.hhhh.', { size: 2, burst: 'Bh', motes: 'B' }),
  feather: drawn('.....ww\n...wwWw\n..wWWw.\n.wWWw..\nwWw....\nu......', {
    fly: 'sway',
    size: 2,
    burst: 'Ww',
  }),
} satisfies Record<string, ShotArt>;

export type PropKind = keyof typeof PROPS;

/** Mixes two `#rrggbb` colours, `k` of the way to the second. */
function mix(a: string, b: string, k: number): string {
  const at = (h: string, i: number): number => parseInt(h.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) =>
      Math.round(at(a, i) + (at(b, i) - at(a, i)) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

const orbs = new Map<string, ShotArt>();
/** A spell's orb, in the spell's colour (`#rrggbb`). */
export function orbArt(color: string): ShotArt {
  let o = orbs.get(color);
  if (!o) {
    o = {
      ...comet({ r: 4, ramp: '1234', tail: 'flame', len: 11 }),
      palette: {
        1: mix(color, '#1d1612', 0.35),
        2: mix(color, '#ffffff', 0.08),
        3: mix(color, '#ffffff', 0.5),
        4: '#ffffff',
      },
    };
    orbs.set(color, o);
  }
  return o;
}
