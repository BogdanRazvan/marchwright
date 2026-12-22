import { defineCharacter } from '../define';
import { bloodHowl } from '../../wolfSkills';

/** The Moon Priestess evolved (spec 0120): her moonlight spills over. */
export default defineCharacter({
  id: 'howling_seer',
  name: 'Howling Seer',
  faction: 'moonbound',
  class: 'mystic',
  styles: ['support'],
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
    hue: 228,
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
        head: 0.54,
        legs: 1.95,
        torso: 1.12,
        arms: 1.02,
        bulk: 0.85,
        hips: 0.96,
        hunch: 0.1,
      },
      head: {
        shape: 'round',
        skin: '#ecd0b4',
        nose: 'small',
        brow: 0.4,
        eyes: 'slits',
        ears: 'pointed',
        hair: 'long',
        hairColor: '#e8e8f0',
        headwear: 'hood',
        headwearColor: '#4a5476',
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
        {
          piece: 'mantle',
          color: '#c6cad6',
        },
      ],
    },
  },
  stats: {
    maxHp: 1879,
    armor: 16,
    magicResist: 26,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 103,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'moonlight_howling_seer',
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
        'Under {wolf.atPct}% she turns wolf, [heal:healing {wolf.healPct}%]. Every [time:{0.intervalSec}s] she howls: allies within {0.0.target.radius} cells attack [buff:{0.0.0.buff.stats.pct.attackSpeed}% faster] for [time:{0.0.0.buff.durationSec}s]; enemies beside her are [stun:stunned] [time:{0.1.0}s].',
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
  upgrade: ['voice_of_the_moon'],
  stars: 2,
  rarity: 'rare',
});
