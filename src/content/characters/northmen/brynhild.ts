import { defineCharacter } from '../define';

/** The Northmen valkyrie line (spec 0044): Brynhild, the valkyrie queen, crowned, wings spread, silver haired. */
export default defineCharacter({
  id: 'brynhild',
  name: 'Brynhild',
  faction: 'northmen',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 20,
  unlocked: true,
  looks: {
    // The valkyrie queen: crowned winged helm, white wings, frost lit spear.
    body: 'Barbarian',
    props: ['Spear', 'Barbarian_Round_Shield', 'Barbarian_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Stab',
      attack2: '1H_Melee_Attack_Chop',
      attack3: '1H_Melee_Attack_Slice_Horizontal',
      cast: 'Block',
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
    gild: true,
    color: '#d8e4ee',
    height: 1.08,
    projectile: null,
    feel: { weight: 1.2, impact: '#e8f4ff', debris: 'holy' },
    figure: {
      build: { head: 0.5, legs: 2.1, torso: 1.25, arms: 1.1, bulk: 1.0, hips: 1.0, hunch: 0 },
      head: {
        shape: 'square',
        skin: '#ecc8aa',
        nose: 'long',
        brow: 0.45,
        jaw: 'strong',
        eyes: 'glow',
        hair: 'mane',
        hairColor: '#d8dde2',
        headwear: 'crown',
        headwearColor: '#e2c26a',
      },
      garb: [
        { piece: 'spikedPauldrons', color: '#6a7078' },
        { piece: 'mantle', color: '#f2f6f8' },
        { piece: 'gorget', color: '#c9a44a' },
      ],
    },
  },
  stats: {
    maxHp: 6200, // health
    armor: 95, // reduces physical damage (basic attacks, bleed)
    magicResist: 70, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 624, // degrees per second (fast)
    attackDamage: 260, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'winged_descent_queen',
      name: 'Winged Descent',
      description:
        'She leaps beside the ally with the lowest health share and shields it for {0.1} ({0.1.durationSec}s); the enemies next to it are stunned for {1.0}s and chilled for {1.1.durationSec}s ({1.1} frost damage a second, slower). With no ally hurt, the shield is hers.',
      steps: [
        {
          // The ally in most danger; nobody hurt: herself (no leap, the shield is hers).
          target: {
            kind: 'lowest',
            team: 'allies',
            by: 'hpPct',
            includeSelf: false,
            hurtOnly: true,
            fallbackSelf: true,
          },
          effects: [{ type: 'leap' }, { type: 'shield', amount: { flat: 1000, ap: true }, durationSec: 4 }],
        },
        {
          target: { kind: 'area', center: 'previous', radius: 1, team: 'enemies' },
          effects: [
            { type: 'stun', durationSec: 1.5 },
            {
              type: 'dot',
              id: 'chill',
              dps: { flat: 30 },
              durationSec: 3,
              damageType: 'magic',
              stats: { pct: { attackSpeed: -15, moveSpeed: -30 } },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'chooser_of_the_slain',
      name: 'Chooser of the Slain',
      role: 'Catches the fallen and sets them down beside her.',
      description:
        'The first {catches} allies that would die this fight are caught at 1 health instead, lifted out of reach for a moment and set down beside her. Einherjar: the ones she sets down get a {onCatch.0.effects.1} shield and {onCatch.0.effects.0.buff.stats.pct.attackSpeed}% attack speed for {onCatch.0.effects.0}s.',
      catches: 3,
      onCatch: [
        {
          target: { kind: 'eventTarget' },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'einherjar',
                durationSec: 4,
                stacking: 'refresh',
                stats: { pct: { attackSpeed: 40 } },
              },
            },
            { type: 'shield', amount: { pct: { of: 'targetMaxHp', value: 30 } }, durationSec: 4 },
          ],
        },
      ],
    },
  },
  upgrade: [],
  /** Northmen lines stop at 3 stars. */
  lineEnds: true,
  stars: 3,
  rarity: 'legendary',
});
