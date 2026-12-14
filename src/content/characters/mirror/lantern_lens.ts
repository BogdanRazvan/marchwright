import { defineCharacter } from '../define';

/** The Lens Grinder evolved (spec 0123): a lantern behind the glass, a longer beam. */
export default defineCharacter({
  id: 'lantern_lens',
  name: 'Lantern Lens',
  faction: 'mirror',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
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
    hue: 44,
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
        head: 0.56,
        legs: 1.82,
        torso: 1.08,
        arms: 0.98,
        bulk: 0.94,
        hips: 0.98,
        hunch: 0.28,
      },
      head: {
        shape: 'round',
        skin: '#e0b894',
        nose: 'hook',
        brow: 0.7,
        jaw: 'none',
        eyes: 'lens',
        eyeColor: '#fff0b0',
        hair: 'wild',
        hairColor: '#a89888',
        beard: 'long',
        headwear: 'widebrim',
        headwearColor: '#3a4a58',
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
        {
          piece: 'vials',
          color: '#cfe4f5',
        },
      ],
    },
  },
  stats: {
    maxHp: 1820,
    armor: 18,
    magicResist: 28,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 158,
    attackSpeed: 0.74,
    range: 3,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'focus_beam_lantern_lens',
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
                  value: 165,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'line',
            team: 'enemies',
            beyond: 3,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 165,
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
                    attackDamage: 12,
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
                      value: 25,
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
  upgrade: ['sun_lens'],
  stars: 2,
  rarity: 'rare',
});
