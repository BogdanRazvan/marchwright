import { defineCharacter } from '../define';

/** The top of the Hoard Keeper line (spec 0122): a hoard fit for a great dragon. */
export default defineCharacter({
  id: 'treasurer',
  name: 'Treasurer',
  faction: 'cult',
  class: 'herald',
  styles: ['support'],
  pool: 'player',
  cost: 16,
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
    hue: 46,
    accentHue: 40,
    tone: 0.72,
    gild: true,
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
        head: 0.53,
        legs: 1.8,
        torso: 1.3,
        arms: 1.05,
        bulk: 1.3,
        hips: 1.2,
        hunch: 0.2,
      },
      head: {
        shape: 'broad',
        skin: '#dcb490',
        nose: 'broad',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'lens',
        eyeColor: '#ffe080',
        hair: 'long',
        hairColor: '#e6e0d4',
        beard: 'full',
        headwear: 'mitre',
        headwearColor: '#d2a43a',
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
        {
          piece: 'mantle',
          color: '#a8321f',
        },
      ],
    },
  },
  stats: {
    maxHp: 5160,
    armor: 26,
    magicResist: 38,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 284,
    attackSpeed: 0.75,
    range: 3,
    maxMana: 70,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'tribute_treasurer',
      name: 'Tribute',
      description:
        'Hits the enemy with the most mana for [magic:{0.0}]. Up to {0.1.amount} of its mana goes to the egg or dragon, plus a [time:{0.1.shieldSec}s] [shield:shield of {0.1.shieldEach} per mana].',
      steps: [
        {
          target: { kind: 'mostMana', team: 'enemies' },
          effects: [
            { type: 'damage', amount: { pct: { of: 'selfAttackDamage', value: 175 } }, damageType: 'magic' },
            { type: 'drainMana', amount: 40, feed: true, shieldEach: 12, shieldSec: 5 },
          ],
        },
      ],
    },
    passive: {
      id: 'dragons_hoard',
      name: "Dragon's Hoard",
      role: 'Shares the mana, gilds the dragon.',
      description:
        'Casts give the ally with most mana {1.0.0} more. The dragon hatches with [buff:{hoard.pct}% more health and attack damage]. A broken egg gives cultists {0.0.0.pct}% of its mana.',
      hoard: { pct: 40 },
      triggers: [
        {
          trigger: 'onAllyDeath',
          allyEgg: true,
          steps: [
            {
              target: { kind: 'all', team: 'allies', faction: 'cult' },
              effects: [{ type: 'inheritMana', pct: 40 }],
            },
          ],
        },
        {
          trigger: 'onCast',
          steps: [
            {
              target: { kind: 'mostMana', team: 'allies' },
              effects: [{ type: 'gainMana', amount: { flat: 12 } }],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'unique',
});
