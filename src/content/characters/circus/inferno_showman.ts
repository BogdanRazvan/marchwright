import { defineCharacter } from '../define';

/** The top of the Fire Eater line (spec 0119): the breath sets everyone around him alight too. */
export default defineCharacter({
  id: 'inferno_showman',
  name: 'Inferno Showman',
  faction: 'circus',
  class: 'mystic',
  styles: ['dps'],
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
      attack3: 'Spellcast_Long',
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
    hue: 15,
    accentHue: 40,
    tone: 0.64,
    gild: true,
    color: '#e0561b',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 0.9,
      impact: '#ffb04a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 2.0,
        torso: 1.3,
        arms: 1.1,
        bulk: 1.05,
        hips: 1.0,
        hunch: 0.05,
      },
      head: {
        shape: 'square',
        skin: '#a86a40',
        nose: 'hook',
        eyes: 'glow',
        eyeColor: '#ffd27a',
        hair: 'mane',
        hairColor: '#ff7a2a',
        beard: 'forked',
        headwear: 'crown',
        headwearColor: '#e0b050',
      },
      garb: [
        {
          piece: 'mantle',
          color: '#e0561b',
        },
        {
          piece: 'sash',
          color: '#e0b050',
        },
        {
          piece: 'vials',
          color: '#ffb04a',
        },
      ],
    },
  },
  stats: {
    maxHp: 3800,
    armor: 18,
    magicResist: 34,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 205,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 65,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'fire_breath_inferno_showman',
      name: 'Fire Breath',
      description:
        'Breathes fire in a line for [magic:{0.0}], [burn:{0.1.stacks} burns of {0.1.dps.pct.value}%/s] and a [stun:push]. Enemies next to him burn too. At death, [burn:burns] pass to nearby enemies.',
      steps: [
        {
          target: {
            kind: 'line',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 200,
                },
              },
            },
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 22,
                },
              },
              stacks: 2,
              burst: 1,
            },
            {
              type: 'knockback',
              cells: 1,
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'self',
            radius: 1,
            team: 'enemies',
          },
          effects: [
            {
              type: 'ailment',
              element: 'fire',
              dps: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 22,
                },
              },
              stacks: 2,
              burst: 1,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'hot_coals',
      name: 'Hot Coals',
      role: 'Everything he touches burns.',
      description:
        'Each basic attack adds a [burn:burn stack] that deals [burn:{0.0.0} a second] for [time:{0.0.0.durationSec}s].',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'ailment',
                  element: 'fire',
                  dps: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 15,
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
  rarity: 'rare',
});
