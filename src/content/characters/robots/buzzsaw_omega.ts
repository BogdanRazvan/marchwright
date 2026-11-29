import { defineCharacter } from '../define';
import robotSaw from './robot_saw';

export default defineCharacter({
  id: 'buzzsaw_omega',
  name: 'Buzzsaw Omega',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Skeleton_Warrior',
    props: ['Knife', 'Knife_Offhand', 'Skeleton_Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Dualwield_Melee_Attack_Slice',
      attack2: 'Dualwield_Melee_Attack_Stab',
      attack3: '1H_Melee_Attack_Slice_Diagonal',
      cast: 'Dualwield_Melee_Attack_Chop',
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
    accentHue: 45,
    tone: 1.15,
    gild: true,
    color: '#4f9a9c',
    height: 1.2,
    projectile: null,
    feel: {
      weight: 1.15,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.46, legs: 2.1, torso: 1.2, arms: 1.35, bulk: 1.05, hips: 0.9, hunch: 0.4 },
      parts: { torso: 'Rogue', arms: 'Skeleton_Warrior', legs: 'Skeleton_Rogue' },
      head: {
        shape: 'bot',
        skin: '#7a4a30',
        eyes: 'visor',
        eyeColor: '#ff3a1a',
        mask: 'grille',
        maskColor: '#2e2e32',
        headwear: 'crown',
        headwearColor: '#9a7a3a',
      },
      garb: [
        { piece: 'pipes', color: '#9a7a3a' },
        { piece: 'chains', color: '#9a7a3a' },
        { piece: 'spikedPauldrons', color: '#7a4a30' },
      ],
    },
  },
  stats: {
    maxHp: 4230, // health
    armor: 53, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 490, // per basic attack
    attackSpeed: 1.04, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: robotSaw.abilities.cast,
    passive: {
      id: 'duelist',
      name: 'Duelist',
      role: 'Fast blade: every third attack strikes twice.',
      description: 'Every {0.everyN}rd attack strikes twice.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 3,
          steps: [
            {
              target: {
                kind: 'eventTarget',
              },
              effects: [
                {
                  type: 'extraAttack',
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
