import { defineCharacter } from '../define';

/** Mother of Embers, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'mother_of_embers',
  name: 'Mother of Embers',
  faction: 'unlit',
  class: 'mystic',
  styles: ['disabler'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Spellbook', 'Mage_Cape'],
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
    hue: 220,
    accentHue: 40,
    tone: 0.6,
    gild: true,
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
        head: 0.64,
        legs: 1.68,
        torso: 1.06,
        arms: 0.93,
        bulk: 0.89,
        hips: 1.08,
        hunch: 0.1,
      },
      head: {
        shape: 'gaunt',
        skin: '#d8b49a',
        nose: 'small',
        brow: 0.45,
        jaw: 'strong',
        eyes: 'hollow',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#3a2a20',
        mask: 'grille',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#555a68',
        },
        {
          piece: 'bracers',
          color: '#b8a678',
        },
        {
          piece: 'skirt',
          color: '#555a68',
        },
      ],
    },
  },
  stats: {
    maxHp: 3813,
    armor: 36,
    magicResist: 41,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 259,
    attackSpeed: 0.76,
    range: 3,
    maxMana: 80,
    startingMana: 33,
  },
  abilities: {
    cast: {
      id: 'unlit_blackout_3',
      name: 'Blackout',
      description:
        "Darkness hits her target and enemies next to it for [magic:{0.0}] and silences them for [time:{0.1.durationSec}s]: they can't cast skills.",
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies', includeCenter: true },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 122 } }, damageType: 'magic' },
            {
              type: 'silence',
              durationSec: 2.2,
              onFull: [
                {
                  target: { kind: 'eventTarget' },
                  effects: [
                    {
                      type: 'damage',
                      amount: { pct: { of: 'selfAttackDamage', value: 60 } },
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
      id: 'longest_night',
      name: 'Longest Night',
      role: 'The third dark falls on everyone.',
      description:
        'Every {0.everyN}rd hit silences for [time:{0.0.0.durationSec}s], every {1.everyN}rd Blackout all enemies for [time:{1.0.0.durationSec}s]. An enemy whose mana fills then loses it and takes [magic:{0.0.0.onFull.0.effects.0}].',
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
                  durationSec: 1.1,
                  onFull: [
                    {
                      target: { kind: 'eventTarget' },
                      effects: [
                        {
                          type: 'damage',
                          amount: { pct: { of: 'selfAttackDamage', value: 60 } },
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
        {
          trigger: 'onCast',
          everyN: 3,
          steps: [
            {
              target: { kind: 'all', team: 'enemies' },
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
                          amount: { pct: { of: 'selfAttackDamage', value: 60 } },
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'unique',
});
