import { defineCharacter } from '../define';
import robotSaw from './robot_saw';

export default defineCharacter({
  id: 'titanium_buzzsaw',
  name: 'Titanium Buzzsaw',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['2H_Sword', 'Skeleton_Rogue_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Melee_Attack_Slice',
      attack2: '2H_Melee_Attack_Stab',
      attack3: '2H_Melee_Attack_Chop',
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
    accentHue: 203,
    tone: 1,
    gild: true,
    color: '#4f9a9c',
    height: 1.2,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.46, legs: 2, torso: 1.2, arms: 1.25, bulk: 1.25, hips: 0.9, hunch: 0.3 },
      parts: { torso: 'Rogue', arms: 'Skeleton_Warrior', legs: 'Skeleton_Rogue' },
      head: {
        shape: 'lamp',
        skin: '#7a4a30',
        eyes: 'lens',
        eyeColor: '#ff3a1a',
        mask: 'none',
        maskColor: '#2e2e32',
        headwear: 'horns',
        headwearColor: '#8a9098',
      },
      garb: [
        { piece: 'plating', color: '#8a9098' },
        { piece: 'pipes', color: '#8a9098' },
        { piece: 'bracers', color: '#8a9098' },
        { piece: 'greaves', color: '#8a9098' },
      ],
    },
  },
  stats: {
    maxHp: 4448, // health
    armor: 58, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 376, // per basic attack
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
  upgrade: [],
  stars: 4,
  rarity: 'rare',
});
