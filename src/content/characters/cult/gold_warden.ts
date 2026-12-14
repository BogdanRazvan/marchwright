import { defineCharacter } from '../define';

/** The Hoard Keeper evolved (spec 0122): a deeper hoard. */
export default defineCharacter({
  id: 'gold_warden',
  name: 'Gold Warden',
  faction: 'cult',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Mage_Cape'],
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
    hue: 45,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#a8321f',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#ffd27a',
      debris: 'holy',
    },
    figure: {
      build: {
        head: 0.54,
        legs: 1.78,
        torso: 1.25,
        arms: 1.02,
        bulk: 1.2,
        hips: 1.15,
        hunch: 0.18,
      },
      head: {
        shape: 'round',
        skin: '#e8c4a0',
        nose: 'broad',
        brow: 0.6,
        eyes: 'lens',
        eyeColor: '#d2a43a',
        hair: 'short',
        hairColor: '#c8c0b4',
        beard: 'goatee',
        headwear: 'turban',
        headwearColor: '#a8321f',
      },
      garb: [
        {
          piece: 'robe',
          color: '#4a4542',
        },
        {
          piece: 'vials',
          color: '#d2a43a',
        },
        {
          piece: 'chains',
          color: '#d2a43a',
        },
      ],
    },
  },
  stats: {
    maxHp: 2050,
    armor: 22,
    magicResist: 32,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 118,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'tribute_gold_warden',
      name: 'Tribute',
      headline: 'Takes their mana',
      description:
        'Tribute from the enemy with the most mana: [magic:{0.0}], and up to {0.1.amount} of its mana goes to the egg, or the dragon once hatched.',
      steps: [
        {
          target: {
            kind: 'mostMana',
            team: 'enemies',
          },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: {
                pct: {
                  of: 'selfAttackDamage',
                  value: 180,
                },
              },
            },
            {
              type: 'drainMana',
              amount: 30,
              feed: true,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'dragons_hoard',
      name: "Dragon's Hoard",
      role: 'Gilds the dragon.',
      headline: 'A richer dragon',
      description:
        'When the egg hatches, the dragon gets {hoard.pct}% more health and attack damage from his hoard.',
      hoard: {
        pct: 25,
      },
    },
  },
  upgrade: ['treasurer'],
  stars: 2,
  rarity: 'unique',
});
