import { defineCharacter } from '../define';

/** The Hourglass Monks' common archer (spec 0125): he writes down what happens before it does. */
export default defineCharacter({
  id: 'chronicler',
  name: 'Chronicler',
  faction: 'hourglass',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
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
    hue: 44,
    accentHue: 200,
    tone: 0.72,
    gild: false,
    color: '#9a8444',
    height: 0.98,
    projectile: 'bolt',
    feel: {
      weight: 1.0,
      impact: '#e6d29a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.72,
        torso: 1.02,
        arms: 0.94,
        bulk: 0.9,
        hips: 0.96,
        hunch: 0.12,
      },
      head: {
        shape: 'long',
        skin: '#f0cca8',
        nose: 'small',
        brow: 0.3,
        jaw: 'none',
        eyes: 'dots',
        hair: 'tonsure',
        hairColor: '#6a4a2a',
      },
      garb: [
        {
          piece: 'robe',
          color: '#b49a52',
        },
        {
          piece: 'satchel',
          color: '#8a6a3a',
        },
        {
          piece: 'scarf',
          color: '#d8c08a',
        },
      ],
    },
  },
  stats: {
    maxHp: 645,
    armor: 12,
    magicResist: 16,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 59,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'foretold',
      name: 'Foretold',
      description: 'Shoots the enemy with the most mana for [dmg:{0.0}], and it loses {0.1.amount} mana.',
      steps: [
        {
          target: {
            kind: 'mostMana',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 170,
                },
              },
            },
            {
              type: 'drainMana',
              amount: 30,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'foreseen',
      name: 'Foreseen',
      role: 'He shoots where you will be.',
      sureShot: true,
      description:
        "His basic attacks can't be dodged or blocked. Every {0.everyN}rd hits the same cell again [time:{0.0.0.delaySec}s] later: [dmg:{0.0.0.effects.0}] to an enemy still on it.",
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'strike',
                  radius: 0,
                  delaySec: 1,
                  effects: [
                    {
                      type: 'damage',
                      damageType: 'physical',
                      amount: {
                        pct: {
                          of: 'selfAttackDamage',
                          value: 60,
                        },
                      },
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
  upgrade: ['prophet'],
  stars: 1,
  rarity: 'common',
});
