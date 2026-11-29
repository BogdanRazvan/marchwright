import { defineCharacter } from '../define';
import rangerScout from './ranger_scout';

export default defineCharacter({
  id: 'keen_scout',
  name: 'Keen Scout',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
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
    hue: 74,
    accentHue: 163,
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
      build: { head: 0.48, legs: 2.25, torso: 1.2, arms: 1.05, bulk: 0.78, hips: 0.78, hunch: 0.1 },
      parts: { legs: 'Rogue' },
      head: {
        shape: 'long',
        skin: '#b48c64',
        nose: 'small',
        brow: 0.3,
        eyes: 'slits',
        ears: 'pointed',
        hair: 'short',
        hairColor: '#2a3018',
        headwear: 'hood',
        headwearColor: '#2e3a22',
        mask: 'cloth',
        maskColor: '#1e2616',
      },
      garb: [
        { piece: 'scarf', color: '#6a5a3a' },
        { piece: 'satchel', color: '#4a3624' },
        { piece: 'belt', color: '#5a4028' },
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
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: rangerScout.abilities.cast,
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
  upgrade: ['wild_scout', 'elder_scout'],
  stars: 2,
  rarity: 'common',
});
