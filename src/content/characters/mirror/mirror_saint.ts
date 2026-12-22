import { defineCharacter } from '../define';

/** The Silvered Sister evolved (spec 0123): brighter light. */
export default defineCharacter({
  id: 'mirror_saint',
  name: 'Mirror Saint',
  faction: 'mirror',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Mage_Cape'],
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
    hue: 212,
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
        head: 0.55,
        legs: 1.92,
        torso: 1.02,
        arms: 0.94,
        bulk: 0.8,
        hips: 0.96,
        hunch: 0.06,
      },
      head: {
        shape: 'long',
        skin: '#f0d4b8',
        nose: 'small',
        brow: 0.3,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#cfe4f5',
        hair: 'long',
        hairColor: '#e0d8d0',
        headwear: 'circlet',
        headwearColor: '#a8b4bc',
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
        {
          piece: 'sash',
          color: '#7fa3bd',
        },
      ],
    },
  },
  stats: {
    maxHp: 1748,
    armor: 16,
    magicResist: 28,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 104,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'twin_light_mirror_saint',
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
                  value: 220,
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
                  value: 120,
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
  upgrade: ['looking_glass_abbess'],
  stars: 2,
  rarity: 'rare',
});
