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

/**
 * A sample place for the library's arenas (spec 0072): fields, copses, two cottages and a mill by a river
 * that runs behind the board, a road in from the left that crosses it, and one from the right.
 */
export function landSample(season: LandSeason): LandSpot {
  const t = (
    kind: LandThing['kind'],
    x: number,
    z: number,
    w?: number,
    d?: number,
    ang?: number,
  ): LandThing => (w === undefined ? { kind, x, z } : { kind, x, z, w, d: d ?? w, ang: ang ?? 0 });
  return {
    season,
    things: [
      t('field', -9, -2, 4.5, 3, 12),
      t('field', 9.5, 1.5, 5, 3.2, -8),
      t('field', -8.5, 4.5, 3.6, 2.6, 20),
      t('field', 3, -12.5, 5, 3, 4),
      t('tree', -7, -9),
      t('tree', -10.5, -7.5),
      t('tree', 8, -9.5),
      t('tree', 11, -5),
      t('tree', -6.2, 0.5),
      t('house', -4.5, -10.5),
      t('house', 7.5, -3.5),
      t('mill', 1.5, -10.5),
      t('tuft', 6, 5.5),
      t('tuft', -6, 7),
    ],
    river: {
      pts: [
        [-16, -4],
        [-10, -6.5],
        [-4, -7.5],
        [2, -7.2],
        [8, -7],
        [14, -9],
        [18, -12],
      ],
      width: 2.2,
      frozen: season === 'winter',
    },
    roads: [
      [
        [-16, 1],
        [-10, 0.5],
        [-6, 0],
        [-4, 0],
      ],
      [
        [0, -4],
        [0.5, -8],
        [1.5, -14],
      ],
      [
        [4, 1],
        [8, 2.5],
        [16, 3],
      ],
    ],
  };
}
