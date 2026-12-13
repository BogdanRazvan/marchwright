import { defineCharacter } from '../define';

/** The Crow Witch at 3 stars (spec 0115): every enemy she kills sends a raven on at the next nearest. */
export default defineCharacter({
  id: 'raven_mother',
  name: 'Raven Mother',
  faction: 'coven',
  class: 'marksman',
  styles: ['dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: false,
  looks: {
    // A raven crown of black feathers, a long feather cape, bone darts on a belt.
    body: 'Rogue_Hooded',
    props: ['Knife', 'Rogue_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Throw',
      attack2: 'Spellcast_Shoot',
      attack3: 'Spellcast_Raise',
      cast: 'Spellcast_Raise',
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
    hue: 270,
    accentHue: 40,
    tone: 0.55,
    gild: true,
    color: '#6a3aa0',
    height: 1.0,
    projectile: 'bolt',
    feel: { weight: 0.55, impact: '#c8a4ee', debris: 'shadow' },
    figure: {
      build: { head: 0.48, legs: 2.2, torso: 1.15, arms: 1.1, bulk: 0.88, hips: 0.95, hunch: 0 },
      head: {
        shape: 'gaunt',
        skin: '#c89a74',
        nose: 'hook',
        eyes: 'glow',
        hair: 'long',
        hairColor: '#1e2032',
        mask: 'bone',
        maskColor: '#cfc2a0',
        headwear: 'crest',
        headwearColor: '#1e2032',
      },
      garb: [
        { piece: 'robe', color: '#26103e' },
        { piece: 'shoulderCape', color: '#1e2032' },
        { piece: 'belt', color: '#cfc2a0' },
        { piece: 'beads', color: '#cfc2a0' },
      ],
    },
  },
  stats: {
    maxHp: 2400, // health
    armor: 26, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.9, // cells per second
    turnSpeed: 624, // degrees per second
    attackDamage: 172, // per basic attack
    attackSpeed: 0.85, // attacks per second
    range: 4, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 15, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'scatter_crows_raven_mother',
      name: 'Scatter Crows',
      description:
        'Crows peck the {0.target.max} nearest enemies: [magic:{0.0}] each, {0.0.vsHexedMult}× on one already hexed.',
      headline: 'A murder of crows',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 12, team: 'enemies', max: 4 },
          effects: [
            {
              type: 'damage',
              damageType: 'magic',
              amount: { pct: { of: 'selfAttackDamage', value: 100 } },
              vsHexedMult: 1.6,
            },
          ],
        },
      ],
    },
    passive: {
      id: 'carrion_eye',
      name: 'Carrion Eye',
      role: 'A marksman whose darts grow deadlier on the cursed. Kills send ravens on.',
      description:
        'Her attacks deal [dmg:{stats.flat.perHexStackPct}% more] for each [hex:hex stack] on the target. Each enemy she kills sends a raven at the next nearest: [magic:{triggers.0.steps.0.effects.0}].',
      headline: 'Eyes on the cursed',
      stats: { flat: { perHexStackPct: 4 } },
      triggers: [
        {
          trigger: 'onKill',
          steps: [
            {
              target: { kind: 'nearestTo', origin: 'eventTarget', team: 'enemies', count: 1 },
              effects: [
                {
                  type: 'damage',
                  damageType: 'magic',
                  amount: { pct: { of: 'selfAttackDamage', value: 100 } },
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: [],
  stars: 3,
  rarity: 'common',
  lineEnds: true,
});
