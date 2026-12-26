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
    maxHp: 1992,
    armor: 18,
    magicResist: 28,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 173,
    attackSpeed: 0.74,
    range: 3,
    maxMana: 60,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'focus_beam_lantern_lens',
      name: 'Focus Beam',
      description:
        "His target and enemies up to {1.target.beyond} cells behind it take [magic:{0.0}]. Each ally with a mirror bounces it to that ally's nearest enemy: [magic:{2.0.amount.pct.value}%].",
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 135 } }, damageType: 'magic' },
          ],
        },
        {
          target: { kind: 'line', team: 'enemies', beyond: 3 },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 135 } }, damageType: 'magic' },
          ],
        },
        {
          target: { kind: 'self' },
          effects: [
            { type: 'bounce', amount: { pct: { of: 'selfAttackDamage', value: 45 } }, beyond: 3, all: true },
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
                  dps: { pct: { of: 'selfAttackDamage', value: 25 } },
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
                    stats: { pct: { attackDamage: 12 } },
                  },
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
