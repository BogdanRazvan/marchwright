import { defineCharacter } from '../define';
import { bloodHowl } from '../../wolfSkills';

/** The top of the Moon Priestess line (spec 0120): her howl calls the pack out early. */
export default defineCharacter({
  id: 'voice_of_the_moon',
  name: 'Voice of the Moon',
  faction: 'moonbound',
  class: 'mystic',
  styles: ['support', 'dps'],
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
    hue: 230,
    accentHue: 225,
    tone: 0.75,
    gild: true,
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
        head: 0.54,
        legs: 2.0,
        torso: 1.15,
        arms: 1.05,
        bulk: 0.88,
        hips: 0.98,
        hunch: 0.12,
      },
      head: {
        shape: 'long',
        skin: '#e6c8ac',
        nose: 'small',
        brow: 0.5,
        eyes: 'glow',
        eyeColor: '#d8e4ff',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#f4f6fa',
        headwear: 'halo',
        headwearColor: '#e6ecf6',
      },
      garb: [
        {
          piece: 'robe',
          color: '#4a5476',
        },
        {
          piece: 'beads',
          color: '#e6ecf6',
        },
        {
          piece: 'mantle',
          color: '#c6cad6',
        },
        {
          piece: 'lantern',
          color: '#f4e8bc',
        },
      ],
    },
  },
  stats: {
    maxHp: 3791,
    armor: 18,
    magicResist: 34,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 211,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'moonlight_voice_of_the_moon',
      name: 'Moonlight',
      headline: 'Heals the hurt',
      description:
        'Moonlight on the most hurt ally: [heal:heals {0.0}]. The allies around that ally [heal:heal {1.0}] too.',
      steps: [
        {
          target: {
            kind: 'lowest',
            team: 'allies',
            by: 'hpPct',
            includeSelf: true,
          },
          effects: [
            {
              type: 'heal',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 250,
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'area',
            center: 'previous',
            radius: 1,
            team: 'allies',
          },
          effects: [
            {
              type: 'heal',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 120,
                },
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
      headline: 'Cries to the moon',
      description:
        'Under {wolf.atPct}% she turns wolf. Every [time:{0.intervalSec}s] she howls: allies within {0.0.target.radius} cells attack [buff:{0.0.1.buff.stats.pct.attackSpeed}% faster] for [time:{0.0.1.buff.durationSec}s] and turn wolf; enemies beside her are [stun:stunned] [time:{0.1.0}s].',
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
                  type: 'transform',
                },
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
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
