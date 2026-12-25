import { defineCharacter } from '../define';

/** Lanternbane, the Unlit (spec 0129). */
export default defineCharacter({
  id: 'lanternbane',
  name: 'Lanternbane',
  faction: 'unlit',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Longbow', 'Rogue_Cape'],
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
    hue: 216,
    accentHue: 50,
    tone: 0.58,
    gild: true,
    color: '#4a505e',
    height: 1,
    projectile: 'bolt',
    feel: {
      weight: 0.9,
      impact: '#b0b6c4',
      debris: 'shadow',
    },
    figure: {
      build: {
        head: 0.6,
        legs: 2,
        torso: 1.03,
        arms: 1.01,
        bulk: 0.83,
        hips: 0.97,
        hunch: 0.07,
      },
      head: {
        shape: 'broad',
        skin: '#c8a078',
        nose: 'broad',
        brow: 0.45,
        jaw: 'none',
        eyes: 'patch',
        ears: 'none',
        hair: 'long',
        hairColor: '#4a3626',
        headwear: 'crown',
        headwearColor: '#cdbb88',
      },
      garb: [
        {
          piece: 'apron',
          color: '#3a3d48',
        },
        {
          piece: 'satchel',
          color: '#cdbb88',
        },
      ],
    },
  },
  stats: {
    maxHp: 3130,
    armor: 34,
    magicResist: 33,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 285,
    attackSpeed: 0.82,
    range: 3,
    maxMana: 70,
    startingMana: 18,
  },
  abilities: {
    cast: {
      id: 'unlit_douse_3',
      name: 'Blinding Candle',
      description:
        'Hits her target for [magic:{0.0}], hides for [time:{1.0.durationSec}s]. It only reaches adjacent cells, allies hit it from stealth. The candle moves on at its death.',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 200 } }, damageType: 'magic' },
            {
              type: 'buff',
              buff: {
                id: 'unlit_candle',
                durationSec: 3,
                stacking: 'refresh',
                keepsStealth: true,
                passes: true,
                shortSight: true,
              },
            },
          ],
        },
        { target: { kind: 'self' }, effects: [{ type: 'stealth', durationSec: 3 }] },
      ],
    },
    passive: {
      id: 'brisk',
      name: 'Brisk',
      role: 'A kill puts a spring in her step.',
      description:
        'Each kill gives her [buff:+{0.0.0.buff.stats.pct.attackSpeed}% attack speed] for [time:{0.0.0.buff.durationSec}s].',
      triggers: [
        {
          trigger: 'onKill',
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'unlit_brisk',
                    durationSec: 4,
                    stats: { pct: { attackSpeed: 30 } },
                    stacking: 'refresh',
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
