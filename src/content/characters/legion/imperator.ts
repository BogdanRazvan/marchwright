import { defineCharacter } from '../define';

/** The Legate line at 3 stars (spec 0116): the block shoves the enemy back. */
export default defineCharacter({
  id: 'imperator',
  name: 'Imperator',
  faction: 'legion',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  cost: 20,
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
    tone: 0.8,
    gild: true,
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
        head: 0.48,
        legs: 2.1,
        torso: 1.45,
        arms: 1.25,
        bulk: 1.4,
        hips: 1.15,
        hunch: 0.0,
      },
      head: {
        shape: 'broad',
        skin: '#b88460',
        nose: 'hook',
        jaw: 'strong',
        brow: 0.5,
        eyes: 'glow',
        eyeColor: '#f2c27a',
        hair: 'mane',
        hairColor: '#2e2018',
        beard: 'full',
        headwear: 'crown',
        headwearColor: '#c9a24a',
      },
      garb: [
        {
          piece: 'plating',
          color: '#c9a24a',
        },
        {
          piece: 'shoulderCape',
          color: '#a8323a',
        },
        {
          piece: 'tabard',
          color: '#a8323a',
        },
        {
          piece: 'pauldrons',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 6710,
    armor: 95,
    magicResist: 68,
    moveSpeed: 1.5,
    turnSpeed: 480,
    attackDamage: 288,
    attackSpeed: 0.8,
    range: 1,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'form_testudo_imperator',
      name: 'Form Testudo',
      headline: 'Close up!',
      description:
        'The Legion closes up around him; each gets a [shield:shield of {1.0}] per ally beside it for [time:{1.0.durationSec}s]. Foes within {2.target.radius}: [stun:pushed {2.0} cell].',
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
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 2,
            team: 'enemies',
          },
          effects: [
            {
              type: 'knockback',
              cells: 1,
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
                      value: 5,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});
