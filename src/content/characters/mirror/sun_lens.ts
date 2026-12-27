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
    maxHp: 4010,
    armor: 24,
    magicResist: 36,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 308,
    attackSpeed: 0.76,
    range: 3,
    maxMana: 60,
    startingMana: 10,
  },
  abilities: {
    cast: {
      id: 'focus_beam_sun_lens',
      name: 'Focus Beam',
      description:
        'Hits his target and {1.target.beyond} cells behind for [magic:{0.0}]. Mirrored allies bounce it: [magic:{2.0.amount.pct.value}%]. Those hit twice get [burn:{2.0.twice.0.perSec}] for [time:{2.0.twice.0.durationSec}s], passed on dying.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 165 } }, damageType: 'magic' },
          ],
        },
        {
          target: { kind: 'line', team: 'enemies', beyond: 4 },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 165 } }, damageType: 'magic' },
          ],
        },
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'bounce',
              amount: { pct: { of: 'selfAttackDamage', value: 55 } },
              beyond: 4,
              all: true,
              twice: [
                {
                  type: 'ailment',
                  element: 'fire',
                  dps: { pct: { of: 'selfAttackDamage', value: 25 } },
                  stacks: 2,
                  spreads: true,
                },
              ],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'burning_glass',
      name: 'Burning Glass',
      role: 'Light that burns.',
      description:
        'Every {0.everyN}rd hit adds [burn:{0.0.0.perSec}] (of attack damage) for [time:{0.0.0.durationSec}s]. Each cast gives him [buff:+{1.0.0.buff.stats.pct.attackDamage}% attack damage] for the rest of the fight, up to {1.0.0.buff.maxStacks} times.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'ailment',
                  element: 'fire',
                  dps: { pct: { of: 'selfAttackDamage', value: 35 } },
                  stacks: 1,
                },
              ],
            },
          ],
        },
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'focus',
                    stacking: 'stack',
                    maxStacks: 5,
                    stats: { pct: { attackDamage: 15 } },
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
