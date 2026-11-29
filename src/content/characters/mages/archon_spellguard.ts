import { defineCharacter } from '../define';
import mageSpellguard from './mage_spellguard';

export default defineCharacter({
  id: 'archon_spellguard',
  name: 'Archon Spellguard',
  faction: 'mages',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 36,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Axe', 'Badge_Shield', 'Mage_Cape'],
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
    hue: 270,
    accentHue: 340,
    tone: 1.15,
    gild: true,
    color: '#8a5cc4',
    height: 1.2,
    projectile: null,
    feel: {
      weight: 1.45,
      impact: '#c7b2ff',
      debris: 'arcane',
    },
    figure: {
      build: { head: 0.5, legs: 2.05, torso: 1.35, arms: 1.1, bulk: 1.35, hips: 1.05, hunch: 0 },
      parts: { torso: 'Knight', legs: 'Knight' },
      head: {
        shape: 'broad',
        skin: '#a87a52',
        nose: 'broad',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'glow',
        hair: 'short',
        hairColor: '#2a2018',
        beard: 'mustache',
        headwear: 'kabuto',
        headwearColor: '#3a3448',
        eyeColor: '#b07aff',
      },
      garb: [
        { piece: 'spikedPauldrons', color: '#3a3448' },
        { piece: 'tabard', color: '#3a2448' },
        { piece: 'greaves', color: '#3a3448' },
        { piece: 'mantle', color: '#1a1c2e' },
      ],
    },
  },
  stats: {
    maxHp: 5560, // health
    armor: 92, // reduces physical damage (basic attacks, bleed)
    magicResist: 79, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 336, // degrees per second
    attackDamage: 243, // per basic attack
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
  upgrade: [],
  stars: 4,
  rarity: 'common',
});
