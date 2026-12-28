import { defineCharacter } from '../define';

/** The Dragon Cult's common healer (spec 0122): a prayer, and an offering to the egg. */
export default defineCharacter({
  id: 'acolyte',
  name: 'Acolyte',
  faction: 'cult',
  class: 'herald',
  styles: ['support'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff'],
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
    hue: 8,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#a8321f',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#ffb060',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.85,
        torso: 1.08,
        arms: 0.98,
        bulk: 0.8,
        hips: 0.9,
        hunch: 0.18,
      },
      head: {
        shape: 'round',
        skin: '#e0b894',
        nose: 'small',
        brow: 0.3,
        eyes: 'dots',
        hair: 'tonsure',
        hairColor: '#5a3a26',
      },
      garb: [
        {
          piece: 'robe',
          color: '#a8321f',
        },
        {
          piece: 'beads',
          color: '#d2a43a',
        },
      ],
    },
  },
  stats: {
    maxHp: 749,
    armor: 10,
    magicResist: 18,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 58,
    attackSpeed: 0.7,
    range: 3,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'offering',
      name: 'Tithe',
      description: 'Heals the most hurt ally for [heal:{0.0}] and gives the egg or dragon {1.0.amount} mana.',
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
              type: 'heal',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 220,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'egg',
          },
          effects: [
            {
              type: 'feedEgg',
              amount: 15,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'devotion',
      name: 'Devotion',
      role: 'Mends the faithful and feeds the egg.',
      description:
        'When an ally (or summon) dies within {0.within} cells, the most hurt ally [heal:heals {0.1.0}] and the egg or dragon gains {0.0.0.amount} mana.',
      triggers: [
        {
          trigger: 'onAllyDeath',
          within: 2,
          steps: [
            {
              target: {
                kind: 'egg',
              },
              effects: [
                {
                  type: 'feedEgg',
                  amount: 20,
                },
              ],
            },
            {
              target: { kind: 'lowest', team: 'allies', by: 'hpPct', includeSelf: true },
              effects: [{ type: 'heal', amount: { pct: { of: 'selfAttackDamage', value: 100 } } }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['zealot'],
  stars: 1,
  rarity: 'common',
});
