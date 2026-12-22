import { defineCharacter } from '../define';

/** The Barrow Host (spec 0050): a hooded skeleton archer whose marked victims rise. */
export default defineCharacter({
  id: 'bone_archer',
  name: 'Bone Archer',
  faction: 'barrow',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 2,
  unlocked: true,
  looks: {
    body: 'Skeleton_Rogue',
    props: ['Bow', 'Skeleton_Rogue_Hood'],
    clips: {
      idle: 'Idle_B',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
      hit: 'Hit_A',
      hitHeavy: 'Hit_B',
      guard: 'Block_Hit',
      death: 'Death_C_Skeletons',
      deathForward: 'Death_B',
      dodge: 'Dodge_Left',
      dodgeRight: 'Dodge_Right',
      dodgeBack: 'Dodge_Backward',
      victory: 'Cheer',
    },
    hue: 95,
    accentHue: 140,
    tone: 0.6,
    gild: false,
    color: '#b9c7a0',
    height: 0.98,
    projectile: 'bolt',
    feel: { weight: 0.9, impact: '#d8e2c4', debris: 'holy' },
    figure: {
      build: { head: 0.55, legs: 2.0, torso: 1.1, arms: 1.0, bulk: 0.85, hips: 1, hunch: 0.1 },
      head: 'own',
      garb: [
        { piece: 'quiver', color: '#3e3a2e' },
        { piece: 'sash', color: '#5a6a48' },
      ],
    },
  },
  stats: {
    maxHp: 440, // health
    armor: 8, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 40, // per basic attack
    attackSpeed: 0.85, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'volley_of_bones',
      name: 'Volley of Bones',
      description:
        'Shoots the {0.target.max} nearest enemies for [dmg:{0.1} damage] each. Any (not summoned) that die within [time:{0.0}s] rise as his skeleton archers. Only {maxRisen} can live at once.',
      // The limit is Grave Mark's; this repeats it so the text can name it.
      maxRisen: 1,
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 8, team: 'enemies', max: 3 },
          effects: [
            // The mark first, so those the shot kills can rise too.
            { type: 'buff', buff: { id: 'grave_mark', durationSec: 4, stacking: 'refresh' } },
            { type: 'damage', damageType: 'physical', amount: { flat: 70 } },
          ],
        },
      ],
    },
    passive: {
      id: 'grave_mark',
      name: 'Grave Mark',
      role: 'Every enemy he marks is a skeleton waiting to happen.',
      description:
        'His attacks mark enemies for [time:{0.0.0}s]. A marked enemy (not a summoned one) that dies rises as his skeleton archer. He can have {graveMark.maxRisen} alive at once.',
      graveMark: { unit: 'risen_archer', maxRisen: 1 },
      triggers: [
        {
          trigger: 'onAttackHit',
          steps: [
            {
              target: { kind: 'eventTarget' },
              effects: [{ type: 'buff', buff: { id: 'grave_mark', durationSec: 4, stacking: 'refresh' } }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['deadeye'],
  stars: 1,
  rarity: 'rare',
});
