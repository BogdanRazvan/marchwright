import { defineCharacter } from '../define';

/** The Signifer line's standard (spec 0116). */
export default defineCharacter({
  id: 'aquila_standard',
  name: 'Aquila Standard',
  faction: 'legion',
  styles: ['support'],
  pool: 'summon',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['Spear'],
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
    accentHue: 45,
    tone: 0.7,
    gild: false,
    color: '#a8323a',
    height: 0.8,
    projectile: null,
    feel: {
      weight: 1.1,
      impact: '#f2c27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.45,
        legs: 1.3,
        torso: 1.0,
        arms: 0.85,
        bulk: 0.75,
        hips: 0.75,
        hunch: 0.0,
      },
      head: {
        shape: 'lamp',
        skin: '#c9a24a',
        eyes: 'lens',
        eyeColor: '#f2c27a',
      },
      garb: [
        {
          piece: 'banner',
          color: '#a8323a',
        },
      ],
    },
  },
  stats: {
    maxHp: 900,
    armor: 20,
    magicResist: 20,
    moveSpeed: 0,
    turnSpeed: 480,
    attackDamage: 0,
    attackSpeed: 0.5,
    range: 1,
    maxMana: 0,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'aquila_standard_idle',
      name: 'Standard',
      headline: 'Stands still',
      description: 'Never moves, casts nothing.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'gainMana',
              amount: {
                flat: 0,
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'aquila_standard_aura',
      name: 'Standard',
      role: 'A standard the line forms around.',
      headline: 'Hastens the line',
      description:
        'Never moves or attacks. Every [time:{triggers.0.intervalSec}s], allies within {0.0.target.radius} attack [buff:{0.0.0.buff.stats.pct.attackSpeed}% faster]; it counts as an ally in the shield wall. Every [time:{triggers.1.intervalSec}s] it [heal:heals them {1.0.0}].',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 1,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 2,
                team: 'allies',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'rallied',
                    durationSec: 1.2,
                    stats: {
                      pct: {
                        attackSpeed: 12,
                      },
                    },
                    stacking: 'refresh',
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onInterval',
          intervalSec: 2,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 2,
                team: 'allies',
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    flat: 50,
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
  stars: 1,
  rarity: 'rare',
});
