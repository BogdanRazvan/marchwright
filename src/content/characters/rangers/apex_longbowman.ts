import { defineCharacter } from '../define';
import rangerLongbow from './ranger_longbow';

export default defineCharacter({
  id: 'apex_longbowman',
  name: 'Apex Longbowman',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Rogue',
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
    hue: 52,
    accentHue: 168,
    tone: 1,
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
      build: { head: 0.5, legs: 2.15, torso: 1.3, arms: 1.2, bulk: 1.3, hips: 1.05, hunch: 0 },
      parts: { torso: 'Barbarian' },
      head: {
        shape: 'broad',
        skin: '#c48a6c',
        nose: 'broad',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'dots',
        hair: 'long',
        hairColor: '#c8c0a8',
        beard: 'long',
        headwear: 'laurel',
        headwearColor: '#c9a24a',
      },
      garb: [
        { piece: 'quiver', color: '#c9a24a' },
        { piece: 'mantle', color: '#6a5a3a' },
        { piece: 'tabard', color: '#2e3a22' },
      ],
    },
  },
  stats: {
    maxHp: 4050, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 0, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 528, // degrees per second
    attackDamage: 730, // per basic attack
    attackSpeed: 0.56, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: rangerLongbow.abilities.cast,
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
  rarity: 'rare',
});
