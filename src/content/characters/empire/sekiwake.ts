import { defineCharacter } from '../define';

/** Eastern Dynasty, the sumo line (spec 0031): a ranked wrestler, a purple mawashi and a red apron. */
export default defineCharacter({
  id: 'sekiwake',
  name: 'Sekiwake',
  faction: 'empire',
  class: 'vanguard',
  styles: ['tank', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Barbarian_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Block_Attack',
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
    hue: 280,
    accentHue: 0,
    tone: 0.55,
    gild: false,
    color: '#c0392b',
    height: 1.05,
    projectile: null,
    feel: { weight: 1.35, impact: '#e8d2a8', debris: 'nature' },
    figure: {
      build: { head: 0.53, legs: 1.6, torso: 1.15, arms: 1.2, bulk: 1.42, hips: 1.38, hunch: 0.1 },
      head: {
        shape: 'broad',
        skin: '#d4a67c',
        nose: 'broad',
        brow: 0.8,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'topknot',
        hairColor: '#14100c',
        scar: true,
      },
      garb: [
        { piece: 'belt', color: '#4a2060' },
        { piece: 'apron', color: '#b8322a' },
        { piece: 'beads', color: '#ece6da' },
      ],
    },
  },
  stats: {
    maxHp: 1650, // health
    armor: 60, // reduces physical damage (basic attacks, bleed)
    magicResist: 35, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 336, // degrees per second (slow)
    attackDamage: 95, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 80, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'oshidashi',
      name: 'Oshidashi',
      description:
        'Deals [dmg:{0.0} damage] to his target and pushes it back {0.1} cells, or [stun:stuns it for {0.1.stunIfBlocked}s] if it cannot move. [stun:Taunts] enemies next to him for [time:{1.0}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            { type: 'damage', damageType: 'physical', amount: { flat: 160 } },
            { type: 'knockback', cells: 2, stunIfBlocked: 1.5 },
          ],
        },
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [{ type: 'taunt', durationSec: 3 }],
        },
      ],
    },
    passive: {
      id: 'braced',
      name: 'Braced',
      role: 'Digs in when the fight turns against him.',
      description:
        'The first time he drops under {0.hpThreshold%} health each fight, he gains a [shield:shield of {0.0.0.amount.pct.value}% of his max health] for [time:{0.0.0.durationSec}s].',
      triggers: [
        {
          trigger: 'onLowHealth',
          hpThreshold: 0.5,
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'self' },
              effects: [{ type: 'shield', amount: { pct: { of: 'selfMaxHp', value: 25 } }, durationSec: 6 }],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['yokozuna'],
  stars: 2,
  rarity: 'rare',
});
