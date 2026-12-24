/** Trebuchet (templars): a tower of oak and gilt, a sun at its axle and a lit shrine for a counterweight. */
import type { Pt } from '../kit/ink';
import { FAR_OAK, GILT, HIDE, LIGHT, OAK, ROPE, siege, STEEL, STONE, type Hand } from '../kit/siege';

const AXLE: Pt = [62, 54];

/** A chapel in gold, its windows lit from inside. */
const SHRINE = [
  '..........G..........',
  '.........GGH.........',
  '..........H..........',
  '.........GHI.........',
  '........GGHHI........',
  '.......GGHHHHI.......',
  '......GGHHHHHHI......',
  '.....GGHHHaHHHHI.....',
  '....GGHHHaWaHHHHI....',
  '...GGHHHHHaHHHHHHI...',
  '..GGGGGGHHHHHHHIIII..',
  '..IIIIIIIIIIIIIIIIJ..',
  '..GHHaHHHHaHHHHaHHI..',
  '..GHaWaHHaWaHHaWaHI..',
  '..GHaWaHHaWaHHaWbHI..',
  '..GHaWbHHaWbHHaWbHI..',
  '..GHaWbHHaWbHHaWbHI..',
  '..GHabbHHabbHHabbHI..',
  '..GHHHHHHHHHHHHHHII..',
  '.GGGGGGGHHHHHHHHIIII.',
  '.HIIIIIIIIIIIIIIIIJJ.',
];

function sun(h: Hand, turn: number): void {
  const c = h.to(AXLE);
  h.piece((ink) => {
    for (let i = 0; i < 12; i++) {
      const a = turn + (i * Math.PI) / 6;
      const r = i % 2 ? 9 : 11.5 + h.s.glow * 2;
      ink.limb([c[0], c[1]], [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r], 0.8, i % 2 ? GILT : LIGHT);
    }
    ink.blob(c[0], c[1], 6.6, 6.6, GILT);
    ink.blob(c[0], c[1], 4, 4, LIGHT);
    ink.blob(c[0] - 0.5, c[1] - 0.5, 1.8, 1.8, ['W', 'W', 'a']);
  });
}

function arm(h: Hand, shot: number, loaded: boolean): void {
  // Degrees from the right, turning up and over the axle: the long end low behind, then high ahead.
  const deg = shot < 0 ? 217 - shot * -3 : 217 - shot * 142;
  const a = (deg * Math.PI) / 180;
  const along = (d: number): Pt => [AXLE[0] + Math.cos(a) * d, AXLE[1] - Math.sin(a) * d];
  const tip = along(45);
  const short = along(-17);
  // The shrine hangs true whatever the arm does.
  for (const x of [-7, 7]) h.rope(short, [short[0] + x, short[1] + 12], 0.6, STEEL);
  // The sling: along the ground when loaded, whipped out ahead when it lets go.
  const pouch: Pt = shot <= 0 ? [tip[0] + 19, 109] : [tip[0] - 16 + shot * 34, tip[1] + 14 - shot * 10];
  h.rope(tip, [pouch[0] - 3, pouch[1]], 0.5);
  h.rope([tip[0] + 1, tip[1]], [pouch[0] + 3, pouch[1]], 0.5);
  h.beam(short, tip, 3);
  for (const d of [12, 22, 32, 41]) h.band(AXLE, tip, d / 45, 2.8, GILT);
  h.ball(tip, 2.2, STEEL);
  if (loaded) h.ball([pouch[0], pouch[1] - 3], 6, STONE);
  h.piece((ink) => {
    const p = h.to(pouch);
    ink.limb([p[0] - 5, p[1] + 3], [p[0] + 5, p[1] + 3], 1.6, HIDE);
  });
  h.stamp(SHRINE, [short[0], short[1] + 21]);
}

export const trebuchet = siege({
  unit: 'trebuchet',
  size: { w: 140, h: 124 },
  anchor: { x: 62, y: 120 },
  trim: 'gold',
  draw: (h) => {
    const { shot, loaded } = h.s;
    // Two gonfalons on a mast behind it all, under a gold cross.
    h.beam([68, 108], [68, 32], 1.6, FAR_OAK);
    h.stamp(['...G...', '...G...', '.GGWGH.', '...H...', '...H...', '...I...'], [68, 27]);
    h.beam([44, 35], [93, 35], 0.9);
    h.drape([45, 36], [58, 36], 38, 7);
    h.drape([79, 36], [92, 36], 38, 7);
    // The far frame.
    h.beam([24, 108], [118, 108], 3, FAR_OAK);
    h.beam([38, 106], [68, 50], 2.8, FAR_OAK);
    h.beam([102, 106], [70, 50], 2.8, FAR_OAK);
    // The near frame: two great legs, a cross beam with a tabard on it, the sill.
    h.beam([28, 112], [60, 54], 3.4);
    h.beam([96, 112], [64, 54], 3.4);
    for (const k of [0.12, 0.55]) {
      h.band([28, 112], [60, 54], k, 3.4, GILT);
      h.band([96, 112], [64, 54], k, 3.4, GILT);
    }
    h.beam([40, 86], [85, 86], 2.4);
    h.drape([53, 87], [72, 87], 21, 7);
    h.beam([12, 114], [114, 114], 3.6);
    for (const x of [15, 39, 87, 111]) h.band([12, 114], [114, 114], (x - 12) / 102, 3.6, GILT);
    h.badge = [62, 95];
    h.front();
    arm(h, shot, loaded);
    sun(h, shot * -2.4);
    if (h.s.glow > 0.7)
      for (const [x, y] of [
        [-20, -8],
        [18, -14],
        [-10, 16],
        [22, 8],
      ] as const)
        h.stamp(['.a.', 'aWa', '.a.'], [AXLE[0] + x + Math.sin(h.s.wave) * 2, AXLE[1] + y]);
  },
  wreck: (h) => {
    h.beam([20, 110], [84, 98], 3, FAR_OAK);
    h.beam([44, 112], [66, 80], 3.2, FAR_OAK);
    h.beam([98, 114], [64, 84], 3.2);
    h.band([98, 114], [64, 84], 0.5, 3.2, GILT);
    h.beam([10, 114], [112, 112], 3.6);
    h.drape([34, 100], [56, 96], 15, 7);
    h.beam([24, 114], [76, 92], 2.8, OAK);
    h.band([24, 114], [76, 92], 0.6, 2.8, GILT);
    h.rope([24, 113], [12, 116], 0.5, ROPE);
    h.stamp(
      SHRINE.map((r) => r.replace(/[Wa]/g, 'I').replace(/b/g, 'J')),
      [92, 107],
    );
    h.ball([20, 112], 5.4, STONE);
    h.piece((ink) => {
      ink.blob(60, 111, 6.4, 6.4, GILT);
      ink.blob(60, 111, 3.6, 3.6, ['H', 'I', 'J']);
    });
  },
});
