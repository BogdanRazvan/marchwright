import { defineCharacter } from '../define';

/** The Long Dark, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'the_long_dark',
  name: 'The Long Dark',
  faction: 'unlit',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  cost: 20,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Sword', 'Spike_Shield', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    hue: 225,
    accentHue: 48,
    tone: 0.52,
    gild: true,
    color: '#62646e',
    height: 1.25,
    projectile: null,
    feel: {
      weight: 1.55,
      impact: '#a8a090',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.68,
        torso: 1.28,
        arms: 1.21,
        bulk: 1.29,
        hips: 1.25,
        hunch: 0.15,
      },
      parts: {
        torso: 'Knight',
      },
      head: {
        shape: 'long',
        skin: '#f0d6c4',
        nose: 'hook',
        brow: 0.45,
        jaw: 'none',
        eyes: 'slits',
        ears: 'none',
        hair: 'bun',
        hairColor: '#4a3626',
        headwear: 'cowl',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'robe',
          color: '#3a3d48',
        },
        {
          piece: 'sash',
          color: '#cdbb88',
        },
        {
          piece: 'beads',
          color: '#cdbb88',
        },
      ],
    },
  },
  stats: {
    maxHp: 4900,
    armor: 56,
    magicResist: 49,
    moveSpeed: 1.5,
    turnSpeed: 360,
    attackDamage: 240,
    attackSpeed: 0.72,
    range: 1,
    maxMana: 90,
    startingMana: 38,
  },
  abilities: {
    cast: {
      id: 'unlit_last_light_3',
      name: 'Last Light',
      description:
        "He and allies within {0.target.radius} cells gain a [shield:shield of {0.0.amount.pct.value}% of max HP] for [time:{0.0.durationSec}s]. Enemies there take [magic:{1.0}] and can't cast for [time:{1.1.durationSec}s].",
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'allies', includeCenter: true },
          effects: [
            { type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 17 } }, durationSec: 4 },
            { type: 'buff', buff: { id: 'last_light', durationSec: 4, stacking: 'refresh' } },
          ],
        },
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'enemies' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 155 } }, damageType: 'magic' },
            { type: 'silence', durationSec: 2.2 },
          ],
        },
      ],
    },
    passive: {
      id: 'dark_closes_in',
      name: 'The Dark Closes In',
      role: 'When one light goes out, all go out.',
      description:
        'Every {0.everyN}rd attack on him, foes next to him or to an ally under Last Light take [magic:{0.0.0}]. If such an ally dies, all your units hide [time:{1.0.0.durationSec}s].',
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          everyN: 3,
          steps: [
            {
              target: { kind: 'around', team: 'enemies', status: 'last_light', radius: 1 },
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 74 } },
                  damageType: 'magic',
                },
              ],
            },
          ],
        },
        {
          trigger: 'onAllyDeath',
          targetHas: 'last_light',
          steps: [
            { target: { kind: 'all', team: 'allies' }, effects: [{ type: 'stealth', durationSec: 1.5 }] },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});
