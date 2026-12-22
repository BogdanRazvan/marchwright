import { defineCharacter } from '../define';

/** Thornweaver at three stars: the roots take everyone beside the target too. */
export default defineCharacter({
  id: 'thornking',
  name: 'Thornking',
  faction: 'elves',
  class: 'mystic',
  styles: ['disabler', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    // A grey beard, a tall crown of gold thorns, a moss green robe with a cape and a staff.
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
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
    hue: 120,
    accentHue: 95,
    tone: 0.9,
    gild: true,
    color: '#7fbf3f',
    height: 1.1,
    projectile: 'orb',
    feel: { weight: 0.8, impact: '#b8e878', debris: 'nature' },
    figure: {
      build: { head: 0.5, legs: 2.25, torso: 1.35, arms: 1.15, bulk: 0.95, hips: 0.9, hunch: 0.05 },
      head: {
        shape: 'gaunt',
        skin: '#d8b48e',
        nose: 'long',
        jaw: 'pointed',
        eyes: 'glow',
        ears: 'pointed',
        hair: 'long',
        hairColor: '#c8c0b4',
        beard: 'long',
        headwear: 'crown',
        headwearColor: '#e0b050',
      },
      garb: [
        { piece: 'robe', color: '#1f4428' },
        { piece: 'collar', color: '#e0b050' },
        { piece: 'shoulderCape', color: '#62a548' },
      ],
    },
  },
  stats: {
    maxHp: 1717, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 34, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 112, // per basic attack: most of his damage is the poison
    attackSpeed: 0.85, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 60, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'strangleroot_king',
      name: 'Strangleroot',
      description:
        '[stun:Entangles his target and enemies next to it for {0.0}s]: they cannot move. Each gets [poison:{0.2.stacks} poison stacks] of {0.2} damage a second for [time:{0.2.durationSec}s].',
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies' },
          effects: [
            { type: 'root', durationSec: 2.5 },
            // The mark the thorns look for, as long as the root.
            { type: 'buff', buff: { id: 'entangled', durationSec: 2.5, stacking: 'refresh' } },
            { type: 'ailment', element: 'poison', dps: { flat: 45 }, stacks: 3 },
          ],
        },
      ],
    },
    passive: {
      id: 'crown_of_thorns',
      name: 'Crown of Thorns',
      role: 'What dies in the roots feeds them.',
      description:
        'Attacks add [poison:{0.0.0.stacks} poison] ({0.0.0} damage/s), {1.0.0.stacks} more if the enemy is entangled. When an entangled enemy dies, its [stun:roots] and [poison:poison] jump to the nearest enemy.',
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'ailment', element: 'poison', dps: { flat: 45 }, stacks: 1 }],
            },
          ],
        },
        {
          trigger: 'onAttackHit',
          targetHas: 'entangled',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'ailment', element: 'poison', dps: { flat: 45 }, stacks: 2 }],
            },
          ],
        },
        {
          trigger: 'onEnemyDeath',
          targetHas: 'entangled',
          steps: [
            {
              target: { kind: 'nearestTo', origin: 'eventTarget', team: 'enemies', count: 1 },
              effects: [
                { type: 'root', durationSec: 2.5 },
                { type: 'buff', buff: { id: 'entangled', durationSec: 2.5, stacking: 'refresh' } },
                { type: 'passPile', element: 'poison' },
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
  rarity: 'rare',
});
