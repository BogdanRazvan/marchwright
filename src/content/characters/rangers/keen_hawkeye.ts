import { defineCharacter } from '../define';
import rangerHawkeye from './ranger_hawkeye';

export default defineCharacter({
  id: 'keen_hawkeye',
  name: 'Keen Hawkeye',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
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
    hue: 52,
    accentHue: 179,
    tone: 1.15,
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
      build: { head: 0.48, legs: 2.2, torso: 1.25, arms: 1.15, bulk: 0.85, hips: 0.8, hunch: 0.05 },
      parts: { legs: 'Rogue' },
      head: {
        shape: 'gaunt',
        skin: '#cfa98a',
        nose: 'hook',
        brow: 0.7,
        eyes: 'patch',
        hair: 'short',
        hairColor: '#3a2a1a',
        headwear: 'feather',
        headwearColor: '#4a3624',
        beard: 'stubble',
      },
      garb: [
        { piece: 'quiver', color: '#5a4028' },
        { piece: 'bracers', color: '#4a3624' },
        { piece: 'scarf', color: '#2e3a22' },
      ],
    },
  },
  stats: {
    maxHp: 1080, // health
    armor: 13, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 200, // per basic attack
    attackSpeed: 0.56, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: rangerHawkeye.abilities.cast,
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
  upgrade: ['wild_hawkeye', 'elder_hawkeye'],
  stars: 2,
  rarity: 'unique',
});
