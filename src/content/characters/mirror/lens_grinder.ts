import { defineCharacter } from '../define';

/** The Mirror Order's rare caster (spec 0123): a ground lens that focuses light into a beam. */
export default defineCharacter({
  id: 'lens_grinder',
  name: 'Lens Grinder',
  faction: 'mirror',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff'],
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
    hue: 46,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#7fa3bd',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#fff0b0',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.57,
        legs: 1.8,
        torso: 1.05,
        arms: 0.95,
        bulk: 0.9,
        hips: 0.95,
        hunch: 0.25,
      },
      head: {
        shape: 'round',
        skin: '#e0b894',
        nose: 'hook',
        brow: 0.5,
        jaw: 'none',
        eyes: 'lens',
        eyeColor: '#fff0b0',
        hair: 'wild',
        hairColor: '#8a7a6a',
        beard: 'goatee',
      },
      garb: [
        {
          piece: 'apron',
          color: '#3a4a58',
        },
        {
          piece: 'satchel',
          color: '#7a5a3a',
        },
        {
          piece: 'lantern',
          color: '#fff0b0',
        },
      ],
    },
  },
  stats: {
    maxHp: 760,
    armor: 12,
    magicResist: 22,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 66,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'focus_beam',
      name: 'Focus Beam',
      headline: 'The beam grows',
      description:
        'A beam through his target and {1.target.beyond} cells past: [magic:{0.0}] to each enemy hit. Each beam adds [buff:+{2.0.buff.stats.pct.attackDamage}% attack damage] for the fight, up to {2.0.buff.maxStacks} times.',
      steps: [
        {
          target: {
            kind: 'currentTarget',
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
          ],
        },
        {
          target: {
            kind: 'line',
            team: 'enemies',
            beyond: 2,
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
          ],
        },
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'focus',
                stacking: 'stack',
                maxStacks: 5,
                stats: {
                  pct: {
                    attackDamage: 10,
                  },
                },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'burning_glass',
      name: 'Burning Glass',
      role: 'Light that burns.',
      headline: 'Every third shot burns',
      description: 'Every {0.everyN}rd hit sets the target alight: a [burn:burn] of {0.0.0}/s.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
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
                      value: 20,
                    },
                  },
                  stacks: 1,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['lantern_lens'],
  stars: 1,
  rarity: 'rare',
});
