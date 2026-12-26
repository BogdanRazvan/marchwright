import { defineCharacter } from '../define';

/** Vespera, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'vespera',
  name: 'Vespera',
  faction: 'unlit',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Staff', 'Mage_Cape'],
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
    hue: 235,
    accentHue: 40,
    tone: 0.6,
    gild: false,
    color: '#5a504a',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 0.95,
      impact: '#d8ccb0',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.62,
        legs: 1.61,
        torso: 1.01,
        arms: 0.9,
        bulk: 0.86,
        hips: 1.05,
        hunch: 0.07,
      },
      head: {
        shape: 'round',
        skin: '#f0d6c4',
        nose: 'broad',
        brow: 0.65,
        jaw: 'strong',
        eyes: 'dots',
        ears: 'none',
        hair: 'short',
        hairColor: '#8a8078',
        beard: 'stubble',
        mask: 'cloth',
        headwear: 'laurel',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#4a505e',
        },
        {
          piece: 'belt',
          color: '#cdbb88',
        },
        {
          piece: 'pauldrons',
          color: '#4a505e',
        },
      ],
    },
  },
  stats: {
    maxHp: 1843,
    armor: 26,
    magicResist: 34,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 133,
    attackSpeed: 0.74,
    range: 3,
    maxMana: 80,
    startingMana: 29,
  },
  abilities: {
    cast: {
      id: 'unlit_blackout_2',
      name: 'Blackout',
      description:
        "Darkness hits her target and enemies next to it for [magic:{0.0}] and silences them for [time:{0.1.durationSec}s]: they can't cast skills.",
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies', includeCenter: true },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 98 } }, damageType: 'magic' },
            {
              type: 'silence',
              durationSec: 1.9,
              onFull: [
                {
                  target: { kind: 'eventTarget' },
                  effects: [
                    {
                      type: 'damage',
                      amount: { pct: { of: 'selfAttackDamage', value: 45 } },
                      damageType: 'magic',
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'choked_flame',
      name: 'Choked Flame',
      role: 'A skill held in too long burns.',
      description:
        "Every {0.everyN}rd hit silences her target for [time:{0.0.0.durationSec}s]. If an enemy's mana fills while she has it silenced, it loses all of it and takes [magic:{0.0.0.onFull.0.effects.0}].",
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'silence',
                  durationSec: 1,
                  onFull: [
                    {
                      target: { kind: 'eventTarget' },
                      effects: [
                        {
                          type: 'damage',
                          amount: { pct: { of: 'selfAttackDamage', value: 45 } },
                          damageType: 'magic',
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['mother_of_embers'],
  stars: 2,
  rarity: 'unique',
});
