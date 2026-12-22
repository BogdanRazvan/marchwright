import { defineCharacter } from '../define';

/** The Mirror Order's rare healer (spec 0123): her light heals twice. */
export default defineCharacter({
  id: 'silvered_sister',
  name: 'Silvered Sister',
  faction: 'mirror',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand'],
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
    hue: 210,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#7fa3bd',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#e8eef2',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.56,
        legs: 1.9,
        torso: 1.0,
        arms: 0.92,
        bulk: 0.78,
        hips: 0.95,
        hunch: 0.05,
      },
      head: {
        shape: 'long',
        skin: '#f0d4b8',
        nose: 'small',
        brow: 0.2,
        jaw: 'pointed',
        eyes: 'dots',
        hair: 'bun',
        hairColor: '#d0c8c0',
        mask: 'veil',
        maskColor: '#cfe4f5',
      },
      garb: [
        {
          piece: 'robe',
          color: '#e8eef2',
        },
        {
          piece: 'beads',
          color: '#a8b4bc',
        },
      ],
    },
  },
  stats: {
    maxHp: 880,
    armor: 10,
    magicResist: 22,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 52,
    attackSpeed: 0.7,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'twin_light',
      name: 'Twin Light',
      headline: 'Heals twice',
      description:
        'Light on the most hurt ally, [heal:heals {0.0}], and the same light on a random ally, [heal:heals {1.0}].',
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
                  value: 200,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'random',
            team: 'allies',
            count: 1,
          },
          effects: [
            {
              type: 'heal',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 100,
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'silvering',
      name: 'Silvering',
      role: 'Silvers the hurt.',
      headline: 'Every other cast mirrors',
      description: 'Every {0.everyN}nd cast, the most hurt ally gets [buff:{0.0.0.charges} mirror].',
      triggers: [
        {
          trigger: 'onCast',
          everyN: 2,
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
                  type: 'mirror',
                  charges: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['mirror_saint'],
  stars: 1,
  rarity: 'rare',
});
