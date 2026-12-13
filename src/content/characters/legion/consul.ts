import { defineCharacter } from '../define';

/** The Legate, a step up (spec 0116): stronger, longer shields. */
export default defineCharacter({
  id: 'consul',
  name: 'Consul',
  faction: 'legion',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  cost: 8,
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
        torso: 1.4,
        arms: 1.2,
        bulk: 1.35,
        hips: 1.15,
        hunch: 0.0,
      },
      head: {
        shape: 'square',
        skin: '#d9a77e',
        nose: 'long',
        jaw: 'heavy',
        eyes: 'dots',
        hair: 'bald',
        beard: 'none',
        headwear: 'laurel',
        headwearColor: '#c9a24a',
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
          piece: 'tabard',
          color: '#f2ead6',
        },
        {
          piece: 'gorget',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2910,
    armor: 70,
    magicResist: 48,
    moveSpeed: 1.5,
    turnSpeed: 480,
    attackDamage: 165,
    attackSpeed: 0.8,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'form_testudo_consul',
      name: 'Form Testudo',
      headline: 'Close up!',
      description:
        'The Legion closes up around him; each gets a [shield:shield of {1.0}] per ally beside it for [time:{1.0.durationSec}s].',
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
                  value: 9,
                },
              },
              durationSec: 6,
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
      headline: 'Shields for every kill',
      description:
        'An enemy dies: every ally gets a [shield:shield of {0.0.0}] for [time:{0.0.0.durationSec}s] (every {triggers.0.cooldownSec}s at most).',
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
                      value: 4,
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
  upgrade: ['imperator'],
  stars: 2,
  rarity: 'legendary',
});
