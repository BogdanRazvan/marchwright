import { defineCharacter } from '../define';
import robotSaw from './robot_saw';

export default defineCharacter({
  id: 'armored_buzzsaw',
  name: 'Armored Buzzsaw',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['2H_Axe', 'Knight_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Chop',
      attack2: '2H_Melee_Attack_Slice',
      attack3: '2H_Melee_Attack_Stab',
      cast: '2H_Melee_Attack_Spin',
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
    hue: null,
    accentHue: 252,
    tone: 0.82,
    gild: true,
    color: '#4f9a9c',
    height: 1.12,
    projectile: null,
    feel: {
      weight: 1.25,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.46, legs: 2, torso: 1.2, arms: 1.25, bulk: 1.2, hips: 0.9, hunch: 0.25 },
      parts: { torso: 'Rogue', arms: 'Skeleton_Warrior', legs: 'Skeleton_Rogue' },
      head: {
        shape: 'bot',
        skin: '#7a4a30',
        eyes: 'glow',
        eyeColor: '#ff3a1a',
        mask: 'iron',
        maskColor: '#2e2e32',
      },
      garb: [
        { piece: 'plating', color: '#2e2e32' },
        { piece: 'spikedPauldrons', color: '#2e2e32' },
        { piece: 'tassets', color: '#2e2e32' },
      ],
    },
  },
  stats: {
    maxHp: 2405, // health
    armor: 50, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 203, // per basic attack
    attackSpeed: 0.68, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: robotSaw.abilities.cast,
    passive: {
      id: 'juggernaut',
      name: 'Juggernaut',
      role: 'Heavy hitter: huge health, a second wind when low.',
      description:
        'The first time it drops below {0.hpThreshold%} health it heals {0.0.0} and attacks {0.0.1.buff.stats.pct.attackSpeed}% faster for {0.0.1.buff.durationSec}s.',
      triggers: [
        {
          trigger: 'onLowHealth',
          hpThreshold: 0.4,
          oncePerBattle: true,
          steps: [
            {
              target: {
                kind: 'self',
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 30,
                    },
                  },
                },
                {
                  type: 'buff',
                  buff: {
                    id: 'second_wind',
                    durationSec: 5,
                    stats: {
                      pct: {
                        attackSpeed: 50,
                      },
                    },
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
  upgrade: ['buzzsaw_omega', 'titanium_buzzsaw'],
  stars: 3,
  rarity: 'rare',
});
