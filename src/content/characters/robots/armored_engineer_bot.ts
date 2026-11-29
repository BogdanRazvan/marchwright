import { defineCharacter } from '../define';
import robotEngineer from './robot_engineer';

export default defineCharacter({
  id: 'armored_engineer_bot',
  name: 'Armored Engineer Bot',
  faction: 'robots',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Wand', 'Spellbook_open', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: 'Throw',
      cast: 'Spellcast_Long',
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
    hue: null,
    accentHue: 281,
    tone: 0.82,
    gild: true,
    color: '#4f9a9c',
    height: 1.12,
    projectile: 'orb',
    feel: {
      weight: 1,
      impact: '#8eeaff',
      debris: 'tech',
    },
    figure: {
      build: { head: 0.52, legs: 1.85, torso: 1.15, arms: 1.2, bulk: 1.05, hips: 0.95, hunch: 0.25 },
      parts: { torso: 'Mage', arms: 'Skeleton_Mage', legs: 'Skeleton_Mage' },
      head: {
        shape: 'bot',
        skin: '#8a5034',
        ears: 'big',
        eyes: 'visor',
        eyeColor: '#7aff9a',
        headwear: 'antenna',
        headwearColor: '#9a7a3a',
      },
      garb: [
        { piece: 'apron', color: '#2a1e14' },
        { piece: 'plating', color: '#8a5034' },
        { piece: 'lantern', color: '#7aff9a' },
      ],
    },
  },
  stats: {
    maxHp: 1793, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 29, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 88, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 45, // mana at the start of a battle
  },
  abilities: {
    cast: robotEngineer.abilities.cast,
    passive: {
      id: 'mystic',
      name: 'Mystic',
      role: 'Support caster: sturdier, heals the weakest ally whenever it casts.',
      description: 'Whenever it casts, heals the weakest ally for {0.0.0}.',
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: {
                kind: 'lowest',
                team: 'allies',
                by: 'hpPct',
              },
              effects: [
                {
                  type: 'heal',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 8,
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
  upgrade: ['engineer_bot_omega', 'titanium_engineer_bot'],
  stars: 3,
  rarity: 'rare',
});
