/**
 * What the Deepforge Dwarves build (specs 0112 and 0146): the Steam Knight's line with its driver up in the hatch,
 * the Tinkerer's turrets, and the faction's great cannon.
 */
import { greatCannon, turret, walker } from '../kit/dwarfWorks';

/** Each driver is the pilot who climbs out of the wreck (`steam_pilot*` in `dwarves.ts`). */
export const steamKnight = walker({
  unit: 'steam_knight',
  star: 1,
  driver: { face: 'plain', gear: 'pilotcap', beard: { cut: 'whiskers', long: 6, wide: 7 } },
  colours: { garb: 'cloth', hair: 'hairBrown', headwear: 'leather' },
});
export const steamLord = walker({
  unit: 'steam_lord',
  star: 2,
  driver: { face: 'plain', gear: 'steelcap', beard: { cut: 'square', long: 12, wide: 8 } },
  colours: { garb: 'leather', hair: 'rust', skin: 'skinTan', headwear: 'steel' },
});
export const ironJuggernaut = walker({
  unit: 'iron_juggernaut',
  star: 3,
  driver: { face: 'goggles', gear: 'coronet', mane: true, beard: { cut: 'point', long: 18, wide: 8.5 } },
  colours: { garb: 'umber', hair: 'hairGrey', skin: 'skinTan' },
});

export const clockworkTurret = turret('clockwork_turret', 1);
export const repeaterTurret = turret('repeater_turret', 2);
export const grandTurret = turret('grand_turret', 3);

export const dwarfCannon = greatCannon('dwarf_cannon');
