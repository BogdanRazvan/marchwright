import { defineCharacter } from '../define';
import robotGunner from './robot_gunner';

export default defineCharacter({
  id: 'reinforced_gun_drone',
  name: 'Reinforced Gun Drone',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Skeleton_Rogue',
    props: ['1H_Crossbow', 'Round_Shield', 'Skeleton_Rogue_Cape'],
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
    accentHue: 326,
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
      build: { head: 0.48, legs: 2, torso: 1.2, arms: 1.1, bulk: 1, hips: 0.9, hunch: 0.08 },
      parts: { torso: 'Rogue', arms: 'Skeleton_Rogue', legs: 'Skeleton_Rogue' },
      head: { shape: 'bot', skin: '#3e4248', nose: 'snout', eyes: 'visor', eyeColor: '#ff5a3a' },
      garb: [
        { piece: 'bandolier', color: '#3a2a1a' },
        { piece: 'plating', color: '#7a4a30' },
        { piece: 'belt', color: '#2a1e14' },
      ],
    },
  },
  stats: {
    maxHp: 815, // health
    armor: 13, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 87, // per basic attack
    attackSpeed: 1.01, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: robotGunner.abilities.cast,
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
  upgrade: ['gun_drone_mk_iii', 'armored_gun_drone'],
  stars: 2,
  rarity: 'common',
});
