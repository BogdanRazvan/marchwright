import { defineCharacter } from '../define';

/** The top of the Wyvern Rider line (spec 0122): what he tears out feeds the dragon. */
export default defineCharacter({
  id: 'wyrm_lord',
  name: 'Wyrm Lord',
  faction: 'cult',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 20,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Spear', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    hue: 10,
    accentHue: 40,
    tone: 0.72,
    gild: true,
    color: '#a8321f',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#ffb060',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 2.1,
        torso: 1.4,
        arms: 1.25,
        bulk: 1.15,
        hips: 1.0,
        hunch: 0.1,
      },
      head: {
        shape: 'square',
        skin: '#c89670',
        nose: 'hook',
        brow: 1.0,
        jaw: 'strong',
        eyes: 'glow',
        eyeColor: '#ffb040',
        hair: 'wild',
        hairColor: '#c8302a',
        beard: 'full',
        headwear: 'horns',
        headwearColor: '#4a4542',
      },
      garb: [
        {
          piece: 'shoulderCape',
          color: '#a8321f',
        },
        {
          piece: 'bracers',
          color: '#d2a43a',
        },
        {
          piece: 'gorget',
          color: '#d2a43a',
        },
        {
          piece: 'belt',
          color: '#4a2e1e',
        },
      ],
    },
  },
  stats: {
    maxHp: 5600,
    armor: 46,
    magicResist: 40,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 310,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'sky_dive_wyrm_lord',
      name: 'Sky Dive',
      headline: 'Dives on casters',
      description:
        'Dives on the enemy with the most mana: [dmg:{0.1}], and it loses all its mana, fed to the egg or dragon, [stun:stunned] [time:{0.3}s].',
      steps: [
        {
          target: {
            kind: 'mostMana',
            team: 'enemies',
          },
          effects: [
            {
              type: 'leap',
            },
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 260,
                },
              },
            },
            {
              type: 'drainMana',
              amount: 100,
              feed: true,
            },
            {
              type: 'stun',
              durationSec: 0.75,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'wyrm_bond',
      name: 'Wyrm Bond',
      role: 'Flies with the dragon.',
      headline: 'Wakes with the dragon',
      description:
        'When the egg hatches his mana fills, and for the rest of the fight he attacks [buff:{0.0.1.buff.stats.pct.attackSpeed}% faster].',
      triggers: [
        {
          trigger: 'onEggHatch',
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'gainMana',
                  amount: {
                    flat: 100,
                  },
                },
                {
                  type: 'buff',
                  buff: {
                    id: 'wyrm_bond',
                    stacking: 'ignore',
                    stats: {
                      pct: {
                        attackSpeed: 40,
                      },
                    },
                  },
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
  rarity: 'legendary',
});
