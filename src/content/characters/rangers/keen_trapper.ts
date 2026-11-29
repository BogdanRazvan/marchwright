import { defineCharacter } from '../define';
import rangerTrapper from './ranger_trapper';

export default defineCharacter({
  id: 'keen_trapper',
  name: 'Keen Trapper',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue',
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
    hue: 148,
    accentHue: 155,
    tone: 1,
    gild: false,
    color: '#4f8a3c',
    height: 1.05,
    projectile: 'bolt',
    feel: {
      weight: 0.85,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.54, legs: 1.8, torso: 1.15, arms: 1.1, bulk: 1, hips: 1.05, hunch: 0.3 },
      parts: { torso: 'Barbarian', legs: 'Rogue' },
      head: {
        shape: 'round',
        skin: '#bfae84',
        nose: 'long',
        brow: 0.7,
        eyes: 'dots',
        ears: 'big',
        hair: 'short',
        hairColor: '#4a3a24',
        beard: 'mustache',
        headwear: 'widebrim',
        headwearColor: '#4a3624',
      },
      garb: [
        { piece: 'bandolier', color: '#5a4028' },
        { piece: 'satchel', color: '#4a3624' },
        { piece: 'lantern', color: '#ffd27a' },
      ],
    },
  },
  stats: {
    maxHp: 869, // health
    armor: 13, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 155, // per basic attack
    attackSpeed: 0.56, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: rangerTrapper.abilities.cast,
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
  upgrade: ['wild_trapper', 'elder_trapper'],
  stars: 2,
  rarity: 'common',
});
