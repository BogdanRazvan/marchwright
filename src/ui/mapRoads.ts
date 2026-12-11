/**
 * The act map's roads (spec 0062): each road eases out of one place and into the next, and a road that
 * crosses from one lane to another does so on a plank bridge halfway along.
 */
export interface Pt {
  x: number;
  y: number;
}

/** A road leaves and enters its places level, so lanes read as lanes. */
export function roadPath(a: Pt, b: Pt): string {
  const dx = (b.x - a.x) * 0.5;
  return `M${a.x} ${a.y}C${a.x + dx} ${a.y} ${b.x - dx} ${b.y} ${b.x} ${b.y}`;
}

/** The middle of a road and its heading there in degrees: where its bridge stands. */
export function midRoad(a: Pt, b: Pt): Pt & { angle: number } {
  // The curve's tangent halfway is (0.75 dx, 1.5 dy) for these level control points.
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    angle: (Math.atan2(2 * (b.y - a.y), b.x - a.x) * 180) / Math.PI,
  };
}

/** An arrow's head: how long it is, and half its widest. */
const HEAD = { l: 34, w: 24 };

/**
 * A campaign arrow (spec 0062, round 4): a broad shaft that widens as it goes, sweeping out of `a` and
 * ending with its point on the ring of radius `r` around `b`, so the head is never hidden by the place.
 * A close place gets a straight arrow with a smaller head. `out` is the radius of what stands on `a`.
 */
export function arrowPath(a: Pt, b: Pt, r: number, out = 0): string {
  const far = Math.hypot(b.x - a.x, b.y - a.y);
  // Away first, then in from the side: three roads fan out instead of lying on each other.
  const bend = far < 150 ? 0.5 : 0.2;
  const q = { x: a.x + (b.x - a.x) * bend, y: far < 150 ? (a.y + b.y) / 2 : b.y };
  const pts: Pt[] = [];
  for (let i = 0; i <= 200; i++) {
    const t = i / 200;
    const m = 1 - t;
    const p = {
      x: m * m * a.x + 2 * m * t * q.x + t * t * b.x,
      y: m * m * a.y + 2 * m * t * q.y + t * t * b.y,
    };
    if (pts.length > 0 && Math.hypot(p.x - b.x, p.y - b.y) < r) break;
    pts.push(p);
  }
  const tip = pts[pts.length - 1] as Pt;
  const gap = (p: Pt): number => Math.hypot(tip.x - p.x, tip.y - p.y);
  const room = Math.max(12, gap(a) - out);
  const k = Math.min(1, room / HEAD.l);
  const shaft = pts.filter((p) => gap(p) >= HEAD.l * k);
  const base = shaft[shaft.length - 1] ?? a;
  const left: string[] = [];
  const right: string[] = [];
  const at = (p: Pt): string => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  const side = (p: Pt, ux: number, uy: number, w: number): void => {
    left.push(at({ x: p.x - uy * w, y: p.y + ux * w }));
    right.unshift(at({ x: p.x + uy * w, y: p.y - ux * w }));
  };
  const line = shaft.length > 1 ? shaft : [a, base];
  for (let i = 0; i < line.length; i += 1) {
    const p = line[i] as Pt;
    const to = line[i + 1] ?? tip;
    const l = Math.hypot(to.x - p.x, to.y - p.y) || 1;
    side(p, (to.x - p.x) / l, (to.y - p.y) / l, 4 + 8 * (i / Math.max(1, line.length - 1)));
  }
  const l = gap(base) || 1;
  side(base, (tip.x - base.x) / l, (tip.y - base.y) / l, Math.max(18, HEAD.w * k));
  return `M${[...left, at(tip), ...right].join('L')}Z`;
}
