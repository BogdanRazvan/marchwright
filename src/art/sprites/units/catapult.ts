/** Catapult (templars): a long arm in gilded skeins on four wheels, a lion's head at its prow and cloth down its flank. */
import type { Pt } from '../kit/ink';
import { FAR_OAK, GILT, HIDE, IRON, OAK, ROPE, siege, STEEL, STONE, type Hand } from '../kit/siege';

const AXLE: Pt = [50, 72];
const BAR: Pt = [73, 38];

const LION = [
  '...IHHHI......',
  '..HIHGHHHI....',
  '.IHHIHGGGGI...',
  'IHIHHGGGGGGI..',
  'HHHIGGoWGGGGI.',
  'IHHIHGGGGGGGoo',
  'HIHHIHGGGGGHHo',
  'HHIHIIHHHooooI',
  'IHHIHIHoWoWo..',
  '.HIHHIHoooo...',
  '.IHHIHIHWHWH..',
  '..IIHHIIHHHI..',
  '....II..III...',
];

function arm(h: Hand, shot: number, loaded: boolean): void {
  // Wound down behind, it swings up and over to slam the bar.
  const a = ((shot < 0 ? 187 - shot * -5 : 187 - shot * 127) * Math.PI) / 180;
  const along = (d: number, up = 0): Pt => [
    AXLE[0] + Math.cos(a) * d - Math.sin(a) * up,
    AXLE[1] - Math.sin(a) * d - Math.cos(a) * up,
  ];
  // Seen from its upper side: the cup opens up when the arm lies back, and forward when it stands.
  h.beam(along(-7), along(38), 2.6);
  for (const d of [10, 20, 30]) h.band(along(0), along(38), d / 38, 2.4, GILT);
  const cup = along(41, -3);
  h.piece((ink) => {
    const c = h.to(cup);
    ink.blob(c[0], c[1], 5.7, 4.9, IRON);
  });
  if (loaded) h.ball(along(41, -7), 6, STONE);
  else h.ball(along(41, -4), 3.6, ['k', 'k', 'l']);
}

export const catapult = siege({
  unit: 'catapult',
  size: { w: 120, h: 102 },
  anchor: { x: 54, y: 98 },
  trim: 'gold',
  fall: 0.45,
  scale: 0.87,
  draw: (h) => {
    const { shot, loaded, roll } = h.s;
    // The far side: wheels, rail and upright, a tone darker.
    h.wheel([36, 83], 9.5, true);
    h.wheel([88, 83], 9.5, true);
    h.beam([20, 73], [98, 73], 2.6, FAR_OAK);
    h.beam([74, 72], [79, 36], 2.6, FAR_OAK);
    h.beam([99, 73], [81, 42], 2, FAR_OAK);
    if (shot > 0.6) arm(h, shot, loaded);
    // The near upright and its strut, and the padded bar the arm slams.
    h.beam([67, 78], [BAR[0] - 1, BAR[1]], 3);
    h.beam([94, 78], [BAR[0] + 3, BAR[1] + 8], 2.4);
    h.band([67, 78], [BAR[0] - 1, BAR[1]], 0.3, 3);
    h.band([94, 78], [BAR[0] + 3, BAR[1] + 8], 0.5, 2.2);
    h.beam([BAR[0] - 5, BAR[1] + 1], [BAR[0] + 9, BAR[1] - 3], 4, HIDE);
    for (const k of [0.15, 0.5, 0.85])
      h.band([BAR[0] - 5, BAR[1] + 1], [BAR[0] + 9, BAR[1] - 3], k, 3.6, ROPE, 0.5);
    h.beam([BAR[0] + 1, BAR[1] - 3], [BAR[0] + 1, BAR[1] - 17], 0.8);
    h.pennon([BAR[0] + 1, BAR[1] - 17], 15, 8);
    h.ball([BAR[0] + 1, BAR[1] - 18], 1.6, GILT);
    if (shot <= 0.6) arm(h, shot, loaded);
    // The skein's gilded drum, with its ropes.
    h.ball(AXLE, 6.4, GILT);
    h.ball(AXLE, 4, ROPE);
    h.ball(AXLE, 1.8, STEEL);
    // The near rail, the cloth over it, the wheels and the prow.
    h.beam([14, 79], [100, 79], 3.4);
    for (const x of [18, 96]) h.band([14, 79], [100, 79], (x - 14) / 86, 3.4, GILT);
    h.drape([37, 77], [71, 77], 16);
    h.badge = [54, 84];
    h.front();
    h.wheel([27, 87], 9.5, false, GILT);
    h.wheel([81, 87], 9.5, false, GILT);
    h.stamp(LION, [102, 76]);
    // The windlass that winds it down again.
    for (const n of [0, 1, 2, 3]) {
      const t = roll + n * 1.57 + 0.5 - shot * 2.4;
      h.beam([16, 74], [16 + Math.cos(t) * 6, 74 + Math.sin(t) * 6], 0.8, OAK);
    }
    h.ball([16, 74], 2.4, IRON);
  },
  wreck: (h) => {
    h.wheel([26, 86], 9.5, true);
    h.beam([18, 90], [72, 80], 2.8, FAR_OAK);
    h.beam([60, 94], [74, 66], 2.8);
    h.band([60, 94], [74, 66], 0.5, 2.8, GILT);
    h.beam([92, 94], [72, 74], 2.4, FAR_OAK);
    h.beam([24, 94], [98, 91], 3.4);
    h.drape([38, 84], [66, 80], 13);
    h.beam([10, 94], [48, 88], 2.4);
    h.band([10, 94], [48, 88], 0.5, 2.4, GILT);
    h.ball([90, 91], 5.6, STONE);
    h.wheel([76, 87], 9.5, false, GILT);
    h.stamp(LION, [104, 91]);
  },
});
