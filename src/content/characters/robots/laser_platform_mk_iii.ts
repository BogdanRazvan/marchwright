import { defineCharacter } from '../define';
import robotLaser from './robot_laser';

export default defineCharacter({
  id: 'laser_platform_mk_iii',
  name: 'Laser Platform Mk III',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Crossbow', 'Barbarian_Cape'],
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
    accentHue: 165,
    tone: 0.82,
    gild: true,
    color: '#4f9a9c',
    height: 1.12,
    projectile: 'bolt',
    feel: {
      weight: 0.9,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.5, legs: 2, torso: 1.3, arms: 1, bulk: 0.95, hips: 1, hunch: 0 },
      parts: { arms: 'Skeleton_Mage', legs: 'Knight' },
      head: {
        shape: 'dome',
        skin: '#8a9098',
        ears: 'pointed',
        eyes: 'visor',
        eyeColor: '#c87aff',
        headwear: 'antenna',
        headwearColor: '#9a7a3a',
      },
      garb: [
        { piece: 'collar', color: '#9a7a3a' },
        { piece: 'pauldrons', color: '#8a9098' },
        { piece: 'pipes', color: '#8a9098' },
      ],
    },
  },
  stats: {
    maxHp: 2230, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 400, // per basic attack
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
  upgrade: ['laser_platform_omega', 'titanium_laser_platform'],
  stars: 3,
  rarity: 'unique',
});
