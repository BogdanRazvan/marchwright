import { defineCharacter } from '../define';

/** Tinkerer at three stars: a tall hat with a cog on it, and turrets two at a time (spec 0112) */
export default defineCharacter({
  id: 'grand_artificer',
  name: 'Grand Artificer',
  faction: 'dwarves',
  class: 'mystic',
  styles: ['summoner', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Mage_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: '1H_Melee_Attack_Chop',
      attack3: 'Spellcast_Shoot',
      cast: 'Use_Item',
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
    hue: 40,
    accentHue: null,
    tone: 1,
    gild: true,
    color: '#c9853e',
    height: 0.86,
    projectile: 'cog',
    feel: { weight: 1.1, impact: '#ffb060', debris: 'holy' },
    figure: {
      build: { head: 0.58, legs: 1.35, torso: 1.05, arms: 1, bulk: 1.15, hips: 1.1, hunch: 0.05 },
      head: {
        shape: 'round',
        skin: '#e0b090',
        nose: 'hook',
        brow: 0.6,
        eyes: 'lens',
        eyeColor: '#ffd08a',
        hair: 'long',
        hairColor: '#b8b0a8',
        beard: 'long',
        headwear: 'widebrim',
        headwearColor: '#3a2618',
      },
      garb: [
        { piece: 'pauldrons', color: '#c9853e' },
        { piece: 'satchel', color: '#4a2e1e' },
        { piece: 'rivets', color: '#c9853e' },
      ],
    },
  },
  stats: {
    maxHp: 3160, // health
    armor: 25, // reduces physical damage (basic attacks, bleed)
    magicResist: 26, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 198, // per basic attack
    attackSpeed: 0.75, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 45, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'clockwork_grand',
      name: 'Clockwork Battery',
      description:
        'Builds {0.0} turrets, but never has more than {0.0.max}. With {0.0.max} standing, he [heal:repairs them to full] instead. Then every turret of his shoots at once.',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'summon',
              unit: 'grand_turret',
              count: 2,
              max: 3,
              full: [{ type: 'heal', amount: { pct: { of: 'targetMaxHp', value: 100 } } }],
            },
            { type: 'volleyAlong', summons: true },
          ],
        },
      ],
    },
    passive: {
      id: 'spare_parts',
      name: 'Spare Parts',
      role: 'Builds machines to fight and to be shot at.',
      description:
        'When one of his turrets is destroyed, he gains [buff:{0.0.0} mana] and it bursts for [dmg:{0.1.0} damage] to enemies next to it.',
      triggers: [
        {
          trigger: 'onSummonDeath',
          steps: [
            { target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 20 } }] },
            {
              target: { kind: 'area', center: 'eventTarget', radius: 1, team: 'enemies' },
              effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 220 } }],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'rare',
  lineEnds: true,
});
