import { defineCharacter } from '../define';
import rangerDruid from './ranger_druid';

export default defineCharacter({
  id: 'elder_thorn_druid',
  name: 'Elder Thorn Druid',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Wand', 'Spellbook_open', 'Mage_Cape'],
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
    hue: 148,
    accentHue: 280,
    tone: 0.82,
    gild: true,
    color: '#4f8a3c',
    height: 1.12,
    projectile: 'orb',
    feel: {
      weight: 1,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.5, legs: 1.95, torso: 1.2, arms: 1, bulk: 0.85, hips: 0.95, hunch: 0.35 },
      parts: { torso: 'Mage' },
      head: {
        shape: 'long',
        skin: '#a87a52',
        nose: 'long',
        brow: 0.6,
        eyes: 'dots',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#4a3a24',
        beard: 'long',
        mask: 'bone',
        maskColor: '#d6ccb4',
      },
      garb: [
        { piece: 'robe', color: '#1e2616' },
        { piece: 'chains', color: '#5a4a3a' },
        { piece: 'beads', color: '#d6ccb4' },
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
    maxMana: 60, // casts its ability when mana is full
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: rangerDruid.abilities.cast,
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
  upgrade: ['apex_thorn_druid', 'ancient_thorn_druid'],
  stars: 3,
  rarity: 'rare',
});
