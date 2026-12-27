import { defineCharacter } from '../define';
import { moonstalk } from '../../wolfSkills';

/** The top of the Cursed Hunter line (spec 0120): his silver marks prey for the wolf he becomes. */
export default defineCharacter({
  id: 'moonhunter',
  name: 'Moonhunter',
  faction: 'moonbound',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['Bow', 'Rogue_Cape'],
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
    hue: 225,
    accentHue: 225,
    tone: 0.75,
    gild: true,
    color: '#5c6e9a',
    height: 1.0,
    projectile: 'bolt',
    feel: {
      weight: 1.0,
      impact: '#e8eef8',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.52,
        legs: 2.05,
        torso: 1.25,
        arms: 1.2,
        bulk: 1.0,
        hips: 0.92,
        hunch: 0.2,
      },
      head: {
        shape: 'gaunt',
        skin: '#c8a07a',
        nose: 'hook',
        brow: 1.0,
        eyes: 'glow',
        eyeColor: '#d8e4ff',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#c8c0b4',
        beard: 'full',
        headwear: 'hood',
        headwearColor: '#4a5476',
      },
      garb: [
        {
          piece: 'shoulderCape',
          color: '#4a5476',
        },
        {
          piece: 'belt',
          color: '#7a4e30',
        },
        {
          piece: 'bracers',
          color: '#c6cad6',
        },
        {
          piece: 'beads',
          color: '#e6ecf6',
        },
      ],
    },
  },
  stats: {
    maxHp: 3002,
    armor: 30,
    magicResist: 22,
    moveSpeed: 2.0,
    turnSpeed: 624,
    attackDamage: 252,
    attackSpeed: 0.85,
    range: 3,
    maxMana: 70,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'silver_arrow_moonhunter',
      name: 'Silver Arrow',
      description:
        'Shoots and silvers his target and any enemy up to {0.target.beyond} cells behind it for [dmg:{0.0}]. Silvered enemies take {0.1.buff.stats.pct.damageTakenMult}% more damage for [time:{0.1.buff.durationSec}s].',
      steps: [
        {
          target: {
            kind: 'line',
            team: 'enemies',
            beyond: 3,
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 150,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'silvered',
                durationSec: 4,
                stacking: 'refresh',
                stats: {
                  pct: {
                    damageTakenMult: 15,
                  },
                },
              },
            },
          ],
        },
        {
          target: {
            kind: 'currentTarget',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 150,
                },
              },
            },
            {
              type: 'buff',
              buff: {
                id: 'silvered',
                durationSec: 4,
                stacking: 'refresh',
                stats: {
                  pct: {
                    damageTakenMult: 15,
                  },
                },
              },
            },
          ],
        },
      ],
    },
    wolf: moonstalk,
    passive: {
      id: 'last_quarry',
      name: 'Last Quarry',
      role: 'Shoots silver, then hunts down his mark.',
      description:
        'Under {wolf.atPct}% HP turns wolf, [heal:heals {wolf.healPct}%], attacks [buff:{wolf.stats.pct.attackSpeed}% faster], leaps for [dmg:{0.0.1}] and silvers the target and those by it. Bites on silver: [dmg:+{1.0.0.amount.pct.value}%].',
      wolf: {
        atPct: 50,
        healPct: 15,
        stats: {
          pct: {
            attackSpeed: 30,
            moveSpeed: 25,
          },
        },
      },
      triggers: [
        {
          trigger: 'onTransform',
          steps: [
            {
              target: {
                kind: 'currentTarget',
              },
              effects: [
                {
                  type: 'leap',
                },
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 200,
                    },
                  },
                },
              ],
            },
            {
              target: {
                kind: 'area',
                center: 'currentTarget',
                radius: 1,
                team: 'enemies',
                includeCenter: true,
              },
              effects: [
                {
                  type: 'buff',
                  buff: {
                    id: 'silvered',
                    durationSec: 4,
                    stacking: 'refresh',
                    stats: { pct: { damageTakenMult: 15 } },
                  },
                },
              ],
            },
          ],
        },
        {
          trigger: 'onAttackHit',
          form: 'wolf',
          targetHas: 'silvered',
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'selfAttackDamage',
                      value: 50,
                    },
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
