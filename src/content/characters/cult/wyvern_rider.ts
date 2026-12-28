import { defineCharacter } from '../define';

/** The Dragon Cult's legendary (spec 0122): dives from the sky onto the casters. */
export default defineCharacter({
  id: 'wyvern_rider',
  name: 'Wyvern Rider',
  faction: 'cult',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 4,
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
    hue: 14,
    accentHue: 40,
    tone: 0.72,
    gild: false,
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
        head: 0.52,
        legs: 2.0,
        torso: 1.3,
        arms: 1.15,
        bulk: 1.05,
        hips: 0.95,
        hunch: 0.05,
      },
      head: {
        shape: 'long',
        skin: '#d8ac88',
        nose: 'long',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'braid',
        hairColor: '#c8302a',
        headwear: 'none',
      },
      garb: [
        {
          piece: 'scarf',
          color: '#a8321f',
        },
        {
          piece: 'bracers',
          color: '#4a4542',
        },
        {
          piece: 'belt',
          color: '#4a2e1e',
        },
      ],
    },
  },
  stats: {
    maxHp: 1180,
    armor: 26,
    magicResist: 24,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 78,
    attackSpeed: 0.85,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'sky_dive',
      name: 'Sky Dive',
      description:
        'Dives on the enemy with the most mana for [dmg:{0.1}] and drains up to {0.2.amount} of its mana.',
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
                  value: 180,
                },
              },
            },
            {
              type: 'drainMana',
              amount: 100,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'wyrm_bond',
      name: 'Wyrm Bond',
      role: 'Flies with the dragon.',
      description:
        'Attacks [buff:{stats.pct.attackSpeed}% faster]. When the egg hatches, his mana fills and he attacks [buff:{0.0.1.buff.stats.pct.attackSpeed}% faster still] for the rest of the fight.',
      stats: { pct: { attackSpeed: 10 } },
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
                        attackSpeed: 20,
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
  upgrade: ['sky_lancer'],
  stars: 1,
  rarity: 'legendary',
});
