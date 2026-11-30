import { defineCharacter } from '../define';

/** Templar rework (spec 0004). */
export default defineCharacter({
  id: 'longbowmen',
  name: 'Longbowmen',
  faction: 'templars',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    // Leather armor, a hood and a tall war bow.
    body: 'Rogue_Hooded',
    props: ['Longbow', 'Rogue_Cape'],
    // The one-handed ranged clips hold the bow upright in front; the unarmed idle lets it hang.
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shooting',
      attack2: '1H_Ranged_Shoot',
      attack3: 'Spellcast_Shoot',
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
    hue: null,
    accentHue: null,
    tone: 1,
    gild: false,
    color: '#d8c98f',
    height: 1.05,
    projectile: 'bolt',
    feel: { weight: 0.85, impact: '#ffe08a', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.15, torso: 1.2, arms: 1.2, bulk: 0.9, hips: 0.85, hunch: 0.05 },
      head: {
        shape: 'long',
        skin: '#c48a6c',
        nose: 'hook',
        brow: 0.5,
        eyes: 'slits',
        hair: 'braid',
        hairColor: '#7a3a1a',
        beard: 'full',
        headwear: 'hood',
        headwearColor: '#3a4a2a',
      },
      garb: [
        { piece: 'quiver', color: '#3a2618' },
        { piece: 'belt', color: '#2a1e14' },
        { piece: 'bracers', color: '#3a2a1a' },
      ],
    },
  },
  stats: {
    maxHp: 800, // health
    armor: 12, // reduces physical damage (basic attacks, bleed)
    magicResist: 5, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 96, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 10, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'arrow_rain',
      name: 'Arrow Rain',
      description: 'Rains arrows on his target and everyone around it for {0.0} damage.',
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies' },
          effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 170, ap: true } }],
        },
      ],
    },
    passive: {
      id: 'long_draw',
      name: 'Long Draw',
      role: 'Picks off the back line from across the field; weak up close.',
      description:
        'Deals {stats.flat.damagePerCell}% more damage per cell between him and his target and shoots the farthest enemy he can reach, but a longbow is clumsy up close: {stats.flat.adjacentDamageBonus}% damage to an adjacent enemy.',
      stats: {
        flat: {
          damagePerCell: 5,
          adjacentDamageBonus: -50,
        },
      },
    },
  },
  upgrade: ['crossbowmen'],
  stars: 2,
  rarity: 'common',
  /** Attack priority. */
  targeting: 'farthestInReach',
});
