import { defineCharacter } from '../define';

/** The top of the Juggler line (spec 0119): three bounces, and a stray knife every third throw. */
export default defineCharacter({
  id: 'master_of_blades',
  name: 'Master of Blades',
  faction: 'circus',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife', 'Knife_Offhand', 'Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: '1H_Ranged_Shoot',
      attack3: 'Spellcast_Shoot',
      cast: 'Throw',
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
    hue: 345,
    accentHue: 40,
    tone: 0.7,
    gild: true,
    color: '#d0345a',
    height: 1.0,
    projectile: 'shuriken',
    feel: {
      weight: 0.75,
      impact: '#ffd27a',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 2.0,
        torso: 1.2,
        arms: 1.3,
        bulk: 0.95,
        hips: 0.85,
        hunch: 0.0,
      },
      head: {
        shape: 'gaunt',
        skin: '#d8a47a',
        nose: 'hook',
        eyes: 'slits',
        hair: 'topknot',
        hairColor: '#0e0a08',
        beard: 'goatee',
        headwear: 'circlet',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'bandolier',
          color: '#e0b050',
        },
        {
          piece: 'shoulderCape',
          color: '#d0345a',
        },
        {
          piece: 'bracers',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 2650,
    armor: 28,
    magicResist: 22,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 225,
    attackSpeed: 0.85,
    range: 3,
    maxMana: 70,
    startingMana: 0,
    critChance: 0.25,
  },
  abilities: {
    cast: {
      id: 'knife_cascade_master_of_blades',
      name: 'Knife Cascade',
      headline: 'Bouncing knives',
      description:
        'A knife at his target for [dmg:{0.0}] bounces on to the {1.target.count} nearest enemies for [dmg:{1.0}] each.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 150,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'nearestTo',
            origin: 'currentTarget',
            team: 'enemies',
            count: 3,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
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
      id: 'stray_knife',
      name: 'Stray Knife',
      role: 'A knife for the back row now and then.',
      headline: 'Stray knives',
      description:
        'Every {0.everyN}rd throw, a second knife flies at a random enemy anywhere for [dmg:{0.0.0}].',
      triggers: [
        {
          trigger: 'onAttack',
          everyN: 3,
          steps: [
            {
              target: {
                kind: 'random',
                team: 'enemies',
                count: 1,
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 90,
                    },
                  },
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
