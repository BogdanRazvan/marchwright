import { defineCharacter } from '../define';

/** The Bishop at three stars (spec 0127): every square he has blessed still glows. */
export default defineCharacter({
  id: 'cardinal_of_squares',
  name: 'Cardinal of Squares',
  faction: 'chess',
  class: 'herald',
  styles: ['support'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['Staff', 'Mage_Cape'],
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
    gild: true,
    color: '#ece4d0',
    height: 1.01,
    projectile: 'orb',
    feel: {
      weight: 0.95,
      impact: '#ece4d0',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.76,
        torso: 1.16,
        arms: 0.98,
        bulk: 0.92,
        hips: 1.1,
        hunch: 0.16,
      },
      head: {
        shape: 'gaunt',
        skin: '#d4b898',
        nose: 'long',
        brow: 0.5,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#f0e6c8',
        hair: 'tonsure',
        hairColor: '#e8e4dc',
        beard: 'forked',
        headwear: 'mitre',
        headwearColor: '#26211c',
      },
      garb: [
        {
          piece: 'robe',
          color: '#26211c',
        },
        {
          piece: 'sash',
          color: '#ece4d0',
        },
        {
          piece: 'mantle',
          color: '#ece4d0',
        },
        {
          piece: 'beads',
          color: '#c9a24a',
        },
      ],
    },
  },
  stats: {
    maxHp: 4090,
    armor: 24,
    magicResist: 38,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 247,
    attackSpeed: 0.74,
    range: 3,
    maxMana: 80,
    startingMana: 35,
  },
  abilities: {
    cast: {
      id: 'diagonal_cardinal_of_squares',
      name: 'Diagonal',
      description:
        "Beams cross on his target's diagonals and pulse {0.0.pulses} times: [magic:{0.0.effects.0}] to enemies. Allies lose ailments and gain [buff:{0.0.allies.0.buff.stats.pct.attackDamage}% attack damage] for [time:{0.0.allies.0.buff.durationSec}s].",
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'zone',
              shape: 'diagonals',
              radius: 8,
              pulses: 3,
              everySec: 1,
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 80 } },
                  damageType: 'magic',
                },
              ],
              allies: [
                {
                  type: 'buff',
                  buff: {
                    id: 'consecrated',
                    durationSec: 3,
                    stacking: 'refresh',
                    stats: { pct: { attackDamage: 35 } },
                  },
                },
                { type: 'cleanse' },
              ],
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
      piece: { kind: 'bishop' },
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'lowest', team: 'allies', by: 'hpPct', includeSelf: true },
              effects: [
                { type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 10 } }, durationSec: 4 },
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
  rarity: 'rare',
});
