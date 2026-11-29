import { defineCharacter } from '../define';
import mageSpellguard from './mage_spellguard';

export default defineCharacter({
  id: 'arcane_spellguard',
  name: 'Arcane Spellguard',
  faction: 'mages',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Skeleton_Minion',
    props: ['1H_Sword', 'Spike_Shield', 'Skeleton_Rogue_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
      cast: 'Block_Attack',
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
    accentHue: 337,
    tone: 0.82,
    gild: true,
    color: '#8a5cc4',
    height: 1.12,
    projectile: null,
    feel: {
      weight: 1.4,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.5, legs: 1.95, torso: 1.3, arms: 1.1, bulk: 1.3, hips: 1.05, hunch: 0 },
      parts: { torso: 'Knight', legs: 'Knight' },
      head: {
        shape: 'broad',
        skin: '#a87a52',
        nose: 'broad',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'short',
        hairColor: '#2a2018',
        beard: 'stubble',
        headwear: 'greathelm',
        headwearColor: '#5a5068',
      },
      garb: [
        { piece: 'pauldrons', color: '#5a5068' },
        { piece: 'tabard', color: '#1a1c2e' },
        { piece: 'greaves', color: '#5a5068' },
      ],
    },
  },
  stats: {
    maxHp: 2862, // health
    armor: 79, // reduces physical damage (basic attacks, bleed)
    magicResist: 68, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 125, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: mageSpellguard.abilities.cast,
    passive: {
      id: 'bastion',
      name: 'Bastion',
      role: 'Protector: heavy armor, shields the allies beside it.',
      description: 'Every {0.intervalSec}s, shields itself and adjacent allies for {0.0.0}.',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 5,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'allies',
              },
              effects: [
                {
                  type: 'shield',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 4.5,
                    },
                  },
                  durationSec: 3,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['archon_spellguard', 'eternal_spellguard'],
  stars: 3,
  rarity: 'common',
});
