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
