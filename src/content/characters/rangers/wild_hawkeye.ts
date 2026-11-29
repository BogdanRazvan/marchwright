import { defineCharacter } from '../define';
import rangerHawkeye from './ranger_hawkeye';

export default defineCharacter({
  id: 'wild_hawkeye',
  name: 'Wild Hawkeye',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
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
    hue: 148,
    accentHue: 160,
    tone: 1.15,
    gild: true,
    color: '#4f8a3c',
    height: 1.12,
    projectile: 'bolt',
    feel: {
      weight: 0.9,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.48, legs: 2.3, torso: 1.3, arms: 1.15, bulk: 0.85, hips: 0.8, hunch: 0.05 },
      parts: { legs: 'Rogue' },
      head: {
        shape: 'gaunt',
        skin: '#cfa98a',
        nose: 'hook',
        brow: 0.7,
        eyes: 'patch',
        hair: 'long',
        hairColor: '#3a2a1a',
        headwear: 'widebrim',
        headwearColor: '#4a3624',
        beard: 'goatee',
      },
      garb: [
        { piece: 'quiver', color: '#5a4028' },
        { piece: 'bracers', color: '#4a3624' },
        { piece: 'shoulderCape', color: '#2e3a22' },
      ],
    },
  },
  stats: {
    maxHp: 2210, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 395, // per basic attack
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
  upgrade: ['apex_hawkeye', 'ancient_hawkeye'],
  stars: 3,
  rarity: 'unique',
});
