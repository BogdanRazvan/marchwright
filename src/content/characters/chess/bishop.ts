import { defineCharacter } from '../define';

/** The Chess Court's rare mender (spec 0127): he only walks the diagonals, and his light runs along them. */
export default defineCharacter({
  id: 'bishop',
  name: 'Bishop',
  faction: 'chess',
  class: 'herald',
  styles: ['support'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Staff'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    hue: 45,
    accentHue: 30,
    tone: 0.7,
    gild: false,
    color: '#ece4d0',
    height: 0.95,
    projectile: 'orb',
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.75,
        torso: 1.12,
        arms: 0.96,
        bulk: 0.86,
        hips: 1.05,
        hunch: 0.06,
      },
      head: {
        shape: 'long',
        skin: '#e6cdb0',
        nose: 'small',
        brow: 0.3,
        jaw: 'pointed',
        eyes: 'dots',
        hair: 'tonsure',
        hairColor: '#5a4430',
        headwear: 'mitre',
        headwearColor: '#ece4d0',
      },
      garb: [
        {
          piece: 'robe',
          color: '#ece4d0',
        },
        {
          piece: 'sash',
          color: '#7b5432',
        },
      ],
    },
  },
  stats: {
    maxHp: 876,
    armor: 12,
    magicResist: 24,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 56,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'diagonal',
      name: 'Diagonal',
      description:
        'Beams cross on both diagonals through his target. Enemies on them take [magic:{0.0}], and allies on them gain [buff:{1.0.buff.stats.pct.attackDamage}% attack damage] for [time:{1.0.buff.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'diagonals',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 130,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'diagonals',
            team: 'allies',
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'consecrated',
                durationSec: 4,
                stacking: 'refresh',
                stats: { pct: { attackDamage: 20 } },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'benediction',
      name: 'Benediction',
      role: 'He blesses whoever stands nearest the edge.',
      description:
        'Each time he casts, the most hurt ally (himself included) gains a [shield:shield of {0.0.0.amount.pct.value}% of max HP] for [time:{0.0.0.durationSec}s].',
      piece: {
        kind: 'bishop',
      },
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: {
                kind: 'lowest',
                team: 'allies',
                by: 'hpPct',
                includeSelf: true,
              },
              effects: [
                {
                  type: 'shield',
                  amount: {
                    pct: {
                      of: 'targetMaxHp',
                      value: 9,
                    },
                  },
                  durationSec: 4,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['archbishop'],
  stars: 1,
  rarity: 'rare',
});
