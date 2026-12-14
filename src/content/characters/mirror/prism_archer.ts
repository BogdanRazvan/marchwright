import { defineCharacter } from '../define';

/** The top of the Shard Thrower line (spec 0123): light breaks into colours where her arrows land. */
export default defineCharacter({
  id: 'prism_archer',
  name: 'Prism Archer',
  faction: 'mirror',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow', 'Rogue_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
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
    hue: 192,
    accentHue: 40,
    tone: 0.72,
    gild: true,
    color: '#7fa3bd',
    height: 1.0,
    projectile: 'bolt',
    feel: {
      weight: 1.0,
      impact: '#cfe4f5',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.53,
        legs: 2.05,
        torso: 1.08,
        arms: 1.02,
        bulk: 0.86,
        hips: 0.88,
        hunch: 0.16,
      },
      head: {
        shape: 'gaunt',
        skin: '#dcbc9c',
        nose: 'small',
        brow: 0.7,
        jaw: 'pointed',
        eyes: 'glow',
        eyeColor: '#e0c8ff',
        hair: 'long',
        hairColor: '#e8eef2',
        headwear: 'circlet',
        headwearColor: '#cfe4f5',
      },
      garb: [
        {
          piece: 'quiver',
          color: '#cfe4f5',
        },
        {
          piece: 'bracers',
          color: '#a8b4bc',
        },
        {
          piece: 'scarf',
          color: '#e0c8ff',
        },
        {
          piece: 'shoulderCape',
          color: '#7fa3bd',
        },
      ],
    },
  },
  stats: {
    maxHp: 2950,
    armor: 28,
    magicResist: 24,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 245,
    attackSpeed: 0.85,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'shatter_prism_archer',
      name: 'Shatter',
      headline: 'Glass bursts',
      description:
        'A glass bolt bursts on his target: [dmg:{0.0}], and [dmg:{1.0}] to each enemy next to it.',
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
                  value: 240,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'currentTarget',
            radius: 1,
            team: 'enemies',
            includeCenter: false,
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
      id: 'splinters',
      name: 'Splinters',
      role: 'Every shot shatters.',
      headline: 'Shots split',
      description: 'Each hit splinters: [dmg:{0.0.0}] to one more enemy next to the target.',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'area',
                center: 'eventTarget',
                radius: 1,
                team: 'enemies',
                includeCenter: false,
                max: 1,
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 55,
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
