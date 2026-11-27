import type { AbilityDef } from '../core/defs';
import { COMMONS } from './roster';

/** The boss's and the turret's abilities, plus every common's (defined with its unit in roster.ts). */
export const abilities: Record<string, AbilityDef> = {
  ...Object.fromEntries(COMMONS.map((c) => [c.ability.id, c.ability])),
  cinderfall: {
    id: 'cinderfall',
    name: 'Cinderfall',
    description:
      'Rains fire on enemies within {0.target.radius} cells of its target for {0.0} damage and stuns them for {0.1}s.',
    steps: [
      {
        target: { kind: 'area', center: 'currentTarget', radius: 2, team: 'enemies' },
        effects: [
          { type: 'damage', damageType: 'magic', amount: { flat: 260, ap: true } },
          { type: 'stun', durationSec: 1 },
        ],
      },
    ],
  },
  // Turrets never cast (no mana); every unit still needs an ability.
  sentry_idle: {
    id: 'sentry_idle',
    name: 'Sentry',
    description: 'Shoots the nearest enemy in range on its own.',
    steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 0 } }] }],
  },
};
