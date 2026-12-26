import { defineCharacter } from '../define';

/** The Fire Eater, a step up (spec 0119): the breath knocks enemies back. */
export default defineCharacter({
  id: 'flamebreather',
  name: 'Flamebreather',
  faction: 'circus',
  class: 'mystic',
  styles: ['dps'],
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
    tone: 0.72,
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
        head: 0.52,
        legs: 1.95,
        torso: 1.25,
        arms: 1.1,
        bulk: 1.0,
        hips: 0.95,
        hunch: 0.1,
      },
      head: {
        shape: 'gaunt',
        skin: '#b87a4e',
        nose: 'long',
        eyes: 'glow',
        eyeColor: '#ffb04a',
        hair: 'mohawk',
        hairColor: '#e0561b',
        beard: 'goatee',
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
        {
          piece: 'bracers',
          color: '#5a1a10',
        },
      ],
    },
  },
  stats: {
    maxHp: 2126,
    armor: 18,
    magicResist: 26,
    moveSpeed: 2.0,
    turnSpeed: 480,
    attackDamage: 109,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 65,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'fire_breath_flamebreather',
      name: 'Fire Breath',
      description:
        'Breathes fire in a line for [magic:{0.0}], [burn:{0.1.perSec}] for [time:{0.1.durationSec}s] and a [stun:push]. Enemies that die with this burn pass it to those next to them.',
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
                  value: 250,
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
      ],
    },
    passive: {
      id: 'fed_by_fire',
      name: 'Fed by Fire',
      role: 'The more they burn, the sooner he breathes.',
      description:
        'Fire feeds him: each basic attack that hits a [burn:burning] enemy gives him [buff:{0.0.0} mana].',
      triggers: [
        {
          trigger: 'onAttackHit',
          targetHas: 'fire',
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 10 } }] }],
        },
      ],
    },
  },
  upgrade: ['inferno_showman'],
  stars: 2,
  rarity: 'rare',
});
