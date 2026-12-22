import { defineCharacter } from '../define';

/** The Centurion, a step up (spec 0116): he cuts as he steps in. */
export default defineCharacter({
  id: 'first_spear',
  name: 'First Spear',
  faction: 'legion',
  class: 'blade',
  styles: ['dps', 'tank', 'support'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Rectangle_Shield', 'Knight_Cape'],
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
    hue: 25,
    accentHue: 45,
    tone: 0.75,
    gild: false,
    color: '#a8323a',
    height: 1.0,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#f2c27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 2.05,
        torso: 1.35,
        arms: 1.2,
        bulk: 1.3,
        hips: 1.1,
        hunch: 0.0,
      },
      head: {
        shape: 'broad',
        skin: '#c8946a',
        nose: 'broad',
        jaw: 'strong',
        brow: 0.6,
        eyes: 'dots',
        hair: 'shaved',
        hairColor: '#1a1410',
        beard: 'stubble',
        scar: true,
        headwear: 'crest',
        headwearColor: '#f2c27a',
      },
      garb: [
        {
          piece: 'tassets',
          color: '#8a6a3a',
        },
        {
          piece: 'shoulderCape',
          color: '#a8323a',
        },
        {
          piece: 'plating',
          color: '#c9a24a',
        },
        {
          piece: 'gorget',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1856,
    armor: 38,
    magicResist: 30,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 126,
    attackSpeed: 0.9,
    range: 1,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'hold_the_line_first_spear',
      name: 'Hold the Line',
      headline: 'Takes his place',
      description:
        'Swaps with the most hurt ally beside him, then blocks the next {1.0} attacks aimed at him. Cuts all foes beside him: [dmg:{2.0}].',
      steps: [
        {
          target: {
            kind: 'lowest',
            team: 'allies',
            by: 'hpPct',
            maxDistance: 1,
            hurtOnly: true,
          },
          effects: [
            {
              type: 'swap',
            },
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'block',
              attacks: 3,
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 120,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'vine_staff',
      name: 'Vine Staff',
      role: 'The men beside him fight harder under his eye.',
      headline: 'Drives them on',
      description: 'Allies next to him deal [buff:{0.0.0.buff.stats.pct.attackDamage}% more] attack damage.',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 0.5,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'allies',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'vine_staff',
                    durationSec: 1,
                    stats: {
                      pct: {
                        attackDamage: 12,
                      },
                    },
                    stacking: 'refresh',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['tribune'],
  stars: 2,
  rarity: 'unique',
});
