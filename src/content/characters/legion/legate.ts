import { defineCharacter } from '../define';

/** The Legion's general (spec 0116): pulls the cohort into a shield block. */
export default defineCharacter({
  id: 'legate',
  name: 'Legate',
  faction: 'legion',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Round_Shield', 'Knight_Cape'],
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
    hue: 335,
    accentHue: 45,
    tone: 0.7,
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
        legs: 2.0,
        torso: 1.35,
        arms: 1.15,
        bulk: 1.3,
        hips: 1.1,
        hunch: 0.0,
      },
      head: {
        shape: 'round',
        skin: '#e8c4a0',
        nose: 'hook',
        jaw: 'strong',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#8a8a8a',
        headwear: 'crest',
        headwearColor: '#a8323a',
      },
      garb: [
        {
          piece: 'plating',
          color: '#c9a24a',
        },
        {
          piece: 'mantle',
          color: '#a8323a',
        },
        {
          piece: 'sash',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1479,
    armor: 40,
    magicResist: 30,
    moveSpeed: 1.5,
    turnSpeed: 480,
    attackDamage: 82,
    attackSpeed: 0.75,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'form_testudo',
      name: 'Form Testudo',
      description:
        'Legion allies jump to free cells around him. Each Legion unit gets a [shield:shield of {1.0.amount.pct.value}% of his max health] per ally next to it (at least one) for [time:{1.0.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'formUp',
            },
          ],
        },
        {
          target: {
            kind: 'all',
            team: 'allies',
            faction: 'legion',
          },
          effects: [
            {
              type: 'shield',
              amount: {
                pct: {
                  of: 'selfMaxHp',
                  value: 6,
                },
              },
              durationSec: 4,
              perAdjacentAlly: true,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'triumph',
      name: 'Triumph',
      role: 'Every fallen enemy is a victory the whole army feels.',
      description:
        'When an enemy dies, he and every ally get a [shield:shield of {0.0.0.amount.pct.value}% of his max health] for [time:{0.0.0.durationSec}s], at most once every [time:{triggers.0.cooldownSec}s].',
      triggers: [
        {
          trigger: 'onEnemyDeath',
          cooldownSec: 2,
          steps: [
            {
              target: {
                kind: 'all',
                team: 'allies',
              },
              effects: [
                {
                  type: 'shield',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 3,
                    },
                  },
                  durationSec: 3,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['consul'],
  stars: 1,
  rarity: 'legendary',
});
