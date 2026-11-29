import { defineCharacter } from '../define';
import rangerHawkeye from './ranger_hawkeye';

export default defineCharacter({
  id: 'elder_hawkeye',
  name: 'Elder Hawkeye',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['1H_Crossbow', 'Badge_Shield', 'Mage_Cape'],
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
    hue: 74,
    accentHue: 280,
    tone: 1,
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
      build: { head: 0.48, legs: 2.2, torso: 1.25, arms: 1.15, bulk: 0.85, hips: 0.8, hunch: 0.12 },
      parts: { legs: 'Rogue' },
      head: {
        shape: 'gaunt',
        skin: '#cfa98a',
        nose: 'hook',
        brow: 0.7,
        eyes: 'slits',
        hair: 'braid',
        hairColor: '#3a2a1a',
        headwear: 'bandana',
        headwearColor: '#5a2a1a',
        scar: true,
      },
      garb: [
        { piece: 'quiver', color: '#5a4028' },
        { piece: 'bandolier', color: '#4a3624' },
        { piece: 'horn', color: '#c8b890' },
      ],
    },
  },
  stats: {
    maxHp: 2010, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 215, // per basic attack
    attackSpeed: 1.01, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: rangerHawkeye.abilities.cast,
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
  upgrade: ['apex_hawkeye', 'ancient_hawkeye'],
  stars: 3,
  rarity: 'unique',
});
