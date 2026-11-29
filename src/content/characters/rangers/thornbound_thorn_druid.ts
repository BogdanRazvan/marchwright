import { defineCharacter } from '../define';
import rangerDruid from './ranger_druid';

export default defineCharacter({
  id: 'thornbound_thorn_druid',
  name: 'Thornbound Thorn Druid',
  faction: 'rangers',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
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
    hue: 74,
    accentHue: 280,
    tone: 0.82,
    gild: false,
    color: '#4f8a3c',
    height: 1.05,
    projectile: 'orb',
    feel: {
      weight: 0.85,
      impact: '#b8ec8a',
      debris: 'nature',
    },
    figure: {
      build: { head: 0.5, legs: 1.95, torso: 1.2, arms: 1, bulk: 0.9, hips: 0.95, hunch: 0.3 },
      parts: { torso: 'Mage' },
      head: {
        shape: 'long',
        skin: '#a87a52',
        nose: 'long',
        brow: 0.6,
        eyes: 'dots',
        ears: 'pointed',
        hair: 'wild',
        hairColor: '#4a3a24',
        beard: 'braided',
        headwear: 'hood',
        headwearColor: '#1e2616',
      },
      garb: [
        { piece: 'robe', color: '#1e2616' },
        { piece: 'lantern', color: '#a8ff7a' },
        { piece: 'belt', color: '#4a3624' },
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
  upgrade: ['wild_thorn_druid', 'elder_thorn_druid'],
  stars: 2,
  rarity: 'rare',
});
