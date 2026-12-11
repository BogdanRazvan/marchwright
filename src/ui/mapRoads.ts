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

/** Points about `step` apart along a road, with its heading there in degrees, clear of both its ends. */
export function alongRoad(
  a: Pt,
  b: Pt,
  step: number,
  clearA: number,
  clearB: number,
): (Pt & { angle: number })[] {
  const dx = (b.x - a.x) * 0.5;
  const out: (Pt & { angle: number })[] = [];
  let prev: Pt = a;
  for (let i = 1; i <= 200; i++) {
    const t = i / 200;
    const u = 1 - t;
    const p = {
      x: u ** 3 * a.x + 3 * u * u * t * (a.x + dx) + 3 * u * t * t * (b.x - dx) + t ** 3 * b.x,
      y: u ** 3 * a.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t ** 3 * b.y,
    };
    const last = out[out.length - 1];
    if (
      Math.hypot(p.x - a.x, p.y - a.y) >= clearA &&
      Math.hypot(p.x - b.x, p.y - b.y) >= clearB &&
      (!last || Math.hypot(p.x - last.x, p.y - last.y) >= step)
    )
      out.push({ ...p, angle: (Math.atan2(p.y - prev.y, p.x - prev.x) * 180) / Math.PI });
    prev = p;
  }
  return out;
}
