/**
 * Draws a paper puppet (spec 0020) for any character from the data it already has: its figure
 * (build, head, face, hair, beard, mask, headwear, garb and their colours, spec 0016), its gear
 * (weapons, shields, capes) and its outfit colour. Hand-drawn puppets in a character file win; every
 * other unit gets this one, so the whole roster shares one cut-paper look and each figure's
 * differences carry over into its puppet. Pure, deterministic, no Three.js.
 *
 * Drawing space as in `puppet.ts`: 200 × 360, feet at y 350, hips at y 230, facing right (+x is
 * the front).
 */
import type { Figure, Garb, Head } from './figure';
import { PUPPET_FEET_Y, PUPPET_HIPS_Y, type Puppet, type PuppetBone, type PuppetPiece } from './puppet';

export interface PuppetSource {
  readonly figure: Figure | null;
  readonly props: readonly string[];
  /** Outfit hue (0..360), or null for the model's own colours. */
  readonly hue: number | null;
  readonly tone: number;
  readonly gild: boolean;
  /** Faction colour (hex). */
  readonly color: string;
}

type Pt = readonly [number, number];
const r1 = (v: number): number => Math.round(v * 10) / 10;
const ptsOf = (pts: readonly Pt[]): string => pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ');
const rect = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
/** An ellipse (or an arc of one, angles in degrees, 0 = front, 90 = down) as a polygon. */
function oval(cx: number, cy: number, rx: number, ry: number, n = 10, from = 0, to = 360): Pt[] {
  const out: Pt[] = [];
  const full = to - from >= 360;
  const steps = full ? n : n - 1;
  for (let i = 0; i < n; i++) {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
function rgbHex(c: readonly number[]): string {
  return `#${c
    .map((v) =>
      Math.round(clamp(v, 0, 1) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}
const shade = (h: string, k: number): string => rgbHex(hexRgb(h).map((v) => v * k));
function hsl(h: number, s: number, l: number): string {
  const k = (n: number): number => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number): number => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbHex([f(0), f(8), f(4)]);
}

const CLOTH: readonly Garb['piece'][] = ['robe', 'tabard', 'skirt', 'apron', 'shoulderCape', 'scarf', 'sash'];
const ROBOT: readonly Head['shape'][] = ['bot', 'dome', 'lamp'];

/** Builds a puppet piece by piece, back to front. */
class Drawing {
  readonly pieces: PuppetPiece[] = [];
  readonly pal: Record<string, string> = {};
  private n = 0;
  /** A piece in colour `color` (registered in the palette under a generated role). */
  add(bone: PuppetBone, color: string, pts: readonly Pt[], glow = false): void {
    const role = `c${this.n++}`;
    this.pal[role] = color;
    this.pieces.push({ role, pts: ptsOf(pts), bone, ...(glow ? { glow: true } : {}) });
  }
}

/** A puppet drawn from a character's figure and gear. */
export function puppetFromLooks(src: PuppetSource): Puppet {
  const f = src.figure;
  const d = new Drawing();
  const b = f?.build ?? { head: 0.55, legs: 1.8, torso: 1.2, arms: 1, bulk: 1, hips: 1, hunch: 0 };
  const head = f && f.head !== 'own' ? f.head : null;
  const robot = !!head && ROBOT.includes(head.shape);
  const garb = f?.garb ?? [];
  const has = (p: Garb['piece']): Garb | undefined => garb.find((g) => g.piece === p);

  // Colours.
  const firstCloth = garb.find((g) => CLOTH.includes(g.piece));
  const main = robot
    ? (head?.skin ?? '#5a5c60')
    : (firstCloth?.color ??
      (src.hue !== null
        ? hsl(src.hue, 0.42, clamp(0.3 * src.tone + 0.08, 0.16, 0.5))
        : shade(src.color, 0.55)));
  const sleeve = shade(main, 0.8);
  const pants = robot ? shade(main, 0.7) : shade(main, 0.55);
  const leather = '#4a3020';
  const metal = src.gild ? '#c9a23a' : '#8d939a';
  const skin = head?.skin ?? '#d6ccb4';
  const dark = '#120d0b';
  const hair = head?.hairColor ?? '#2a2018';
  const glowC = head?.eyeColor ?? '#ffd27a';

  // Layout.
  const lean = b.hunch * 45;
  const torsoLen = clamp((100 * b.torso) / 1.2, 88, 126);
  const shY = PUPPET_HIPS_Y - torsoLen;
  const tw = 21 * b.bulk;
  const hw = 18 * b.hips;
  const sx = 100 + lean; // shoulder line centre
  const H = clamp((58 * b.head) / 0.5, 44, 74);
  const W =
    H *
    ({
      round: 0.86,
      long: 0.72,
      square: 0.86,
      gaunt: 0.66,
      broad: 1,
      skull: 0.8,
      bot: 0.92,
      dome: 0.92,
      lamp: 0.74,
    }[head?.shape ?? 'round'] ?? 0.85);
  const hx = sx + 4;
  const neckY = shY + 4;
  const top = neckY - H - 6;
  const fx = hx + W / 2; // the face's front
  const eyeY = top + H * 0.46;

  // ---- Behind the body: cape, quiver, banner, pipes, long hair.
  const capeProp = src.props.find((p) => /_Cape$|_Cloak$/.test(p));
  const cape = has('shoulderCape')?.color ?? (capeProp ? shade(src.color, 0.6) : null);
  if (cape)
    d.add('chest', cape, [
      [sx - tw - 6, shY + 4],
      [sx + tw * 0.3, shY + 2],
      [100 + hw * 0.4, 318],
      [100 - hw - 18, 324],
    ]);
  const quiver = has('quiver');
  if (quiver) {
    d.add('chest', quiver.color, rect(sx - tw - 10, shY - 10, 13, 62));
    d.add('chest', '#d8d0b8', [
      [sx - tw - 9, shY - 10],
      [sx - tw - 4, shY - 24],
      [sx - tw - 1, shY - 10],
    ]);
  }
  const banner = has('banner');
  if (banner) {
    d.add('chest', '#2a1e16', rect(sx - tw - 4, shY - 96, 4, 120));
    d.add('chest', banner.color, rect(sx - tw - 30, shY - 92, 26, 40));
  }
  const pipes = has('pipes');
  if (pipes)
    for (const o of [0, 9]) {
      d.add('chest', pipes.color, rect(sx - tw - 6 + o, shY - 26, 6, 40));
      d.add('chest', '#ff7a2a', rect(sx - tw - 6 + o, shY - 30, 6, 4), true);
    }
  const hairStyle = head?.hair ?? 'bald';
  if (head && (hairStyle === 'long' || hairStyle === 'mane'))
    d.add('head', hair, [
      [hx - W / 2 - 4, top + 8],
      [hx + W * 0.1, top + 4],
      [hx + W * 0.05, neckY + (hairStyle === 'mane' ? 30 : 22)],
      [hx - W / 2 - (hairStyle === 'mane' ? 16 : 6), neckY + (hairStyle === 'mane' ? 34 : 26)],
    ]);
  if (head && hairStyle === 'braid') d.add('head', hair, rect(hx - W / 2 - 2, eyeY, 7, neckY - eyeY + 30));

  // ---- Back arm, off-hand gear, legs.
  const bax = sx - tw * 0.45;
  d.add('upperarm.l', sleeve, [
    [bax - 7, shY + 4],
    [bax + 7, shY + 4],
    [bax + 4, shY + 84],
    [bax - 8, shY + 82],
  ]);
  d.add('hand.l', robot ? metal : skin, rect(bax - 8, shY + 82, 12, 11));
  const off = src.props.find((p) => /_Offhand$/.test(p));
  if (off)
    d.add('hand.l', '#b8c0c8', [
      [bax - 2, shY + 92],
      [bax + 26, shY + 66],
      [bax + 30, shY + 70],
      [bax + 4, shY + 96],
    ]);
  d.add('upperleg.l', shade(pants, 0.85), [
    [100 - hw * 0.8, PUPPET_HIPS_Y],
    [100 + 2, PUPPET_HIPS_Y],
    [100 - 2, 336],
    [100 - 16, 336],
  ]);
  d.add('foot.l', leather, rect(100 - 19, 333, 22, PUPPET_FEET_Y - 333));
  d.add('upperleg.r', pants, [
    [100 - 2, PUPPET_HIPS_Y],
    [100 + hw * 0.8, PUPPET_HIPS_Y],
    [100 + 16, 336],
    [100 + 1, 336],
  ]);
  d.add('foot.r', shade(leather, 1.15), rect(100, 333, 25, PUPPET_FEET_Y - 333));
  const greaves = has('greaves');
  if (greaves) d.add('upperleg.r', greaves.color, rect(100 + 2, 288, 15, 42));

  // ---- Torso and what is worn on it.
  d.add('spine', main, [
    [sx - tw, shY],
    [sx + tw, shY],
    [100 + hw, PUPPET_HIPS_Y + 6],
    [100 - hw, PUPPET_HIPS_Y + 6],
  ]);
  for (const g of garb) garbPiece(d, g, { sx, shY, tw, hw, neckY, hx, metal });
  if (!garb.some((g) => g.piece === 'belt'))
    d.add('hips', leather, rect(100 - hw - 1, PUPPET_HIPS_Y - 6, hw * 2 + 2, 9));

  // ---- The head.
  if (f?.head === 'own') skullHead(d, { hx, top, H, W, fx, eyeY, neckY });
  else if (head) drawHead(d, head, { hx, top, H, W, fx, eyeY, neckY, skin, hair, dark, glowC, robot });

  // ---- Front arm, weapon, shield.
  const fax = sx + tw * 0.3;
  const hand: Pt = [fax + 28 * b.arms, shY + 66];
  d.add('upperarm.r', sleeve, [
    [fax - 8, shY + 2],
    [fax + 8, shY + 2],
    [hand[0] + 6, hand[1] - 4],
    [hand[0] - 6, hand[1] + 6],
  ]);
  const pd = has('pauldrons') ?? has('spikedPauldrons');
  if (pd) {
    d.add('upperarm.r', pd.color, oval(fax, shY + 10, 15, 13, 8, 180, 360));
    if (pd.piece === 'spikedPauldrons')
      d.add('upperarm.r', '#cfc6b4', [
        [fax - 4, shY - 2],
        [fax + 2, shY - 18],
        [fax + 6, shY - 1],
      ]);
  }
  const bracers = has('bracers');
  if (bracers) d.add('lowerarm.r', bracers.color, rect(hand[0] - 14, hand[1] - 14, 14, 10));
  weapon(d, src.props, hand, metal);
  d.add('hand.r', robot ? metal : skin, rect(hand[0] - 6, hand[1] - 5, 12, 12));
  const shield = src.props.find((p) => /Shield$/.test(p));
  if (shield) shieldPiece(d, shield, [sx - tw * 0.1, shY + 58], metal, src.color);

  return { pal: d.pal, pieces: d.pieces };
}

interface Body {
  sx: number;
  shY: number;
  tw: number;
  hw: number;
  neckY: number;
  hx: number;
  metal: string;
}

function garbPiece(d: Drawing, g: Garb, o: Body): void {
  const { sx, shY, tw, hw, neckY, hx } = o;
  const c = g.color;
  const H = PUPPET_HIPS_Y;
  switch (g.piece) {
    case 'robe':
    case 'skirt': {
      const bottom = g.piece === 'robe' ? 346 : 300;
      d.add('spine', c, [
        [sx - tw + 2, shY + 30],
        [sx + tw - 2, shY + 30],
        [100 + hw + (g.piece === 'robe' ? 16 : 10), bottom],
        [100 - hw - (g.piece === 'robe' ? 16 : 10), bottom],
      ]);
      return;
    }
    case 'tabard':
      d.add('spine', c, [
        [sx + tw - 16, shY + 6],
        [sx + tw + 2, shY + 6],
        [100 + hw + 6, 300],
        [100 + hw - 12, 300],
      ]);
      return;
    case 'apron':
    case 'loincloth':
      d.add('hips', c, [
        [100 + hw - 12, H - 4],
        [100 + hw + 3, H - 4],
        [100 + hw + 8, 312],
        [100 + hw - 10, 312],
      ]);
      if (g.piece === 'loincloth') d.add('hips', shade(c, 0.8), rect(100 - hw - 4, H - 4, 12, 70));
      return;
    case 'tassets':
      d.add('hips', c, [
        [100 - hw - 4, H - 6],
        [100 + hw + 4, H - 6],
        [100 + hw + 9, H + 30],
        [100 - hw - 9, H + 30],
      ]);
      return;
    case 'mantle':
      d.add('chest', c, [
        [sx - tw - 8, shY + 20],
        [sx - tw - 4, shY - 4],
        [hx - 6, neckY - 14],
        [sx + tw + 6, shY - 2],
        [sx + tw + 8, shY + 18],
        [sx + tw - 2, shY + 12],
        [sx, shY + 22],
        [sx - tw + 2, shY + 14],
      ]);
      return;
    case 'collar':
    case 'gorget':
      d.add('chest', g.piece === 'gorget' ? o.metal : c, [
        [hx - 14, neckY - 14],
        [hx + 14, neckY - 14],
        [hx + 20, shY + 12],
        [hx - 20, shY + 12],
      ]);
      return;
    case 'scarf':
      d.add('chest', c, rect(hx - 16, neckY - 10, 32, 12));
      d.add('chest', shade(c, 0.85), [
        [hx - 14, neckY - 4],
        [hx - 40, neckY + 10],
        [hx - 44, neckY + 22],
        [hx - 12, neckY + 6],
      ]);
      return;
    case 'sash':
    case 'chains':
    case 'bandolier':
      d.add('spine', g.piece === 'chains' ? '#7a7672' : c, [
        [sx - tw + 2, shY + 6],
        [sx - tw + 12, shY + 4],
        [sx + tw, H - 18],
        [sx + tw - 12, H - 14],
      ]);
      if (g.piece === 'bandolier')
        for (const t of [0.35, 0.6])
          d.add('spine', '#8a7a5a', rect(sx - tw + tw * 2 * t, shY + 8 + (H - shY) * t * 0.8, 9, 11));
      return;
    case 'belt':
      d.add('hips', c, rect(100 - hw - 2, H - 8, hw * 2 + 4, 11));
      d.add('hips', '#b89a50', rect(100 + hw - 8, H - 9, 9, 13));
      return;
    case 'beads':
      for (let i = 0; i < 4; i++) d.add('chest', c, oval(hx + 8 + i * 3, neckY + 4 + i * 7, 3.5, 3.5, 6));
      return;
    case 'plating':
      d.add('spine', c, [
        [sx + tw - 18, shY + 8],
        [sx + tw + 3, shY + 8],
        [sx + tw + 1, shY + 52],
        [sx + tw - 18, shY + 48],
      ]);
      return;
    case 'rivets':
      for (const y of [16, 30, 44]) d.add('spine', o.metal, rect(sx + tw - 8, shY + y, 5, 5));
      return;
    case 'satchel':
      d.add('hips', c, rect(100 - hw - 12, H + 2, 16, 24));
      return;
    case 'horn':
      d.add('hips', c, [
        [100 - hw - 6, H + 2],
        [100 - hw + 18, H + 8],
        [100 - hw + 20, H + 16],
        [100 - hw - 4, H + 10],
      ]);
      return;
    case 'lantern':
      d.add('hips', '#2a2420', rect(100 + hw - 2, H + 10, 12, 16));
      d.add('hips', c, rect(100 + hw + 1, H + 13, 6, 9), true);
      return;
    case 'tome':
      d.add('hips', c, rect(100 - hw - 10, H - 2, 14, 22));
      return;
    case 'vials':
      for (const x of [-10, -2, 6]) d.add('hips', c, rect(100 + x, H - 4, 5, 13), true);
      return;
    // Drawn elsewhere (behind the body, on the arms or legs), or on the head.
    case 'pauldrons':
    case 'spikedPauldrons':
    case 'shoulderCape':
    case 'quiver':
    case 'banner':
    case 'pipes':
    case 'bracers':
    case 'greaves':
      return;
  }
}

interface HeadBox {
  hx: number;
  top: number;
  H: number;
  W: number;
  fx: number;
  eyeY: number;
  neckY: number;
}

function skullHead(d: Drawing, o: HeadBox): void {
  const { hx, top, H, W, fx, eyeY, neckY } = o;
  d.add('head', '#d6ccb4', rect(hx - 6, neckY - 10, 12, 14));
  d.add('head', '#d6ccb4', oval(hx, top + H * 0.42, W / 2, H * 0.42, 10));
  d.add('head', '#d6ccb4', rect(hx - 2, top + H * 0.7, W / 2 + 2, H * 0.22));
  d.add('head', '#120d0b', oval(fx - W * 0.22, eyeY, 6, 7, 6));
  d.add('head', '#ff7a2a', oval(fx - W * 0.22, eyeY, 2.2, 2.2, 5), true);
  for (const x of [0.1, 0.25, 0.4]) d.add('head', '#120d0b', rect(hx + W * x, top + H * 0.76, 2, 7));
}

interface HeadStyle extends HeadBox {
  skin: string;
  hair: string;
  dark: string;
  glowC: string;
  robot: boolean;
}

function drawHead(d: Drawing, h: Head, o: HeadStyle): void {
  const { hx, top, H, W, fx, eyeY, neckY, skin, hair, dark, glowC, robot } = o;
  const cx = hx;
  const cy = top + H / 2;
  // Neck.
  d.add('head', robot ? '#2a2a2e' : shade(skin, 0.85), rect(hx - 7, neckY - 12, 14, 16));
  // Ears behind the skull.
  if (h.ears === 'pointed')
    d.add('head', skin, [
      [cx - W * 0.1, eyeY - 2],
      [cx - W * 0.5, eyeY - 22],
      [cx - W * 0.2, eyeY + 10],
    ]);
  if (h.ears === 'big') d.add('head', skin, oval(cx - W * 0.12, eyeY + 4, 8, 12, 8));
  // The skull, by shape.
  switch (h.shape) {
    case 'bot':
      d.add('head', skin, rect(cx - W / 2, top + 4, W, H - 6));
      break;
    case 'lamp':
      d.add('head', skin, rect(cx - W / 2, top + 6, W, H - 8));
      d.add('head', shade(skin, 0.7), rect(cx - W / 2 - 3, top + 2, W + 6, 7));
      break;
    case 'dome':
      d.add('head', '#2d2a28', rect(cx - W / 2, top + H * 0.55, W, H * 0.42));
      d.add('head', '#9fd6e8', oval(cx, top + H * 0.56, W / 2, H * 0.5, 10, 180, 360));
      break;
    case 'square':
      d.add('head', skin, [
        [cx - W / 2, top + 8],
        [cx + W / 2 - 6, top + 4],
        [cx + W / 2, top + 14],
        [cx + W / 2, top + H - 4],
        [cx - W / 2 + 6, top + H],
        [cx - W / 2, top + H - 10],
      ]);
      break;
    case 'gaunt':
      d.add('head', skin, [
        [cx - W / 2, top + 10],
        [cx - W * 0.1, top],
        [cx + W / 2, top + 12],
        [cx + W / 2 + 2, top + H * 0.62],
        [cx + W * 0.3, top + H + 2],
        [cx - W * 0.2, top + H - 6],
        [cx - W / 2, top + H * 0.6],
      ]);
      break;
    default:
      d.add('head', skin, oval(cx, cy, W / 2, H / 2, 12));
  }
  // Jaw.
  if (h.jaw === 'strong' || h.jaw === 'heavy')
    d.add(
      'head',
      shade(skin, 0.95),
      rect(cx - W * 0.1, top + H * 0.68, W * 0.6 + (h.jaw === 'heavy' ? 4 : 0), H * 0.3),
    );
  if (h.jaw === 'pointed')
    d.add('head', skin, [
      [cx, top + H * 0.75],
      [fx, top + H * 0.75],
      [fx - 4, top + H + 8],
    ]);
  if (!robot) d.add('head', shade(skin, 0.4), rect(fx - 10, top + H * 0.78, 9, 2.5));
  // Brow.
  if ((h.brow ?? 0) > 0)
    d.add(
      'head',
      shade(skin, 0.75),
      rect(fx - W * 0.42, eyeY - 8 - 3 * (h.brow ?? 0), W * 0.45, 3 + 3 * (h.brow ?? 0)),
    );
  // Eyes.
  const ex = fx - W * 0.24;
  const eyes = h.eyes ?? 'dots';
  if (eyes === 'visor') d.add('head', glowC, rect(cx - W * 0.1, eyeY - 3, W * 0.6 + 2, 6), true);
  else if (eyes === 'lens') {
    d.add('head', dark, oval(fx - 4, eyeY, 9, 9, 8));
    d.add('head', glowC, oval(fx - 3, eyeY, 5, 5, 8), true);
  } else if (eyes === 'glow') d.add('head', glowC, rect(ex - 4, eyeY - 2, 8, 4), true);
  else if (eyes === 'hollow') d.add('head', dark, oval(ex, eyeY, 6, 6, 6));
  else if (eyes === 'slits') d.add('head', dark, rect(ex - 5, eyeY - 1, 10, 2.5));
  else if (eyes === 'patch') {
    d.add('head', dark, oval(ex, eyeY, 5, 5, 6));
    d.add('head', dark, rect(cx - W / 2, eyeY - 7, W, 2.5));
  } else d.add('head', dark, rect(ex - 2.5, eyeY - 2.5, 5, 5));
  // Nose.
  const ny = eyeY + 4;
  if ((h.nose === 'small' || h.nose === undefined) && !robot)
    d.add('head', skin, [
      [fx - 2, ny],
      [fx + 5, ny + 9],
      [fx - 2, ny + 11],
    ]);
  if (h.nose === 'hook')
    d.add('head', skin, [
      [fx - 2, ny - 4],
      [fx + 9, ny + 8],
      [fx + 4, ny + 14],
      [fx - 2, ny + 12],
    ]);
  if (h.nose === 'long')
    d.add('head', skin, [
      [fx - 2, ny - 2],
      [fx + 14, ny + 10],
      [fx - 2, ny + 12],
    ]);
  if (h.nose === 'broad') d.add('head', skin, rect(fx - 4, ny, 9, 11));
  if (h.nose === 'snout') d.add('head', shade(skin, 0.85), rect(fx - 2, ny + 2, 14, 10));
  if (h.scar)
    d.add('head', '#8a4a40', [
      [ex - 6, eyeY - 10],
      [ex - 3, eyeY - 11],
      [ex + 6, eyeY + 10],
      [ex + 3, eyeY + 11],
    ]);
  // Beard.
  const beard = h.beard ?? 'none';
  const chin = top + H * 0.8;
  if (beard === 'stubble')
    d.add('head', shade(skin, 0.7), rect(cx - W * 0.1, top + H * 0.62, W * 0.6, H * 0.34));
  if (beard === 'full' || beard === 'long' || beard === 'braided' || beard === 'forked') {
    const len = beard === 'full' ? 16 : beard === 'forked' ? 30 : 42;
    d.add('head', hair, [
      [cx - W * 0.15, top + H * 0.6],
      [fx + 2, top + H * 0.62],
      [fx - 2, chin + len * 0.6],
      [cx + W * 0.2, chin + len],
      [cx - W * 0.08, chin + len * 0.5],
    ]);
    if (beard === 'forked')
      d.add('head', hair, [
        [cx + W * 0.25, chin + 10],
        [cx + W * 0.32, chin + 40],
        [cx + W * 0.4, chin + 12],
      ]);
    if (beard === 'braided') d.add('head', '#b08a3a', rect(cx + W * 0.15, chin + len - 4, 7, 6));
  }
  if (beard === 'goatee')
    d.add('head', hair, [
      [fx - 10, chin],
      [fx, chin],
      [fx - 6, chin + 14],
    ]);
  if (beard === 'mustache' || beard === 'goatee' || beard === 'forked')
    d.add('head', hair, [
      [fx - 12, ny + 13],
      [fx + 4, ny + 12],
      [fx + 1, ny + 17],
      [fx - 14, ny + 18],
    ]);
  // Hair on top.
  const hs = h.hair ?? 'bald';
  if (hs !== 'bald' && hs !== 'tonsure') {
    const k = hs === 'shaved' ? shade(hair, 1.3) : hair;
    d.add('head', k, [
      [cx - W / 2 - 2, top + H * 0.55],
      [cx - W / 2 - 2, top + 6],
      [cx - W * 0.1, top - 4],
      [cx + W * 0.4, top + 2],
      [cx + W / 2 - 4, top + H * 0.25],
      [cx + W * 0.05, top + H * 0.18],
      [cx - W * 0.2, top + H * 0.45],
    ]);
  }
  if (hs === 'tonsure') d.add('head', hair, rect(cx - W / 2, top + H * 0.22, W * 0.7, 6));
  if (hs === 'topknot') d.add('head', hair, oval(cx - W * 0.15, top - 6, 7, 7, 8));
  if (hs === 'mohawk') d.add('head', hair, rect(cx - W * 0.35, top - 12, W * 0.6, 14));
  if (hs === 'bun') d.add('head', hair, oval(cx - W / 2 - 4, top + H * 0.32, 8, 8, 8));
  if (hs === 'wild')
    for (let i = 0; i < 4; i++)
      d.add('head', hair, [
        [cx - W * 0.45 + i * W * 0.25, top + 6],
        [cx - W * 0.5 + i * W * 0.25, top - 14],
        [cx - W * 0.3 + i * W * 0.25, top + 4],
      ]);
  // Mask.
  const mc = h.maskColor ?? '#2a2a2a';
  const mask = h.mask ?? 'none';
  if (mask === 'cloth') d.add('head', mc, rect(cx - W * 0.2, ny - 2, W * 0.7 + 3, H * 0.4));
  if (mask === 'beak') {
    d.add('head', mc, oval(cx, cy - 2, W / 2 + 2, H / 2 - 2, 10));
    d.add('head', mc, [
      [fx - 4, ny - 4],
      [fx + 34, ny + 18],
      [fx - 4, ny + 14],
    ]);
    d.add('head', '#c9b26a', oval(ex, eyeY, 4, 4, 6), true);
  }
  if (mask === 'oni' || mask === 'iron' || mask === 'grille' || mask === 'menpo' || mask === 'bone') {
    const from = mask === 'menpo' ? ny + 4 : mask === 'bone' ? top + H * 0.2 : top + H * 0.22;
    const to = mask === 'bone' ? eyeY + 8 : top + H * 0.92;
    const col = mask === 'bone' ? '#d9cfb8' : mc;
    d.add('head', col, [
      [cx + W * 0.05, from],
      [fx + 3, from + 2],
      [fx + 5, to - 6],
      [cx + W * 0.1, to],
    ]);
    if (mask === 'iron') d.add('head', dark, rect(cx + W * 0.1, eyeY - 2, W * 0.42, 3));
    if (mask === 'grille')
      for (const y of [0, 6, 12]) d.add('head', dark, rect(cx + W * 0.15, ny + y, W * 0.35, 2));
    if (mask === 'oni') {
      d.add('head', '#ff7a2a', rect(ex - 4, eyeY - 2, 8, 4), true);
      d.add('head', '#e8dcc0', rect(cx + W * 0.15, ny + 12, W * 0.32, 4));
    }
    if (mask === 'bone') d.add('head', dark, oval(ex, eyeY, 5, 5, 6));
  }
  if (mask === 'veil') d.add('head', mc, rect(cx + W * 0.05, eyeY + 4, W * 0.48, H * 0.75));
  headwear(d, h, { cx, top, H, W, fx, eyeY });
}

function headwear(
  d: Drawing,
  h: Head,
  o: { cx: number; top: number; H: number; W: number; fx: number; eyeY: number },
): void {
  const { cx, top, H, W, fx, eyeY } = o;
  const c = h.headwearColor ?? '#3a2c22';
  const gold = '#c9a23a';
  switch (h.headwear ?? 'none') {
    case 'hood':
    case 'cowl':
    case 'coif':
      d.add('head', c, [
        [cx - W / 2 - 8, top + H + (h.headwear === 'cowl' ? 26 : 14)],
        [cx - W / 2 - 10, top + 4],
        [cx - W * 0.1, top - 10],
        [cx + W * 0.45, top - 2],
        [fx + 4, top + H * 0.3],
        [cx + W * 0.25, top + H * 0.22],
        [cx - W * 0.05, top + H * 0.62],
        [cx - W * 0.05, top + H + 8],
      ]);
      return;
    case 'kabuto':
      d.add('head', c, oval(cx, top + H * 0.28, W / 2 + 6, H * 0.4, 10, 180, 360));
      d.add('head', c, [
        [cx - W / 2 - 6, top + H * 0.26],
        [cx + W * 0.1, top + H * 0.26],
        [cx - W * 0.1, top + H * 0.62],
        [cx - W / 2 - 18, top + H * 0.66],
      ]);
      d.add('head', gold, [
        [cx + W * 0.2, top - 4],
        [cx + W * 0.42, top - 26],
        [cx + W * 0.3, top - 2],
      ]);
      return;
    case 'greathelm':
      d.add('head', c, rect(cx - W / 2 - 4, top - 4, W + 8, H + 4));
      d.add('head', '#120d0b', rect(cx + W * 0.05, eyeY - 2, W * 0.5, 4));
      return;
    case 'crown':
    case 'circlet':
    case 'laurel': {
      const y = h.headwear === 'circlet' ? top + H * 0.32 : top + 2;
      const col = h.headwear === 'laurel' ? '#5a7a3a' : c;
      d.add('head', col, rect(cx - W / 2, y, W, 6));
      if (h.headwear === 'crown')
        for (let i = 0; i < 3; i++)
          d.add('head', col, [
            [cx - W / 2 + i * (W / 3), y],
            [cx - W / 2 + i * (W / 3) + W / 6, y - 12],
            [cx - W / 2 + (i + 1) * (W / 3), y],
          ]);
      if (h.headwear === 'circlet') d.add('head', '#7fd0ff', rect(fx - 6, y, 5, 6), true);
      return;
    }
    case 'widebrim':
      d.add('head', c, rect(cx - W / 2 - 14, top + 6, W + 30, 5));
      d.add('head', c, rect(cx - W * 0.4, top - 14, W * 0.8, 21));
      return;
    case 'pointed':
      d.add('head', c, rect(cx - W / 2 - 10, top + 6, W + 22, 5));
      d.add('head', c, [
        [cx - W * 0.45, top + 7],
        [cx - W * 0.6, top - 44],
        [cx + W * 0.45, top + 7],
      ]);
      return;
    case 'mitre':
      d.add('head', c, [
        [cx - W * 0.4, top + 8],
        [cx - W * 0.1, top - 36],
        [cx + W * 0.4, top + 8],
      ]);
      d.add('head', gold, rect(cx - W * 0.12, top - 22, 4, 28));
      return;
    case 'eboshi':
      d.add('head', '#141210', [
        [cx - W * 0.4, top + 6],
        [cx - W * 0.5, top - 30],
        [cx - W * 0.1, top - 26],
        [cx + W * 0.2, top + 6],
      ]);
      return;
    case 'turban':
      d.add('head', c, oval(cx - 2, top + 6, W / 2 + 6, H * 0.3, 10, 180, 360));
      d.add('head', '#d63a3a', oval(fx - 6, top + 2, 3.5, 4, 6), true);
      return;
    case 'antlers':
    case 'horns':
      for (const s of [-1, 1]) {
        const bx = cx + s * W * 0.2;
        if (h.headwear === 'horns')
          d.add('head', c, [
            [bx - 4, top + 4],
            [bx + s * 10, top - 22],
            [bx + 4, top + 6],
          ]);
        else {
          d.add('head', c, rect(bx - 2, top - 30, 4, 34));
          d.add('head', c, [
            [bx, top - 18],
            [bx + s * 16, top - 30],
            [bx + s * 2, top - 14],
          ]);
        }
      }
      return;
    case 'feather':
      d.add('head', c, oval(cx, top + H * 0.25, W / 2 + 2, H * 0.3, 10, 180, 360));
      d.add('head', '#c8c0b0', [
        [cx - W * 0.2, top + 2],
        [cx - W * 0.7, top - 30],
        [cx - W * 0.1, top - 2],
      ]);
      return;
    case 'bandana':
    case 'skullcap':
      d.add('head', c, oval(cx, top + H * 0.32, W / 2 + 2, H * 0.36, 10, 180, 360));
      if (h.headwear === 'bandana')
        d.add('head', c, [
          [cx - W / 2, top + H * 0.3],
          [cx - W / 2 - 16, top + H * 0.52],
          [cx - W / 2 - 4, top + H * 0.36],
        ]);
      return;
    case 'antenna':
      d.add('head', c, rect(cx - 2, top - 24, 4, 26));
      d.add('head', '#ff5a3a', oval(cx, top - 26, 4, 4, 6), true);
      return;
    case 'crest':
      d.add('head', c, [
        [cx - W * 0.45, top + 4],
        [cx - W * 0.2, top - 12],
        [cx + W * 0.35, top - 10],
        [cx + W * 0.4, top + 4],
      ]);
      return;
    case 'halo':
      d.add(
        'head',
        c,
        [
          [cx - W * 0.5, top - 16],
          [cx + W * 0.5, top - 16],
          [cx + W * 0.4, top - 11],
          [cx - W * 0.4, top - 11],
        ],
        true,
      );
      return;
    case 'none':
      return;
  }
}

/** The weapon in the main hand, by the gear the look lists. */
function weapon(d: Drawing, props: readonly string[], [x, y]: Pt, metal: string): void {
  const has = (re: RegExp): boolean => props.some((p) => re.test(p) && !/Offhand/.test(p));
  const wood = '#5a3a22';
  const steel = '#b8c0c8';
  if (has(/^2H_Staff$/)) {
    d.add('hand.r', wood, rect(x - 2, y - 120, 5, 176));
    d.add('hand.r', metal, rect(x - 7, y - 128, 15, 12));
    d.add('hand.r', '#c7a6ff', oval(x + 0.5, y - 133, 6, 6, 8), true);
  } else if (has(/^1H_Wand$/)) {
    d.add('hand.r', wood, [
      [x - 2, y + 2],
      [x + 20, y - 30],
      [x + 24, y - 28],
      [x + 2, y + 4],
    ]);
    d.add('hand.r', '#7fd0ff', oval(x + 23, y - 32, 4, 4, 6), true);
  } else if (has(/^(Spear)$/)) {
    d.add('hand.r', wood, [
      [x - 30, y + 40],
      [x + 46, y - 70],
      [x + 50, y - 67],
      [x - 26, y + 43],
    ]);
    d.add('hand.r', steel, [
      [x + 44, y - 72],
      [x + 62, y - 96],
      [x + 52, y - 66],
    ]);
  } else if (has(/^(Bow|Longbow)$/)) {
    const L = props.includes('Longbow') ? 80 : 60;
    d.add('hand.r', wood, [
      [x + 4, y - L],
      [x + 18, y - L * 0.4],
      [x + 18, y + L * 0.4],
      [x + 4, y + L],
      [x + 9, y + L * 0.3],
      [x + 9, y - L * 0.3],
    ]);
    d.add('hand.r', '#d8d0b8', rect(x + 3, y - L, 1.5, L * 2));
  } else if (has(/Crossbow$/)) {
    d.add('hand.r', wood, rect(x - 10, y - 6, 52, 8));
    d.add('hand.r', metal, rect(x + 30, y - 26, 6, 48));
  } else if (has(/^2H_Axe$/) || has(/^1H_Axe$/)) {
    const L = has(/^2H_Axe$/) ? 110 : 70;
    d.add('hand.r', wood, [
      [x - 3, y + 20],
      [x + 18, y - L],
      [x + 23, y - L + 2],
      [x + 2, y + 22],
    ]);
    d.add('hand.r', steel, [
      [x + 16, y - L + 6],
      [x + 46, y - L - 14],
      [x + 50, y - L + 34],
      [x + 18, y - L + 22],
    ]);
  } else if (has(/^(2H_Sword|1H_Sword|Knife)$/)) {
    const L = has(/^2H_Sword$/) ? 110 : has(/^1H_Sword$/) ? 74 : 34;
    d.add('hand.r', steel, [
      [x - 2, y - 6],
      [x + L * 0.4, y - L],
      [x + L * 0.4 + 6, y - L + 2],
      [x + 4, y - 4],
    ]);
    d.add('hand.r', '#6a5a3a', rect(x - 8, y - 10, 16, 5));
  } else if (has(/^Spellbook/)) {
    d.add('hand.r', '#4a1a12', rect(x - 4, y - 18, 22, 16));
    d.add('hand.r', '#e8dcc0', rect(x - 2, y - 17, 18, 3));
  } else if (has(/^Mug$/)) d.add('hand.r', '#8a6a3a', rect(x, y - 12, 12, 14));
  else if (has(/^Throwable$/))
    d.add('hand.r', steel, [
      [x + 4, y - 14],
      [x + 9, y - 6],
      [x + 18, y - 6],
      [x + 9, y],
    ]);
}

function shieldPiece(d: Drawing, kind: string, [x, y]: Pt, metal: string, accent: string): void {
  if (/Round/.test(kind)) {
    d.add('lowerarm.l', /Barbarian/.test(kind) ? '#6a4a2a' : metal, oval(x, y, 24, 26, 12));
    d.add('lowerarm.l', shade(accent, 0.7), oval(x, y, 7, 7, 8));
  } else if (/Rectangle/.test(kind)) {
    d.add('lowerarm.l', metal, rect(x - 18, y - 36, 36, 72));
    d.add('lowerarm.l', shade(accent, 0.7), rect(x - 3, y - 30, 6, 60));
  } else if (/Spike/.test(kind)) {
    d.add('lowerarm.l', metal, oval(x, y, 24, 26, 12));
    d.add('lowerarm.l', '#cfc6b4', [
      [x + 18, y - 4],
      [x + 38, y],
      [x + 18, y + 4],
    ]);
  } else {
    // A kite (badge) shield with the faction colour.
    d.add('lowerarm.l', metal, [
      [x - 24, y - 34],
      [x + 24, y - 34],
      [x + 20, y + 14],
      [x, y + 40],
      [x - 20, y + 14],
    ]);
    d.add('lowerarm.l', shade(accent, 0.75), rect(x - 3, y - 28, 6, 54));
    d.add('lowerarm.l', shade(accent, 0.75), rect(x - 16, y - 12, 32, 6));
  }
}
