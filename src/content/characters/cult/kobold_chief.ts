import { defineCharacter } from '../define';

/** The Kobold Digger evolved (spec 0122): a bigger crew. */
export default defineCharacter({
  id: 'kobold_chief',
  name: 'Kobold Chief',
  faction: 'cult',
  class: 'mystic',
  styles: ['summoner'],
  pool: 'player',
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Rogue_Hooded',
    props: ['2H_Staff', 'Rogue_Cape'],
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
    hue: 38,
    accentHue: 40,
    tone: 0.72,
    gild: false,
    color: '#a8321f',
    height: 1.0,
    projectile: 'orb',
    feel: {
      weight: 1.0,
      impact: '#d2a43a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.64,
        legs: 1.45,
        torso: 1.1,
        arms: 1.08,
        bulk: 0.9,
        hips: 0.92,
        hunch: 0.38,
      },
      head: {
        shape: 'long',
        skin: '#b0703a',
        nose: 'snout',
        brow: 0.8,
        jaw: 'pointed',
        eyes: 'slits',
        eyeColor: '#f0c040',
        ears: 'big',
        hair: 'bald',
        headwear: 'feather',
        headwearColor: '#a8321f',
      },
      garb: [
        {
          piece: 'satchel',
          color: '#7a4e30',
        },
        {
          piece: 'belt',
          color: '#4a4542',
        },
        {
          piece: 'collar',
          color: '#d2a43a',
        },
      ],
    },
  },
  stats: {
    maxHp: 1840,
    armor: 18,
    magicResist: 26,
    moveSpeed: 1.8,
    turnSpeed: 480,
    attackDamage: 103,
    attackSpeed: 0.72,
    range: 3,
    maxMana: 80,
    startingMana: 20,
  },
  abilities: {
    cast: {
      id: 'dig_up_kobold_chief',
      name: 'Dig Up',
      description:
        'Digs up {0.0.count} kobolds around the farthest enemy (max {0.0.max} summons at once). Their hits feed the egg or dragon. Those from Tunnel Crew count too.',
      steps: [
        {
          target: { kind: 'farthest', team: 'enemies' },
          effects: [{ type: 'summon', unit: 'kobold', count: 2, max: 3, full: [], round: true }],
        },
      ],
    },
    passive: {
      id: 'tunnel_crew',
      name: 'Tunnel Crew',
      role: 'Never digs alone.',
      description:
        'Starts each fight with {0.0.0.count} kobold, whose hits feed the egg or dragon. A kobold that comes up takes {1.0.0.amount} mana from the enemy nearest it for them.',
      triggers: [
        {
          trigger: 'onBattleStart',
          steps: [
            { target: { kind: 'self' }, effects: [{ type: 'summon', unit: 'kobold', count: 1, max: 1 }] },
          ],
        },
        {
          trigger: 'onSummoned',
          steps: [
            {
              target: { kind: 'nearestTo', origin: 'eventTarget', team: 'enemies', count: 1 },
              effects: [{ type: 'drainMana', amount: 10, feed: true }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['kobold_king'],
  stars: 2,
  rarity: 'rare',
});
