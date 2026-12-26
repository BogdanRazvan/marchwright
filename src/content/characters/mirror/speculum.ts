import { defineCharacter } from '../define';

/** The top of the Glass Novice line (spec 0123): a walking mirror; his ward reaches further. */
export default defineCharacter({
  id: 'speculum',
  name: 'Speculum',
  faction: 'mirror',
  class: 'vanguard',
  styles: ['tank'],
  pool: 'player',
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Round_Shield', 'Knight_Cape'],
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
    hue: 204,
    accentHue: 40,
    tone: 0.72,
    gild: true,
    color: '#7fa3bd',
    height: 1.1,
    projectile: null,
    feel: {
      weight: 1.3,
      impact: '#cfe4f5',
      debris: 'arcane',
    },
    figure: {
      build: {
        head: 0.5,
        legs: 1.78,
        torso: 1.42,
        arms: 1.22,
        bulk: 1.3,
        hips: 1.12,
        hunch: 0.1,
      },
      head: {
        shape: 'dome',
        skin: '#e0c0a0',
        nose: 'none',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'visor',
        eyeColor: '#cfe4f5',
        mask: 'grille',
        maskColor: '#cfe4f5',
        headwear: 'greathelm',
        headwearColor: '#e8eef2',
      },
      garb: [
        {
          piece: 'tabard',
          color: '#cfe4f5',
        },
        {
          piece: 'belt',
          color: '#3a4a58',
        },
        {
          piece: 'spikedPauldrons',
          color: '#e8eef2',
        },
        {
          piece: 'shoulderCape',
          color: '#7fa3bd',
        },
      ],
    },
  },
  stats: {
    maxHp: 2270,
    armor: 44,
    magicResist: 40,
    moveSpeed: 1.6,
    turnSpeed: 480,
    attackDamage: 170,
    attackSpeed: 0.75,
    range: 1,
    maxMana: 80,
    startingMana: 30,
  },
  abilities: {
    cast: {
      id: 'silver_ward_speculum',
      name: 'Silver Ward',
      description:
        'He and allies within {0.target.radius} cells each get [buff:{0.0.charges} mirror], which sends back the next enemy skill to hurt them. He gets a [shield:shield worth {1.0}] for [time:{1.0.durationSec}s].',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'allies', includeCenter: true },
          effects: [{ type: 'mirror', charges: 1 }],
        },
        {
          target: { kind: 'self' },
          effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 10 } }, durationSec: 4 }],
        },
      ],
    },
    passive: {
      id: 'polished_plate',
      name: 'Polished Plate',
      role: 'Arrows bounce off him.',
      description:
        'Ranged attacks on him send [dmg:{0.0.0.amount.pct.value}%] back. Mirrors he gave, when used, [shield:shield the holder for {1.0.0.amount.pct.value}% of his max HP] and deal [magic:{1.1.0.amount.pct.value}% of the skill] around the caster.',
      triggers: [
        {
          trigger: 'onDamaged',
          damageFrom: 'attack',
          fromRanged: true,
          steps: [
            {
              target: { kind: 'eventSource' },
              effects: [
                { type: 'damage', damageType: 'physical', amount: { pct: { of: 'eventDamage', value: 70 } } },
              ],
            },
          ],
        },
        {
          trigger: 'onGiftReflect',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 5 } }, durationSec: 4 }],
            },
            {
              target: { kind: 'area', center: 'eventSource', radius: 1, team: 'enemies' },
              effects: [
                { type: 'damage', damageType: 'magic', amount: { pct: { of: 'eventDamage', value: 35 } } },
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
