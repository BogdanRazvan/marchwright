import { defineCharacter } from '../define';

/** The Carnival's common thrower (spec 0119): his knives never stop at one. */
export default defineCharacter({
  id: 'juggler',
  name: 'Juggler',
  faction: 'circus',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Rogue',
    props: ['Knife', 'Knife_Offhand'],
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
    tone: 0.8,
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
        head: 0.55,
        legs: 1.85,
        torso: 1.1,
        arms: 1.2,
        bulk: 0.85,
        hips: 0.85,
        hunch: 0.05,
      },
      head: {
        shape: 'round',
        skin: '#f0c8a0',
        nose: 'small',
        eyes: 'dots',
        hair: 'short',
        hairColor: '#3a2618',
        beard: 'none',
        mask: 'none',
        headwear: 'pointed',
        headwearColor: '#d0345a',
      },
      garb: [
        {
          piece: 'scarf',
          color: '#f2e6c8',
        },
        {
          piece: 'sash',
          color: '#d0345a',
        },
        {
          piece: 'belt',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 640,
    armor: 12,
    magicResist: 10,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 60,
    attackSpeed: 0.8,
    range: 3,
    maxMana: 70,
    startingMana: 0,
    critChance: 0.2,
  },
  abilities: {
    cast: {
      id: 'knife_cascade',
      name: 'Knife Cascade',
      headline: 'Bouncing knives',
      description: 'A knife at his target for [dmg:{0.0}] bounces on to the nearest enemy for [dmg:{1.0}].',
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
            count: 1,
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
  upgrade: ['knife_juggler'],
  stars: 1,
  rarity: 'common',
});
