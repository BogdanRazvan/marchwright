import { defineCharacter } from '../define';
import { bloodHowl } from '../../wolfSkills';

/** The Moonbound's rare healer (spec 0120): moonlight as a woman, a howl as a wolf. */
export default defineCharacter({
  id: 'moon_priestess',
  name: 'Moon Priestess',
  faction: 'moonbound',
  class: 'herald',
  styles: ['support'],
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
    hue: 225,
    accentHue: 225,
    tone: 0.75,
    gild: false,
    color: '#5c6e9a',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#e6ecff',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.55,
        legs: 1.9,
        torso: 1.1,
        arms: 1.0,
        bulk: 0.82,
        hips: 0.95,
        hunch: 0.05,
      },
      head: {
        shape: 'round',
        skin: '#ecd0b4',
        nose: 'small',
        brow: 0.2,
        eyes: 'dots',
        hair: 'long',
        hairColor: '#e8e8f0',
        headwear: 'circlet',
        headwearColor: '#c6cad6',
      },
      garb: [
        {
          piece: 'robe',
          color: '#7884a8',
        },
        {
          piece: 'beads',
          color: '#e6ecf6',
        },
      ],
    },
  },
  stats: {
    maxHp: 886,
    armor: 10,
    magicResist: 20,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 52,
    attackSpeed: 0.7,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'moonlight',
      name: 'Moonlight',
      description:
        'Heals the most hurt ally for [heal:{0.0}]. The nearest enemy within {1.target.radius} cells of that ally [weak:gets {-1.0.buff.stats.pct.healingTakenMult}% less healing and shields] for [time:{1.0.buff.durationSec}s].',
      steps: [
        {
          target: { kind: 'lowest', team: 'allies', by: 'hpPct', includeSelf: true },
          effects: [{ type: 'heal', amount: { pct: { of: 'selfAttackDamage', value: 210 } } }],
        },
        {
          target: { kind: 'area', center: 'previous', radius: 2, team: 'enemies', max: 1 },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'moonstruck',
                durationSec: 5,
                stacking: 'refresh',
                stats: { pct: { healingTakenMult: -50 } },
              },
            },
          ],
        },
      ],
    },
    wolf: bloodHowl,
    passive: {
      id: 'howl',
      name: 'Howl',
      role: 'Heals as a woman, rallies as a wolf.',
      description:
        'Under {wolf.atPct}% HP she turns wolf and [heal:heals {wolf.healPct}%]. Then every [time:{0.intervalSec}s], allies within {0.0.target.radius} cells attack [buff:{0.0.0.buff.stats.pct.attackSpeed}% faster] for [time:{0.0.0.buff.durationSec}s] and enemies next to her are [stun:stunned for {0.1.0}s].',
      wolf: {
        atPct: 50,
        healPct: 20,
        stats: {
          pct: {
            attackSpeed: 25,
          },
          flat: {
            armor: 10,
          },
        },
      },
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 5,
          form: 'wolf',
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 2,
                team: 'allies',
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'howl',
                    durationSec: 3,
                    stacking: 'refresh',
                    stats: {
                      pct: {
                        attackSpeed: 25,
                      },
                    },
                  },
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
                  type: 'stun',
                  durationSec: 0.75,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['howling_seer'],
  stars: 1,
  rarity: 'rare',
});
