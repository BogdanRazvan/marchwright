import { defineCharacter } from '../define';
import mageFrostweaver from './mage_frostweaver';

export default defineCharacter({
  id: 'warded_frostweaver',
  name: 'Warded Frostweaver',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Skeleton_Mage',
    props: ['1H_Wand', 'Spellbook_open', 'Skeleton_Rogue_Cape'],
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
    hue: 222,
    accentHue: 90,
    tone: 1,
    gild: false,
    color: '#8a5cc4',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 0.85,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.52, legs: 2, torso: 1.2, arms: 1, bulk: 0.85, hips: 0.85, hunch: 0.12 },
      parts: { arms: 'Rogue' },
      head: {
        shape: 'round',
        skin: '#a9bccb',
        nose: 'small',
        brow: 0.4,
        eyes: 'dots',
        hair: 'braid',
        hairColor: '#e0e8f0',
        headwear: 'cowl',
        headwearColor: '#2a3a4a',
        mask: 'cloth',
        maskColor: '#9ab0c8',
      },
      garb: [
        { piece: 'robe', color: '#2a3a4a' },
        { piece: 'belt', color: '#1e2a36' },
      ],
    },
  },
  stats: {
    maxHp: 995, // health
    armor: 16, // reduces physical damage (basic attacks, bleed)
    magicResist: 24, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 49, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: mageFrostweaver.abilities.cast,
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
  upgrade: ['arcane_frostweaver', 'runebound_frostweaver'],
  stars: 2,
  rarity: 'rare',
});
