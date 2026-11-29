import { defineCharacter } from '../define';
import robotLaser from './robot_laser';

export default defineCharacter({
  id: 'laser_platform_mk_ii',
  name: 'Laser Platform Mk II',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Crossbow', 'Mage_Cape'],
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
    accentHue: 10,
    tone: 0.82,
    gild: false,
    color: '#4f9a9c',
    height: 1.05,
    projectile: 'bolt',
    feel: {
      weight: 0.85,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.5, legs: 1.9, torso: 1.25, arms: 1, bulk: 0.95, hips: 1, hunch: 0 },
      parts: { arms: 'Skeleton_Mage', legs: 'Knight' },
      head: {
        shape: 'dome',
        skin: '#8a9098',
        ears: 'pointed',
        eyes: 'visor',
        eyeColor: '#c87aff',
        headwear: 'crest',
        headwearColor: '#8a9098',
      },
      garb: [
        { piece: 'collar', color: '#8a9098' },
        { piece: 'rivets', color: '#9a7a3a' },
        { piece: 'pipes', color: '#8a9098' },
      ],
    },
  },
  stats: {
    maxHp: 1070, // health
    armor: 13, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 195, // per basic attack
    attackSpeed: 0.56, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
    armorPen: 0.3,
  },
  abilities: {
    cast: robotLaser.abilities.cast,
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
  upgrade: ['laser_platform_mk_iii', 'armored_laser_platform'],
  stars: 2,
  rarity: 'unique',
});
