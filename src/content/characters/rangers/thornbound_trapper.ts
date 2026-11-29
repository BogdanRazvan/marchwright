import { defineCharacter } from '../define';
import rangerTrapper from './ranger_trapper';

export default defineCharacter({
  id: 'thornbound_trapper',
  name: 'Thornbound Trapper',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['1H_Crossbow', 'Knife_Offhand', 'Skeleton_Rogue_Cape'],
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
    hue: 126,
    accentHue: 280,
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
      build: { head: 0.54, legs: 1.8, torso: 1.15, arms: 1.1, bulk: 1, hips: 1.05, hunch: 0.38 },
      parts: { torso: 'Barbarian', legs: 'Rogue' },
      head: {
        shape: 'round',
        skin: '#bfae84',
        nose: 'long',
        brow: 0.7,
        eyes: 'patch',
        ears: 'big',
        hair: 'short',
        hairColor: '#4a3a24',
        beard: 'stubble',
        headwear: 'skullcap',
        headwearColor: '#3a2a1a',
      },
      garb: [
        { piece: 'apron', color: '#5a4028' },
        { piece: 'satchel', color: '#4a3624' },
        { piece: 'horn', color: '#c8b890' },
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
    range: 3, // 1 = melee, else how many cells away it can attack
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
  upgrade: ['wild_trapper', 'elder_trapper'],
  stars: 2,
  rarity: 'common',
});
