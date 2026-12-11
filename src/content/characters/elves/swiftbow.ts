import { defineCharacter } from '../define';

/** The Elves' first line: an archer who shoots far faster than anyone else, in small bites. */
export default defineCharacter({
  id: 'swiftbow',
  name: 'Swiftbow',
  faction: 'elves',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 1,
  // Kept out of runs until the line can evolve: three that merge into nothing cost the sim's bot 9 points
  // of win rate (2026-12-10). The testing area and the Library still have it.
  unlocked: false,
  looks: {
    // Pale hair under a leaf green circlet, pointed ears, a light bow.
    body: 'Rogue',
    props: ['Bow'],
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
    tone: 0.9,
    gild: false,
    color: '#8fcf6a',
    height: 1,
    projectile: 'bolt',
    feel: { weight: 0.6, impact: '#d8f5b0', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.2, torso: 1.1, arms: 1.15, bulk: 0.8, hips: 0.8, hunch: 0 },
      head: {
        shape: 'long',
        skin: '#f0d2b4',
        nose: 'small',
        jaw: 'pointed',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'long',
        hairColor: '#e8d8a0',
        headwear: 'circlet',
        headwearColor: '#5f9a48',
      },
      garb: [
        { piece: 'sash', color: '#5f9a48' },
        { piece: 'bracers', color: '#6a4a2e' },
      ],
    },
  },
  stats: {
    maxHp: 510, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.9, // cells per second
    turnSpeed: 720, // degrees per second (fast)
    attackDamage: 28, // per basic attack: small bites
    // With the passive's full ramp this reaches about 2.7. A ranged shot holds the archer 0.5s (config
    // rangedWindupSec + attackRecoverSec), so past about 2.78 more attack speed does nothing.
    attackSpeed: 2, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 140, // casts its ability when mana is full: about 7 seconds at this speed
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'swift_volley',
      name: 'Four on the String',
      description: 'Four extra arrows at once, each hitting as a [dmg:basic attack].',
      headline: 'Arrow burst',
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
      ],
    },
    passive: {
      id: 'hunting_rhythm',
      name: 'Hunting Rhythm',
      role: 'Shoots faster and faster at one prey.',
      description:
        'Each attack in a row on one enemy: [buff:+{stats.flat.rampAttackSpeed}% attack speed], up to [buff:{stats.flat.rampCap}%].',
      headline: 'Faster each shot',
      stats: { flat: { rampAttackSpeed: 5, rampCap: 35 } },
    },
  },
  upgrade: [],
  // The line's 2 and 3 star units are not made yet.
  lineEnds: true,
  stars: 1,
  rarity: 'common',
});
