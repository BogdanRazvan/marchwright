import { defineCharacter } from '../define';

/** The top of the Silvered Sister line (spec 0123): her twin light silvers whoever it touches. */
export default defineCharacter({
  id: 'looking_glass_abbess',
  name: 'Looking-Glass Abbess',
  faction: 'mirror',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 16,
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
    hue: 214,
    accentHue: 40,
    tone: 0.72,
    gild: true,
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
        head: 0.54,
        legs: 1.95,
        torso: 1.05,
        arms: 0.96,
        bulk: 0.84,
        hips: 0.98,
        hunch: 0.08,
      },
      head: {
        shape: 'gaunt',
        skin: '#ecd0b4',
        nose: 'small',
        brow: 0.5,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#ffffff',
        hair: 'long',
        hairColor: '#e8eef2',
        headwear: 'mitre',
        headwearColor: '#cfe4f5',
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
          piece: 'mantle',
          color: '#7fa3bd',
        },
        {
          piece: 'tome',
          color: '#cfe4f5',
        },
      ],
    },
  },
  stats: {
    maxHp: 3800,
    armor: 18,
    magicResist: 34,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 212,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'twin_light_looking_glass_abbess',
      name: 'Twin Light',
      headline: 'Heals twice',
      description:
        'Light on the most hurt ally, [heal:heals {0.0}], and its reflection on a random ally, [heal:heals {1.0}]. Both get [buff:{0.1.charges} mirror].',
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
                  value: 260,
                },
              },
            },
            {
              type: 'mirror',
              charges: 1,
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
                  value: 150,
                },
              },
            },
            {
              type: 'mirror',
              charges: 1,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
