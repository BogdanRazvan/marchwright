import { defineCharacter } from '../define';
import rangerTrapper from './ranger_trapper';

export default defineCharacter({
  id: 'apex_trapper',
  name: 'Apex Trapper',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['2H_Crossbow', 'Knight_Cape'],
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
    hue: 126,
    accentHue: 156,
    tone: 0.82,
    gild: true,
    color: '#4f8a3c',
    height: 1.2,
    projectile: 'bolt',
    feel: {
      weight: 0.95,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.54, legs: 1.8, torso: 1.15, arms: 1.1, bulk: 1.15, hips: 1.05, hunch: 0.25 },
      parts: { torso: 'Barbarian', legs: 'Rogue' },
      head: {
        shape: 'round',
        skin: '#bfae84',
        nose: 'long',
        brow: 0.7,
        eyes: 'slits',
        ears: 'big',
        hair: 'short',
        hairColor: '#c8c0a8',
        beard: 'long',
        headwear: 'widebrim',
        headwearColor: '#2a2018',
      },
      garb: [
        { piece: 'bandolier', color: '#c9a24a' },
        { piece: 'mantle', color: '#6a5a3a' },
        { piece: 'horn', color: '#c9a24a' },
      ],
    },
  },
  stats: {
    maxHp: 3320, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 595, // per basic attack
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
  upgrade: [],
  stars: 4,
  rarity: 'common',
});
