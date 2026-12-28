import { defineCharacter } from '../define';

/** The Hoard Keeper evolved (spec 0122): a deeper hoard. */
export default defineCharacter({
  id: 'gold_warden',
  name: 'Gold Warden',
  faction: 'cult',
  class: 'herald',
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
    maxHp: 2660,
    armor: 22,
    magicResist: 32,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 136,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 70,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'tribute_gold_warden',
      name: 'Tribute',
      description:
        'Hits the enemy with the most mana for [magic:{0.0}]. Up to {0.1.amount} of its mana goes to the egg or dragon, plus a [time:{0.1.shieldSec}s] [shield:shield of {0.1.shieldEach} per mana].',
      steps: [
        {
          target: { kind: 'mostMana', team: 'enemies' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 170 } }, damageType: 'magic' },
            { type: 'drainMana', amount: 30, feed: true, shieldEach: 6, shieldSec: 5 },
          ],
        },
      ],
    },
    passive: {
      id: 'dragons_hoard',
      name: "Dragon's Hoard",
      role: 'Shares the mana, gilds the dragon.',
      description:
        'Each of his casts gives {0.0.0} mana to the ally with the most. A dragon that hatches while he lives gets [buff:{hoard.pct}% more health and attack damage].',
      hoard: { pct: 25 },
      triggers: [
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'mostMana', team: 'allies' },
              effects: [{ type: 'gainMana', amount: { flat: 10 } }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['treasurer'],
  stars: 2,
  rarity: 'unique',
});
