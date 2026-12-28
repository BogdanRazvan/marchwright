import { defineCharacter } from '../define';

/** The Barrow Host (spec 0050): the Wraith Archer, gilded bones and a war bow, half shade. */
export default defineCharacter({
  id: 'wraith_archer',
  name: 'Wraith Archer',
  faction: 'barrow',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    body: 'Skeleton_Rogue',
    props: ['Longbow', 'Skeleton_Rogue_Hood', 'Skeleton_Rogue_Cape'],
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
    gild: true,
    color: '#c8d6aa',
    height: 1.06,
    projectile: 'bolt',
    feel: { weight: 0.9, impact: '#d8e2c4', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 2.1, torso: 1.2, arms: 1.1, bulk: 0.95, hips: 1, hunch: 0.05 },
      head: 'own',
      garb: [
        { piece: 'quiver', color: '#2e2a22' },
        { piece: 'mantle', color: '#26301f' },
        { piece: 'gorget', color: '#9aa98a' },
      ],
    },
  },
  stats: {
    maxHp: 3550, // health
    armor: 20, // reduces physical damage (basic attacks, bleed)
    magicResist: 26, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 299, // per basic attack
    attackSpeed: 0.9, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'volley_wraith',
      name: 'Volley of Bones',
      description:
        'Shoots the {0.target.max} nearest enemies with [dmg:his normal attack], marks them for [time:{0.0}s] and deals [poison:{0.2.perSec}] for [time:{0.2.durationSec}s]. His skeleton archers shoot along with him.',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 8, team: 'enemies', max: 3 },
          effects: [
            { type: 'buff', buff: { id: 'grave_mark', durationSec: 4, stacking: 'refresh' } },
            { type: 'extraAttack' },
            { type: 'ailment', element: 'poison', dps: { flat: 18 }, stacks: 3 },
          ],
        },
        { target: { kind: 'self' }, effects: [{ type: 'volleyAlong' }] },
      ],
    },
    passive: {
      id: 'grave_mark',
      name: 'Grave Mark',
      role: 'Every enemy he marks is a skeleton waiting to happen.',
      description:
        'His attacks mark enemies for [time:{0.0.0}s]. Marked ones (not summoned) that die rise as his archers (max {graveMark.maxRisen} summons at once). Their hits deal [poison:{graveMark.arrows.perSec}] for [time:{graveMark.arrows.durationSec}s].',
      graveMark: {
        unit: 'risen_archer',
        maxRisen: 3,
        hunt: true,
        arrows: { type: 'ailment', element: 'poison', dps: { flat: 18 } },
      },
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
  upgrade: [],
  /** Barrow Host lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'rare',
});
