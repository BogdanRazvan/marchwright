import { defineCharacter } from '../define';

/** Tinkerer at two stars: a flight cap, and machines that burst when they break (spec 0112) */
export default defineCharacter({
  id: 'machinist',
  name: 'Machinist',
  faction: 'dwarves',
  class: 'mystic',
  styles: ['summoner', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['1H_Wand', 'Rogue_Cape'],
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
    hue: 36,
    accentHue: null,
    tone: 0.9,
    gild: false,
    color: '#c9853e',
    height: 0.82,
    projectile: 'cog',
    feel: { weight: 1, impact: '#ffb060', debris: 'holy' },
    figure: {
      build: { head: 0.58, legs: 1.3, torso: 1, arms: 1, bulk: 1.05, hips: 1.05, hunch: 0.15 },
      head: {
        shape: 'broad',
        skin: '#c98e68',
        nose: 'broad',
        brow: 0.3,
        eyes: 'lens',
        eyeColor: '#ffd08a',
        beard: 'full',
        hairColor: '#b85a28',
        headwear: 'coif',
        headwearColor: '#5a3a24',
      },
      garb: [
        { piece: 'satchel', color: '#4a2e1e' },
        { piece: 'rivets', color: '#c9853e' },
        { piece: 'belt', color: '#8a5324' },
      ],
    },
  },
  stats: {
    maxHp: 1850, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 20, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second
    attackDamage: 118, // per basic attack
    attackSpeed: 0.72, // attacks per second
    range: 3, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 40, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'clockwork_repeater',
      name: 'Repeater Turret',
      description:
        'Builds a small turret that fires fast and breaks easily, at most {0.0.max} at once. With {0.0.max} standing, [heal:repairs] them instead.',
      headline: 'Builds a repeater',
      steps: [
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'summon',
              unit: 'repeater_turret',
              count: 1,
              max: 2,
              full: [{ type: 'heal', amount: { pct: { of: 'targetMaxHp', value: 100 } } }],
            },
          ],
        },
      ],
    },
    passive: {
      id: 'spare_parts',
      name: 'Spare Parts',
      role: 'Builds machines to fight and to be shot at.',
      description:
        'When one of his machines breaks he gains [buff:{0.0.0} mana], and it bursts: [dmg:{0.1.0} damage] to enemies beside it.',
      headline: 'Broken machines burst',
      triggers: [
        {
          trigger: 'onSummonDeath',
          steps: [
            { target: { kind: 'self' }, effects: [{ type: 'gainMana', amount: { flat: 20 } }] },
            {
              target: { kind: 'area', center: 'eventTarget', radius: 1, team: 'enemies' },
              effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 140 } }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['grand_artificer'],
  stars: 2,
  rarity: 'rare',
});
