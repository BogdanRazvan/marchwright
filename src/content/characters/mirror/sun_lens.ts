import { defineCharacter } from '../define';

/** The top of the Lens Grinder line (spec 0123): he catches the sun itself. */
export default defineCharacter({
  id: 'sun_lens',
  name: 'Sun Lens',
  faction: 'mirror',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 16,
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
    hue: 42,
    accentHue: 40,
    tone: 0.72,
    gild: true,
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
        head: 0.55,
        legs: 1.85,
        torso: 1.12,
        arms: 1.0,
        bulk: 0.98,
        hips: 1.0,
        hunch: 0.3,
      },
      head: {
        shape: 'lamp',
        skin: '#d8b08c',
        nose: 'hook',
        brow: 0.9,
        jaw: 'none',
        eyes: 'glow',
        eyeColor: '#ffe070',
        hair: 'bald',
        beard: 'forked',
        hairColor: '#d8d0c0',
        headwear: 'halo',
        headwearColor: '#ffe070',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3a4a58',
        },
        {
          piece: 'lantern',
          color: '#ffe070',
        },
        {
          piece: 'vials',
          color: '#cfe4f5',
        },
        {
          piece: 'mantle',
          color: '#c89a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 3900,
    armor: 24,
    magicResist: 36,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 300,
    attackSpeed: 0.76,
    range: 3,
    maxMana: 60,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'focus_beam_sun_lens',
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
                  value: 190,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'line',
            team: 'enemies',
            beyond: 4,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 190,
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
                    attackDamage: 15,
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
                      value: 35,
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
