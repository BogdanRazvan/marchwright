import { defineCharacter } from '../define';

/** The Dragon Cult's unique (spec 0122): takes tribute, gilds the dragon. */
export default defineCharacter({
  id: 'hoard_keeper',
  name: 'Hoard Keeper',
  faction: 'cult',
  class: 'mystic',
  styles: ['support'],
  pool: 'player',
  cost: 3,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand'],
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
    hue: 44,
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
        head: 0.55,
        legs: 1.75,
        torso: 1.2,
        arms: 1.0,
        bulk: 1.15,
        hips: 1.1,
        hunch: 0.15,
      },
      head: {
        shape: 'round',
        skin: '#e8c4a0',
        nose: 'broad',
        brow: 0.4,
        eyes: 'lens',
        eyeColor: '#d2a43a',
        hair: 'short',
        hairColor: '#8a8278',
        beard: 'mustache',
        headwear: 'skullcap',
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
      ],
    },
  },
  stats: {
    maxHp: 1041,
    armor: 16,
    magicResist: 26,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 65,
    attackSpeed: 0.7,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'tribute',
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
              amount: 20,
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
        pct: 15,
      },
    },
  },
  upgrade: ['gold_warden'],
  stars: 1,
  rarity: 'unique',
});
