/** Ballista (templars): a great crossbow on two spoked wheels, a painted shield on its flank, a pennon at its tail. */
import { lerp, type Pt } from '../kit/ink';
import { FAR_OAK, HIDE, IRON, OAK, ROPE, siege, STEEL, type Hand } from '../kit/siege';

const TAIL: Pt = [22, 64];
const NOSE: Pt = [86, 50];
/** A point `k` along the stock, `up` over its middle. */
const stock = (k: number, up = 0): Pt => [
  lerp(TAIL[0], NOSE[0], k) - up * 0.2,
  lerp(TAIL[1], NOSE[1], k) - up,
];

const SHIELD = [
  'AAAAAAAAAAAAAAA',
  'ATTTTTTTUUUUUUC',
  'ATTTTTTUUUUUUVC',
  'ATTTTTTUUUUUVVC',
  'ATTTTTUUUUUUVVC',
  'ATTTTTUUUUUVVVC',
  'ATTTTUUUUUUVVVC',
  'ATTTTUUUUUVVVVC',
  'ATTTUUUUUUVVVVC',
  'BTTTUUUUUVVVVVC',
  'BTTUUUUUUVVVVXC',
  '.BTUUUUUVVVVXC.',
  '.BTUUUUUVVVVXC.',
  '..BUUUUVVVVXC..',
  '...BUUUVVVXC...',
  '....BUUVVXC....',
  '.....CCCCC.....',
];

/** The bow, its string and the bolt, `pull` drawn (1) or let go (0). */
function bow(h: Hand, pull: number, loaded: boolean): void {
  const root = stock(0.88);
  const bend = pull * 7;
  for (const [far, dy] of [
    [true, -1],
    [false, 1],
  ] as const) {
    const wood = far ? FAR_OAK : OAK;
    const elbow: Pt = [root[0] + 1 - bend * 0.4, root[1] + dy * 14];
    const tip: Pt = [root[0] - 5 - bend, root[1] + dy * 25];
    const curl: Pt = [tip[0] + 4, tip[1] + dy * 3];
    h.piece((ink) => {
      ink.limb(h.to(root), h.to(elbow), 2.6, wood);
      ink.limb(h.to(elbow), h.to(tip), 2, wood);
      ink.limb(h.to(tip), h.to(curl), 1.3, STEEL);
    });
    h.band(root, elbow, 0.62, 2.6, STEEL);
    h.rope(tip, stock(lerp(0.74, 0.26, pull), 3), 0.5);
  }
  // The twisted skeins the arms are driven by, in an iron frame.
  h.beam([root[0], root[1] - 9], [root[0], root[1] + 9], 4.2, IRON);
  h.beam([root[0], root[1] - 7], [root[0], root[1] + 7], 2.4, ROPE);
  h.band([root[0], root[1] - 9], [root[0], root[1] + 9], 0.5, 4, STEEL);
  if (!loaded) return;
  const nock = lerp(0.72, 0.26, pull);
  const tail = stock(nock, 4);
  const head = stock(nock + 0.82, 4);
  h.beam(tail, head, 1, ['w', 'w', 'x']);
  h.piece((ink) => {
    const [x, y] = h.to(head);
    ink.stamp(['A......', 'BAAA...', 'BBBAAAA', 'CCCB...', 'C......'], Math.round(x), Math.round(y) - 2);
    const [tx, ty] = h.to(tail);
    ink.stamp(
      ['~~~....', '.~~~...', '..!!!..', '.!!!...', '!!!....'],
      Math.round(tx) - 1,
      Math.round(ty) - 2,
    );
  });
}

export const ballista = siege({
  unit: 'ballista',
  size: { w: 120, h: 102 },
  anchor: { x: 54, y: 98 },
  trim: 'trimTemplars',
  draw: (h) => {
    const { shot, loaded } = h.s;
    h.wheel([64, 80], 13, true);
    // The pennon, the trail that takes the kick, and the post.
    h.beam([26, 66], [23, 29], 0.9);
    h.pennon([23, 30], 18, 10);
    h.ball([23, 28], 1.6, STEEL);
    h.beam([58, 76], [18, 95], 2.6, FAR_OAK);
    h.beam([64, 76], [90, 94], 2, FAR_OAK);
    h.beam([57, 82], [57, 60], 3.4);
    h.band([57, 82], [57, 60], 0.8, 3.4);
    // The stock, iron shod, with a groove for the bolt.
    h.beam(TAIL, NOSE, 3.6);
    for (const k of [0.1, 0.46, 0.72]) h.band(TAIL, NOSE, k, 3.4);
    h.wheel([50, 84], 12);
    h.badge = [51, 68];
    h.stamp(SHIELD, [51, 69]);
    h.front();
    // The winch at the tail.
    const w = stock(0.05, -1);
    for (const a of [0.4, 1.97, 3.54, 5.11])
      h.beam(w, [w[0] + Math.cos(a - shot * 2) * 7, w[1] + Math.sin(a - shot * 2) * 7], 0.8);
    h.ball(w, 2.6, IRON);
    bow(h, shot < 0 ? 0.62 - shot * 0.38 : 0.62 * (1 - shot), loaded);
  },
  wreck: (h) => {
    h.beam([20, 92], [66, 86], 3, FAR_OAK);
    h.wheel([84, 84], 12, true);
    h.beam([34, 95], [92, 90], 3.4);
    h.band([34, 95], [92, 90], 0.3, 3.4);
    h.band([34, 95], [92, 90], 0.8, 3.4);
    h.beam([48, 94], [40, 76], 2.2);
    h.beam([64, 94], [78, 74], 2.2, FAR_OAK);
    h.piece((ink) => {
      ink.limb([12, 93], [30, 88], 1.9, OAK);
      ink.limb([30, 88], [34, 82], 1.2, STEEL);
    });
    h.rope([33, 83], [58, 94], 0.5);
    h.stamp(SHIELD, [54, 87]);
    h.stamp(['..~..', '..~..', '~~~~~', '..~..', '..~..'], [54, 85]);
    h.beam([66, 95], [98, 95], 0.9, HIDE);
  },
});
