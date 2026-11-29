import { defineCharacter } from '../define';
import robotGunner from './robot_gunner';

export default defineCharacter({
  id: 'gun_drone_mk_iii',
  name: 'Gun Drone Mk III',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['2H_Crossbow', 'Rogue_Cape'],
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
    accentHue: 51,
    tone: 0.82,
    gild: true,
    color: '#4f9a9c',
    height: 1.12,
    projectile: 'bolt',
    feel: {
      weight: 1,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.48, legs: 2.1, torso: 1.25, arms: 1.1, bulk: 1, hips: 0.9, hunch: 0.08 },
      parts: { torso: 'Rogue', arms: 'Skeleton_Rogue', legs: 'Skeleton_Rogue' },
      head: {
        shape: 'lamp',
        skin: '#3e4248',
        nose: 'snout',
        eyes: 'lens',
        eyeColor: '#ff5a3a',
        headwear: 'crest',
        headwearColor: '#3e4248',
      },
      garb: [
        { piece: 'bandolier', color: '#9a7a3a' },
        { piece: 'pipes', color: '#3e4248' },
        { piece: 'pauldrons', color: '#3e4248' },
      ],
    },
  },
  stats: {
    maxHp: 2190, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 395, // per basic attack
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
  upgrade: ['gun_drone_omega', 'titanium_gun_drone'],
  stars: 3,
  rarity: 'common',
});
