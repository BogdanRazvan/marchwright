import { defineCharacter } from '../define';
import robotGunner from './robot_gunner';

export default defineCharacter({
  id: 'gun_drone_omega',
  name: 'Gun Drone Omega',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Skeleton_Rogue',
    props: ['2H_Crossbow', 'Skeleton_Rogue_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: '2H_Ranged_Shoot',
      attack2: '1H_Ranged_Shoot',
      attack3: '2H_Ranged_Shooting',
      cast: '2H_Ranged_Shooting',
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
    accentHue: 104,
    tone: 1.15,
    gild: true,
    color: '#4f9a9c',
    height: 1.2,
    projectile: 'bolt',
    feel: {
      weight: 0.95,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.48, legs: 2.15, torso: 1.3, arms: 1.1, bulk: 1, hips: 0.9, hunch: 0.08 },
      parts: { torso: 'Rogue', arms: 'Skeleton_Rogue', legs: 'Skeleton_Rogue' },
      head: {
        shape: 'lamp',
        skin: '#3e4248',
        nose: 'snout',
        eyes: 'lens',
        eyeColor: '#ffd27a',
        headwear: 'halo',
        headwearColor: '#ff5a3a',
      },
      garb: [
        { piece: 'bandolier', color: '#9a7a3a' },
        { piece: 'pipes', color: '#9a7a3a' },
        { piece: 'shoulderCape', color: '#2a1e18' },
      ],
    },
  },
  stats: {
    maxHp: 4200, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 750, // per basic attack
    attackSpeed: 0.56, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: robotGunner.abilities.cast,
    passive: {
      id: 'sharpshooter',
      name: 'Sharpshooter',
      role: 'Sniper: slow, heavy shots from farther away that tear through big targets.',
      description: 'Attacks also deal {0.0.0}.',
      triggers: [
        {
          trigger: 'onAttackHit',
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
                      of: 'targetMaxHp',
                      value: 3,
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
  stars: 4,
  rarity: 'common',
});
