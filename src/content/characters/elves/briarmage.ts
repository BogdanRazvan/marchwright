import { defineCharacter } from '../define';

/** Thornweaver at two stars: the roots of the dead reach for the living. */
export default defineCharacter({
  id: 'briarmage',
  name: 'Briarmage',
  faction: 'elves',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    // Wild dark hair in a crown of briars, a bright leaf green robe and a staff.
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_A',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 115,
    accentHue: 95,
    tone: 0.8,
    gild: false,
    color: '#7fbf3f',
    height: 1.06,
    projectile: 'orb',
    feel: { weight: 0.8, impact: '#b8e878', debris: 'nature' },
    figure: {
      build: { head: 0.5, legs: 2.2, torso: 1.3, arms: 1.1, bulk: 0.88, hips: 0.85, hunch: 0.08 },
      head: {
        shape: 'gaunt',
        skin: '#d8b48e',
        nose: 'long',
        jaw: 'pointed',
        eyes: 'glow',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#4a3222',
        headwear: 'laurel',
        headwearColor: '#5e4a36',
      },
      garb: [
        { piece: 'robe', color: '#62a548' },
        { piece: 'vials', color: '#b8e878' },
        { piece: 'mantle', color: '#5e4a36' },
      ],
    },
  },
  stats: {
    maxHp: 986, // health
    armor: 14, // reduces physical damage (basic attacks, bleed)
    magicResist: 26, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 75, // per basic attack: most of his damage is the poison
    attackSpeed: 0.85, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'strangleroot_briar',
      name: 'Strangleroot',
      description:
        '[stun:Entangles his target for {0.0}s]: it cannot move. Adds [poison:{0.2.stacks} poison stacks], each dealing {0.2} damage a second for [time:{0.2.durationSec}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'root', durationSec: 2.5 },
            // The mark the thorns look for, as long as the root.
            { type: 'buff', buff: { id: 'entangled', durationSec: 2.5, stacking: 'refresh' } },
            { type: 'ailment', element: 'poison', dps: { flat: 23 }, stacks: 3 },
          ],
        },
      ],
    },
    passive: {
      id: 'leaping_briars',
      name: 'Leaping Briars',
      role: 'What dies in the roots feeds them.',
      description:
        'Attacks add [poison:{0.0.0.stacks} poison] ({0.0.0} damage/s), {1.0.0.stacks} more if the enemy is entangled. When an entangled enemy dies, its [stun:roots] and [poison:poison] jump to the nearest enemy.',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'ailment', element: 'poison', dps: { flat: 23 }, stacks: 1 }],
            },
          ],
        },
        {
          trigger: 'onAttackHit',
          targetHas: 'entangled',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'ailment', element: 'poison', dps: { flat: 23 }, stacks: 2 }],
            },
          ],
        },
        {
          trigger: 'onEnemyDeath',
          targetHas: 'entangled',
          steps: [
            {
              target: { kind: 'nearestTo', origin: 'eventTarget', team: 'enemies', count: 1 },
              effects: [
                { type: 'root', durationSec: 2.5 },
                { type: 'buff', buff: { id: 'entangled', durationSec: 2.5, stacking: 'refresh' } },
                { type: 'passPile', element: 'poison' },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['thornking'],
  stars: 2,
  rarity: 'rare',
});
