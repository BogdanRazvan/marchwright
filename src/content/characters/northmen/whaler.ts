import { defineCharacter } from '../define';
import { bleed } from '../../elements';

/** Northmen (spec 0039): the Harpooner evolved. */
export default defineCharacter({
  id: 'whaler',
  name: 'Whaler',
  faction: 'northmen',
  class: 'marksman',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // An iron cap, a walrus-tusk necklace, a coil of rope over a grey seal pelt and a harpoon.
    body: 'Barbarian',
    props: ['Spear', 'Barbarian_Cape'],
    clips: {
      idle: '2H_Melee_Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: '1H_Ranged_Shoot',
      attack3: '2H_Melee_Attack_Stab',
      cast: 'Throw',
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
    hue: 200,
    accentHue: 205,
    tone: 0.6,
    gild: false,
    color: '#4a7a9a',
    height: 1.1,
    projectile: 'harpoon',
    feel: {
      weight: 1.15,
      impact: '#cdeeff',
      debris: 'holy',
    },
    figure: {
      build: { head: 0.5, legs: 2.0, torso: 1.4, arms: 1.25, bulk: 1.2, hips: 1.05, hunch: 0.05 },
      head: {
        shape: 'square',
        skin: '#d4a888',
        nose: 'broad',
        brow: 0.7,
        jaw: 'strong',
        eyes: 'slits',
        hair: 'short',
        hairColor: '#2a2420',
        beard: 'full',
        headwear: 'skullcap',
        headwearColor: '#5a5a5a',
      },
      garb: [
        { piece: 'mantle', color: '#5e6a70' },
        { piece: 'beads', color: '#e8e0cc' },
        { piece: 'bandolier', color: '#a08a5a' },
        { piece: 'bracers', color: '#3a2a1e' },
      ],
    },
  },
  stats: {
    maxHp: 1500, // health
    armor: 26, // reduces physical damage (basic attacks, bleed)
    magicResist: 18, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 120, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'harpoon_whaler',
      name: 'Harpoon',
      description:
        'Farthest enemy: [dmg:{0.0} damage], [dmg:bleed {0.1} per cell] for [time:{0.1.durationSec}s], dragged {0.2} cells closer.',
      headline: 'Pull the farthest',
      steps: [
        {
          target: { kind: 'farthest', team: 'enemies' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 260, ap: true } },
            bleed(55, 4),
            { type: 'pull', cells: 3 },
          ],
        },
      ],
    },
    passive: {
      id: 'barbed',
      name: 'Barbed',
      role: 'Tears open what is already bleeding.',
      description: 'Attacks on a bleeding enemy: [dmg:+{0.0.0} damage].',
      headline: 'Bonus on bleeding',
      triggers: [
        {
          trigger: 'onAttackHit',
          targetHas: 'bleed',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [
                {
                  type: 'damage',
                  damageType: 'physical',
                  amount: { pct: { of: 'selfAttackDamage', value: 40 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['sea_wolf_jarl'],
  stars: 2,
  rarity: 'rare',
});
