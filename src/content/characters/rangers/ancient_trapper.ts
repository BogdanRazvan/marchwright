import { defineCharacter } from '../define';
import rangerTrapper from './ranger_trapper';

export default defineCharacter({
  id: 'ancient_trapper',
  name: 'Ancient Trapper',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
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
    hue: 52,
    accentHue: 280,
    tone: 1.15,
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
      build: { head: 0.54, legs: 1.8, torso: 1.15, arms: 1.1, bulk: 1.05, hips: 1.05, hunch: 0.4 },
      parts: { torso: 'Barbarian', legs: 'Rogue' },
      head: {
        shape: 'round',
        skin: '#bfae84',
        nose: 'long',
        brow: 0.7,
        eyes: 'dots',
        ears: 'big',
        hair: 'bald',
        hairColor: '#4a3a24',
        beard: 'stubble',
        headwear: 'widebrim',
        headwearColor: '#1a1410',
        mask: 'beak',
        maskColor: '#4a3624',
      },
      garb: [
        { piece: 'apron', color: '#2a1a10' },
        { piece: 'vials', color: '#a8ff7a' },
        { piece: 'lantern', color: '#a8ff7a' },
      ],
    },
  },
  stats: {
    maxHp: 3290, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 355, // per basic attack
    attackSpeed: 1.01, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: rangerTrapper.abilities.cast,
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
  upgrade: [],
  stars: 4,
  rarity: 'common',
});
