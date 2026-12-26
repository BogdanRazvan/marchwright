import { defineCharacter } from '../define';

/** The Chronicler at 3 stars (spec 0125): every arrow lands where the enemy will be. */
export default defineCharacter({
  id: 'the_foreseer',
  name: 'The Foreseer',
  faction: 'hourglass',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 12,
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
    gild: true,
    color: '#9a8444',
    height: 1.06,
    projectile: 'bolt',
    feel: {
      weight: 1.0,
      impact: '#e6d29a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 1.88,
        torso: 1.08,
        arms: 1.0,
        bulk: 0.94,
        hips: 1.0,
        hunch: 0.08,
      },
      head: {
        shape: 'long',
        skin: '#dcb894',
        nose: 'long',
        brow: 0.4,
        jaw: 'none',
        eyes: 'glow',
        eyeColor: '#f0d890',
        hair: 'long',
        hairColor: '#f0ead8',
        beard: 'long',
        mask: 'veil',
        maskColor: '#e6d29a',
        headwear: 'circlet',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'robe',
          color: '#e6d29a',
        },
        {
          piece: 'shoulderCape',
          color: '#b49a52',
        },
        {
          piece: 'sash',
          color: '#8a6a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2650,
    armor: 24,
    magicResist: 30,
    moveSpeed: 1.9,
    turnSpeed: 624,
    attackDamage: 210,
    attackSpeed: 0.8,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'foretold_the_foreseer',
      name: 'Foretold',
      description:
        'Shoots the enemy with the most mana for [dmg:{0.0}]; it loses {0.1.amount} mana. [time:{0.2.delaySec}s] later he hits its cell again for [dmg:{0.2.effects.0.amount.pct.value}%], or [weak:slows it {-0.2.left.0.buff.stats.pct.attackSpeed}%] if it left.',
      steps: [
        {
          target: { kind: 'mostMana', team: 'enemies' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 205 } },
              damageType: 'physical',
            },
            { type: 'drainMana', amount: 45 },
            {
              type: 'strike',
              radius: 0,
              delaySec: 1,
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 75 } },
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
                      amount: { pct: { of: 'selfAttackDamage', value: 75 } },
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
