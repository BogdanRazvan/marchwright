import { defineCharacter } from '../define';

/** Swiftbow at two stars: the volley flies on through its target. */
export default defineCharacter({
  id: 'galebow',
  name: 'Galebow',
  faction: 'elves',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // A blond braid, a white feather in the circlet, linen and leaf green.
    body: 'Rogue',
    props: ['Bow', 'Rogue_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Shooting',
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
    hue: 105,
    accentHue: 85,
    tone: 1,
    gild: false,
    color: '#8fcf6a',
    height: 1.04,
    projectile: 'bolt',
    feel: { weight: 0.6, impact: '#d8f5b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.2, torso: 1.15, arms: 1.15, bulk: 0.85, hips: 0.8, hunch: 0 },
      head: {
        shape: 'long',
        skin: '#f0d2b4',
        nose: 'small',
        jaw: 'pointed',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'braid',
        hairColor: '#e8d8a0',
        headwear: 'feather',
        headwearColor: '#f2ead6',
      },
      garb: [
        { piece: 'sash', color: '#5f9a48' },
        { piece: 'bracers', color: '#e0b050' },
        { piece: 'scarf', color: '#f2ead6' },
      ],
    },
  },
  stats: {
    maxHp: 1020, // health
    armor: 14, // reduces physical damage (basic attacks, bleed)
    magicResist: 14, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.9, // cells per second
    turnSpeed: 720, // degrees per second (fast)
    attackDamage: 70, // per basic attack: small bites
    attackSpeed: 2, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 140, // casts its ability when mana is full: about 7 seconds at this speed
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'swift_volley_galebow',
      name: 'Four on the String',
      description:
        'Four extra arrows at once, each a [dmg:basic attack]. They fly on and hit the enemy behind too.',
      headline: 'Arrows fly through',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'extraAttack' },
            { type: 'extraAttack' },
            { type: 'extraAttack' },
            { type: 'extraAttack' },
          ],
        },
        {
          target: { kind: 'line', team: 'enemies', first: true, beyond: 8 },
          effects: [
            { type: 'extraAttack' },
            { type: 'extraAttack' },
            { type: 'extraAttack' },
            { type: 'extraAttack' },
          ],
        },
      ],
    },
    passive: {
      id: 'hunting_rhythm_galebow',
      name: 'Hunting Rhythm',
      role: 'Shoots faster and faster at one prey.',
      description:
        'Each attack in a row on one enemy: [buff:+{stats.flat.rampAttackSpeed}% attack speed], up to [buff:{stats.flat.rampCap}%].',
      headline: 'Faster each shot',
      stats: { flat: { rampAttackSpeed: 5, rampCap: 35 } },
    },
  },
  upgrade: ['stormbow'],
  stars: 2,
  rarity: 'common',
});
