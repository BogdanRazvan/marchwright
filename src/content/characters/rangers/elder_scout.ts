import { defineCharacter } from '../define';
import rangerScout from './ranger_scout';

export default defineCharacter({
  id: 'elder_scout',
  name: 'Elder Scout',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Crossbow', 'Round_Shield', 'Mage_Cape'],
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
    hue: 52,
    accentHue: 280,
    tone: 0.82,
    gild: true,
    color: '#4f8a3c',
    height: 1.12,
    projectile: 'bolt',
    feel: {
      weight: 1,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.48, legs: 2.25, torso: 1.2, arms: 1.05, bulk: 0.78, hips: 0.78, hunch: 0.2 },
      parts: { legs: 'Rogue' },
      head: {
        shape: 'long',
        skin: '#b48c64',
        nose: 'small',
        brow: 0.3,
        eyes: 'slits',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#2a3018',
        headwear: 'feather',
        headwearColor: '#1e2616',
        mask: 'cloth',
        maskColor: '#4a3624',
      },
      garb: [
        { piece: 'bandolier', color: '#4a3624' },
        { piece: 'lantern', color: '#ffd27a' },
        { piece: 'belt', color: '#5a4028' },
      ],
    },
  },
  stats: {
    maxHp: 1740, // health
    armor: 15, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 190, // per basic attack
    attackSpeed: 1.01, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: rangerScout.abilities.cast,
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
  upgrade: ['apex_scout', 'ancient_scout'],
  stars: 3,
  rarity: 'common',
});
