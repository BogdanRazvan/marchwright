import { defineCharacter } from '../define';

/** The Wyvern Rider evolved (spec 0122): his dive stuns. */
export default defineCharacter({
  id: 'sky_lancer',
  name: 'Sky Lancer',
  faction: 'cult',
  class: 'blade',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 8,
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
    hue: 12,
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
        head: 0.51,
        legs: 2.05,
        torso: 1.35,
        arms: 1.2,
        bulk: 1.1,
        hips: 0.97,
        hunch: 0.08,
      },
      head: {
        shape: 'long',
        skin: '#d8ac88',
        nose: 'hook',
        brow: 0.8,
        jaw: 'strong',
        eyes: 'slits',
        hair: 'braid',
        hairColor: '#c8302a',
        beard: 'stubble',
        headwear: 'feather',
        headwearColor: '#d2a43a',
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
        {
          piece: 'gorget',
          color: '#4a4542',
        },
      ],
    },
  },
  stats: {
    maxHp: 2710,
    armor: 38,
    magicResist: 34,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 159,
    attackSpeed: 0.88,
    range: 1,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'sky_dive_sky_lancer',
      name: 'Sky Dive',
      description:
        'Dives on the enemy with the most mana for [dmg:{0.1}] and drains up to {0.2.amount}. Each mana drained deals [magic:{0.2.burstEach} magic damage] to enemies next to it.',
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
                  value: 240,
                },
              },
            },
            {
              type: 'drainMana',
              amount: 100,
              burstEach: 3,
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
      stats: { pct: { attackSpeed: 12 } },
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
                        attackSpeed: 25,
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
  upgrade: ['wyrm_lord'],
  stars: 2,
  rarity: 'legendary',
});
