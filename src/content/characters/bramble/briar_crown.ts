import { defineCharacter } from '../define';

/** The Briar Crown, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'briar_crown',
  name: 'The Briar Crown',
  faction: 'bramble',
  class: 'mystic',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Spellbook', 'Mage_Cape'],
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
    hue: 92,
    accentHue: 45,
    tone: 0.64,
    gild: true,
    color: '#6b5a3a',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 1,
      impact: '#b8a26a',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.62,
        legs: 1.7,
        torso: 1.08,
        arms: 0.95,
        bulk: 0.91,
        hips: 1.09,
        hunch: 0.03,
      },
      head: {
        shape: 'gaunt',
        skin: '#d8b49a',
        nose: 'small',
        brow: 0.45,
        jaw: 'strong',
        eyes: 'hollow',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#3a2a20',
        beard: 'full',
        mask: 'bone',
        headwear: 'circlet',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#4f6b3a',
        },
        {
          piece: 'bracers',
          color: '#8a5a3a',
        },
        {
          piece: 'skirt',
          color: '#4f6b3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 3567,
    armor: 36,
    magicResist: 41,
    moveSpeed: 1.7,
    turnSpeed: 480,
    attackDamage: 243,
    attackSpeed: 0.76,
    range: 3,
    maxMana: 80,
    startingMana: 33,
  },
  abilities: {
    cast: {
      id: 'bramble_thorn_storm_3',
      name: 'Thorn Storm',
      description:
        'A storm follows his target and bursts {0.0} times on it and enemies next to it, each for [magic:{0.0.effects.0}] and [bleed:{0.0.effects.1.perSec}] for [time:{0.0.effects.1.durationSec}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'zone',
              radius: 1,
              pulses: 3,
              everySec: 0.8,
              follows: true,
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 65 } },
                  damageType: 'magic',
                },
                { type: 'ailment', element: 'bleed', dps: { pct: { of: 'selfAttackDamage', value: 8 } } },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'briar_bloom',
      name: 'Briar Bloom',
      role: 'Feeds on the fall of the fallen.',
      description:
        'When an enemy dies within {0.within} cells of him, he [heal:heals {0.0.0}] and it bursts into thorns: enemies next to it take [magic:{0.1.0}].',
      triggers: [
        {
          trigger: 'onEnemyDeath',
          within: 2,
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'heal', amount: { pct: { of: 'selfMaxHp', value: 12 } } }],
            },
            {
              target: { kind: 'area', center: 'eventTarget', radius: 1, team: 'enemies' },
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 80 } },
                  damageType: 'magic',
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
  rarity: 'unique',
});
