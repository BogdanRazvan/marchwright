import { defineCharacter } from '../define';
import robotLaser from './robot_laser';

export default defineCharacter({
  id: 'reinforced_laser_platform',
  name: 'Reinforced Laser Platform',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['1H_Crossbow', 'Badge_Shield', 'Skeleton_Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: '2H_Ranged_Shoot',
      cast: '1H_Ranged_Shooting',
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
    accentHue: 284,
    tone: 1.15,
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
      build: { head: 0.5, legs: 1.9, torso: 1.25, arms: 1, bulk: 1.05, hips: 1, hunch: 0 },
      parts: { arms: 'Skeleton_Mage', legs: 'Knight' },
      head: { shape: 'bot', skin: '#8a9098', ears: 'pointed', eyes: 'lens', eyeColor: '#c87aff' },
      garb: [
        { piece: 'gorget', color: '#5a5c60' },
        { piece: 'plating', color: '#5a5c60' },
      ],
    },
  },
  stats: {
    maxHp: 990, // health
    armor: 13, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 105, // per basic attack
    attackSpeed: 1.01, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
    armorPen: 0.3,
  },
  abilities: {
    cast: robotLaser.abilities.cast,
    passive: {
      id: 'skirmisher',
      name: 'Skirmisher',
      role: 'Rapid fire: quick shots that ricochet to a second enemy.',
      description: 'Every {0.everyN}nd shot ricochets to the nearest other enemy for {0.0.0}.',
      triggers: [
        {
          trigger: 'onAttackHit',
          everyN: 2,
          steps: [
            {
              target: {
                kind: 'nearestTo',
                origin: 'eventTarget',
                team: 'enemies',
                count: 1,
              },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: {
                    pct: {
                      of: 'eventDamage',
                      value: 70,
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
