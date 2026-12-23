/**
 * A letter canvas for sprites drawn from joints (spec 0131): limbs, blobs, hanging cloth and stamped
 * pixel art, clipped to the frame and the ground line. Light falls from the top left, as in the kit.
 */
import type { SpritePart } from '../types';

export type Pt = readonly [number, number];
/** Letters from lit to dark. */
export type Tones = readonly [string, string, string];

/** A fixed scatter in 0..1, so rags and rot fall the same way in every frame. */
export const scatter = (n: number): number => {
  let h = Math.imul(n ^ 0x5bd1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

export interface Cloth {
  readonly top: number;
  readonly bottom: number;
  /** Left and right edge at `k`, 0 at the top to 1 at the hem. */
  readonly edges: (k: number) => Pt;
  readonly tones: Tones;
  /** How deep the hem is torn, in pixels. */
  readonly torn: number;
  readonly seed?: number;
}

export class Ink {
  private readonly px: string[];
  constructor(
    readonly w: number,
    readonly h: number,
    /** Lowest row a pixel may take. */
    readonly floor: number,
  ) {
    this.px = new Array<string>(w * h).fill('');
  }

  /** Keeps two pixels off the frame's edge: one for the outline, one clear. */
  set(x: number, y: number, ch: string): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 2 || y < 2 || x > this.w - 3 || y > this.floor) return;
    this.px[y * this.w + x] = ch;
  }

  /** The letter at x, y, or '' where nothing is drawn. */
  get(x: number, y: number): string {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? '' : (this.px[y * this.w + x] as string);
  }

  /** Every drawn pixel. */
  each(visit: (x: number, y: number, ch: string) => void): void {
    this.px.forEach((ch, i) => {
      if (ch) visit(i % this.w, Math.floor(i / this.w), ch);
    });
  }

  /** A limb from a to b, `r` its half width. */
  limb(a: Pt, b: Pt, r: number, [lit, body, dark]: Tones): void {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy || 1;
    const len = Math.sqrt(len2);
    // The side whose normal faces up and left is lit.
    const side = dy - dx >= 0 ? -1 : 1;
    for (let y = Math.floor(Math.min(a[1], b[1]) - r); y <= Math.max(a[1], b[1]) + r; y++) {
      for (let x = Math.floor(Math.min(a[0], b[0]) - r); x <= Math.max(a[0], b[0]) + r; x++) {
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / len2));
        if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) > r) continue;
        const across = (((x - a[0]) * dy - (y - a[1]) * dx) / len) * side * -1;
        this.set(x, y, across < -r * 0.3 ? lit : across > r * 0.35 ? dark : body);
      }
    }
  }

  /** A bone: a thin shaft with a knuckle at each end. */
  bone(a: Pt, b: Pt, t: Tones): void {
    this.limb(a, b, 0.8, t);
    for (const [x, y] of [a, b]) {
      this.set(x, y, t[0]);
      this.set(x + 1, y, t[1]);
      this.set(x, y + 1, t[1]);
      this.set(x + 1, y + 1, t[2]);
    }
  }

  blob(cx: number, cy: number, rx: number, ry: number, [lit, body, dark]: Tones): void {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const u = (x - cx) / rx;
        const v = (y - cy) / ry;
        if (u * u + v * v > 1) continue;
        const l = u + v;
        this.set(x, y, l < -0.5 ? lit : l > 0.45 ? dark : body);
      }
    }
  }

  /** Hanging cloth in folds, its hem torn to rags. */
  cloth(c: Cloth): void {
    const seed = c.seed ?? 0;
    const height = Math.max(1, c.bottom - c.top);
    for (let y = Math.round(c.top); y <= c.bottom; y++) {
      const k = (y - c.top) / height;
      const [l, r] = c.edges(k);
      const n = Math.round(r - l);
      for (let i = 0; i <= n; i++) {
        const rag = Math.floor(i / 2);
        if (y > c.bottom - scatter(rag * 7 + seed) * c.torn) continue;
        const fold = scatter(Math.floor((i / (n + 1)) * 5) + seed * 3 + 40);
        const ch =
          i === 0
            ? c.tones[0]
            : i >= n - 1 || fold > 0.66
              ? c.tones[2]
              : fold < 0.25
                ? c.tones[0]
                : c.tones[1];
        this.set(l + i, y, ch);
      }
    }
  }

  stamp(rows: readonly string[], x: number, y: number, map?: Readonly<Record<string, string>>): void {
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const ch = row[rx] as string;
        if (ch !== '.') this.set(x + rx, y + ry, map?.[ch] ?? ch);
      }
    });
  }

  /** Breaks the drawing up in clumps, `gone` of it lost (0 to 1). */
  dissolve(gone: number): void {
    for (let i = 0; i < this.px.length; i++) {
      const x = i % this.w;
      const y = (i - x) / this.w;
      if (scatter((x >> 1) * 131 + (y >> 1) * 17) < gone) this.px[i] = '';
    }
  }

  /** The drawing as a part cut to its bounds, and where it goes; null when nothing was drawn. */
  toPart(id: string): { part: SpritePart; x: number; y: number } | null {
    let x0 = this.w;
    let y0 = this.h;
    let x1 = -1;
    let y1 = -1;
    this.px.forEach((ch, i) => {
      if (!ch) return;
      const x = i % this.w;
      const y = (i - x) / this.w;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    });
    if (x1 < 0) return null;
    const rows: string[] = [];
    for (let y = y0; y <= y1; y++) {
      let row = '';
      for (let x = x0; x <= x1; x++) row += this.px[y * this.w + x] || '.';
      rows.push(row);
    }
    return { part: { id, rows }, x: x0, y: y0 };
  }
}
