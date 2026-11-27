import type { UnitDef } from '../core/defs';

/** The art kit's silhouette for a unit's role (the art was drawn per silhouette, not per faction). */
export type ArtShape = 'guardian' | 'blade' | 'ranger' | 'mage';

const SHAPE: Record<UnitDef['role'], ArtShape> = {
  tank: 'guardian',
  fighter: 'blade',
  marksman: 'ranger',
  caster: 'mage',
  turret: 'guardian',
};

export const artShape = (def: UnitDef): ArtShape => SHAPE[def.role];
