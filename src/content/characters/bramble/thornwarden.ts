import { defineCharacter } from '../define';

/** Thornwarden, the Bramble Pact (spec 0128). */
export default defineCharacter({
  id: 'thornwarden',
  name: 'Thornwarden',
  faction: 'bramble',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Spike_Shield', 'Knight_Cape'],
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
    hue: 76,
    accentHue: 30,
    tone: 0.72,
    gild: true,
    color: '#5f7f3a',
    height: 0.95,
    projectile: null,
    feel: {
      weight: 1.2,
      impact: '#8fae5a',
      debris: 'nature',
    },
    figure: {
      build: {
        head: 0.58,
        legs: 1.81,
        torso: 1.24,
        arms: 1.09,
        bulk: 1.28,
        hips: 1.19,
        hunch: 0.07,
      },
      head: {
        shape: 'long',
        skin: '#f0d6c4',
        nose: 'hook',
        brow: 0.45,
        jaw: 'strong',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'short',
        hairColor: '#3a2a20',
        beard: 'braided',
        mask: 'bone',
        headwear: 'laurel',
        headwearColor: '#8a5a3a',
      },
      garb: [
        {
          piece: 'apron',
          color: '#6f7f4a',
        },
        {
          piece: 'satchel',
          color: '#8a5a3a',
        },
      ],
    },
  },
  stats: {
    maxHp: 3280,
    armor: 50,
    magicResist: 39,
    moveSpeed: 1.6,
    turnSpeed: 336,
    attackDamage: 205,
    attackSpeed: 0.74,
    range: 1,
    maxMana: 80,
    startingMana: 28,
  },
  abilities: {
    cast: {
      id: 'bramble_thorn_lash_3',
      name: 'Thorn Burst',
      description:
        'Bursts on enemies next to him for [dmg:{0.0}] plus [dmg:{0.1.amount.pct.value}%] of what his thorns dealt since his last cast, and roots them for [time:{0.2.durationSec}s].',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [
            {
              type: 'damage',
              amount: { pct: { of: 'selfAttackDamage', value: 100 } },
              damageType: 'physical',
            },
            { type: 'damage', amount: { pct: { of: 'stored', value: 100 } }, damageType: 'physical' },
            { type: 'root', durationSec: 1.2 },
          ],
        },
        { target: { kind: 'self' }, effects: [{ type: 'emptyStore' }] },
      ],
    },
    passive: {
      id: 'bramble_thorns',
      name: 'Thorned Hide',
      role: 'Punishes whoever strikes his hedge.',
      description:
        'When an enemy hits him or a Bramble ally next to him with a basic attack, it takes [dmg:{0.0.0.amount.pct.value}% of his attack damage] back.',
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          steps: [
            {
              target: { kind: 'eventSource' },
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 30 } },
                  damageType: 'physical',
                  store: true,
                },
              ],
            },
          ],
        },
        {
          trigger: 'onAllyAttacked',
          within: 1,
          allyFaction: 'bramble',
          steps: [
            {
              target: { kind: 'eventSource' },
              effects: [
                {
                  type: 'damage',
                  amount: { pct: { of: 'selfAttackDamage', value: 30 } },
                  damageType: 'physical',
                  store: true,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  lineEnds: true,
  stars: 3,
  rarity: 'common',
});
