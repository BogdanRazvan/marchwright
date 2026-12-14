import { defineCharacter } from '../define';

/** The Juggler, a step up (spec 0119): the knife bounces twice. */
export default defineCharacter({
  id: 'knife_juggler',
  name: 'Knife Juggler',
  faction: 'circus',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 4,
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
    tone: 0.75,
    gild: false,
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
        head: 0.53,
        legs: 1.9,
        torso: 1.15,
        arms: 1.25,
        bulk: 0.9,
        hips: 0.85,
        hunch: 0.0,
      },
      head: {
        shape: 'long',
        skin: '#e0b088',
        nose: 'long',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#1e1612',
        beard: 'mustache',
        headwear: 'bandana',
        headwearColor: '#d0345a',
      },
      garb: [
        {
          piece: 'bandolier',
          color: '#8a5a30',
        },
        {
          piece: 'sash',
          color: '#d0345a',
        },
        {
          piece: 'bracers',
          color: '#f2e6c8',
        },
      ],
    },
  },
  stats: {
    maxHp: 1400,
    armor: 20,
    magicResist: 16,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 118,
    attackSpeed: 0.82,
    range: 3,
    maxMana: 70,
    startingMana: 0,
    critChance: 0.2,
  },
  abilities: {
    cast: {
      id: 'knife_cascade_knife_juggler',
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
            count: 2,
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
        'Every {0.everyN}th throw, a second knife flies at a random enemy anywhere for [dmg:{0.0.0}].',
      triggers: [
        {
          trigger: 'onAttack',
          everyN: 4,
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
  upgrade: ['master_of_blades'],
  stars: 2,
  rarity: 'common',
});
