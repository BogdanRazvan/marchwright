/**
 * The land around a fight's place (spec 0072), in board units: what the `land` arenas lay around the
 * board. Plain data, made from the act map's land (`src/ui/mapLand.ts`). x runs to the board's right,
 * z towards the camera (map up is behind the board).
 */
export type LandSeason = 'spring' | 'summer' | 'autumn' | 'winter';

export interface LandThing {
  readonly kind: 'field' | 'tree' | 'house' | 'tuft' | 'mill';
  readonly x: number;
  readonly z: number;
  /** A field's width (along x before its turn), depth and turn in degrees. */
  readonly w?: number;
  readonly d?: number;
  readonly ang?: number;
}

export interface LandSpot {
  readonly season: LandSeason;
  readonly things: readonly LandThing[];
  /** The river's centre line and width, frozen in winter. */
  readonly river?: {
    readonly pts: readonly (readonly [number, number])[];
    readonly width: number;
    readonly frozen: boolean;
  };
  /** The roads that touch the place. */
  readonly roads: readonly (readonly (readonly [number, number])[])[];
}

/** A short key for a spot: same land, same key (the arena cache uses it). */
export function landKey(s: LandSpot): string {
  const r = (v: number): string => (Math.round(v * 10) / 10).toString();
  const things = s.things.map(
    (t) => `${t.kind[0]}${r(t.x)},${r(t.z)}${t.w ? `,${r(t.w)},${r(t.d ?? 0)},${r(t.ang ?? 0)}` : ''}`,
  );
  const river = s.river
    ? `R${r(s.river.width)}:${s.river.pts.map(([x, z]) => `${r(x)},${r(z)}`).join(';')}`
    : '';
  const roads = s.roads.map((l) => l.map(([x, z]) => `${r(x)},${r(z)}`).join(';')).join('|');
  return `${s.season}/${things.join(' ')}/${river}/${roads}`;
}
