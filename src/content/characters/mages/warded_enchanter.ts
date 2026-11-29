import { defineCharacter } from '../define';
import mageEnchanter from './mage_enchanter';

export default defineCharacter({
  id: 'warded_enchanter',
  name: 'Warded Enchanter',
  faction: 'mages',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Spellbook', 'Rogue_Cape'],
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
    hue: 318,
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
      build: { head: 0.5, legs: 2.15, torso: 1.25, arms: 0.95, bulk: 0.78, hips: 0.8, hunch: 0 },
      parts: { torso: 'Mage' },
      head: {
        shape: 'long',
        skin: '#b48c64',
        nose: 'long',
        brow: 0.3,
        eyes: 'slits',
        hair: 'bun',
        hairColor: '#1a1018',
        ears: 'pointed',
        mask: 'veil',
        maskColor: '#1a1c2e',
      },
      garb: [
        { piece: 'robe', color: '#1a1c2e' },
        { piece: 'collar', color: '#5a1e4a' },
        { piece: 'vials', color: '#ff7ad8' },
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
    cast: mageEnchanter.abilities.cast,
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
  upgrade: ['arcane_enchanter', 'runebound_enchanter'],
  stars: 2,
  rarity: 'rare',
});
