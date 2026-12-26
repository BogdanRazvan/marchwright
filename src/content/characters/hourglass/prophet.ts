import { defineCharacter } from '../define';

/** The Chronicler at 2 stars (spec 0125): he has read tomorrow, and shoots at it. */
export default defineCharacter({
  id: 'prophet',
  name: 'Prophet',
  faction: 'hourglass',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow', 'Rogue_Cape'],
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
    height: 1.02,
    projectile: 'bolt',
    feel: {
      weight: 1.0,
      impact: '#e6d29a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.8,
        torso: 1.06,
        arms: 0.96,
        bulk: 0.92,
        hips: 0.98,
        hunch: 0.1,
      },
      head: {
        shape: 'gaunt',
        skin: '#e8c09c',
        nose: 'hook',
        brow: 0.5,
        jaw: 'pointed',
        eyes: 'slits',
        hair: 'long',
        hairColor: '#cfc6b0',
        beard: 'goatee',
        headwear: 'hood',
        headwearColor: '#7a6630',
      },
      garb: [
        {
          piece: 'robe',
          color: '#b49a52',
        },
        {
          piece: 'mantle',
          color: '#e6d29a',
        },
        {
          piece: 'beads',
          color: '#8a6a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1250,
    armor: 18,
    magicResist: 24,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 114,
    attackSpeed: 0.78,
    range: 3,
    maxMana: 70,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'foretold_prophet',
      name: 'Foretold',
      description: 'Shoots the enemy with the most mana for [dmg:{0.0}], and it loses {0.1.amount} mana.',
      steps: [
        {
          target: { kind: 'mostMana', team: 'enemies' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 215 } },
              damageType: 'physical',
            },
            { type: 'drainMana', amount: 40 },
          ],
        },
      ],
    },
    passive: {
      id: 'foreseen',
      name: 'Foreseen',
      role: 'He shoots where you will be.',
      description:
        "His attacks can't be dodged or blocked. Every {0.everyN}rd hits the same cell again [time:{0.0.0.delaySec}s] later: [dmg:{0.0.0.effects.0}]. An enemy that left is [weak:slowed {-0.0.0.left.0.buff.stats.pct.attackSpeed}%] for [time:{0.0.0.left.0.buff.durationSec}s].",
      sureShot: true,
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'strike',
                  radius: 0,
                  delaySec: 1,
                  effects: [
                    {
                      type: 'damage',
                      amount: { pct: { of: 'selfAttackDamage', value: 70 } },
                      damageType: 'physical',
                    },
                  ],
                  left: [
                    {
                      type: 'buff',
                      buff: {
                        id: 'out_of_step',
                        durationSec: 2,
                        stacking: 'refresh',
                        stats: { pct: { attackSpeed: -30, moveSpeed: -30 } },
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
  upgrade: ['the_foreseer'],
  stars: 2,
  rarity: 'common',
});
