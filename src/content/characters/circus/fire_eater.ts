import { defineCharacter } from '../define';

/** The Carnival's fire eater (spec 0119): breathes a line of fire. */
export default defineCharacter({
  id: 'fire_eater',
  name: 'Fire Eater',
  faction: 'circus',
  class: 'mystic',
  styles: ['dps'],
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
    tone: 0.8,
    gild: false,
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
        head: 0.54,
        legs: 1.9,
        torso: 1.2,
        arms: 1.05,
        bulk: 0.95,
        hips: 0.95,
        hunch: 0.1,
      },
      head: {
        shape: 'long',
        skin: '#c88a5a',
        nose: 'hook',
        eyes: 'dots',
        hair: 'wild',
        hairColor: '#c8302a',
        beard: 'stubble',
      },
      garb: [
        {
          piece: 'sash',
          color: '#e0561b',
        },
        {
          piece: 'vials',
          color: '#e0b050',
        },
      ],
    },
  },
  stats: {
    maxHp: 860,
    armor: 10,
    magicResist: 20,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 52,
    attackSpeed: 0.7,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'fire_breath',
      name: 'Fire Breath',
      description:
        'Breathes fire in a line for [magic:{0.0}] and [burn:{0.1.stacks} burns of {0.1.dps.pct.value}%/s]. When a burning enemy dies, its [burn:burns] pass to enemies next to it.',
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
                  value: 150,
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
  upgrade: ['flamebreather'],
  stars: 1,
  rarity: 'rare',
});
