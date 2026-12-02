import { defineCharacter } from '../define';

/** Eastern Dynasty, the sumo line (spec 0031): the champion, the white rope at his waist, a gilded pin. */
export default defineCharacter({
  id: 'yokozuna',
  name: 'Yokozuna',
  faction: 'empire',
  class: 'vanguard',
  styles: ['tank', 'support'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 12,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['Barbarian_Cape', 'Mug'],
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
    hue: 45,
    accentHue: 0,
    tone: 0.9,
    gild: true,
    color: '#c0392b',
    height: 1.12,
    projectile: null,
    feel: { weight: 1.45, impact: '#fff2c8', debris: 'nature' },
    figure: {
      build: { head: 0.52, legs: 1.65, torso: 1.2, arms: 1.25, bulk: 1.45, hips: 1.4, hunch: 0.05 },
      head: {
        shape: 'broad',
        skin: '#c89a74',
        nose: 'broad',
        brow: 0.6,
        jaw: 'strong',
        eyes: 'dots',
        ears: 'big',
        hair: 'bun',
        hairColor: '#14100c',
        headwear: 'crest',
        headwearColor: '#c9a24a',
      },
      garb: [
        { piece: 'belt', color: '#ece6da' },
        { piece: 'sash', color: '#f2ece0' },
        { piece: 'apron', color: '#c9a24a' },
      ],
    },
  },
  stats: {
    maxHp: 3400, // health
    armor: 85, // reduces physical damage (basic attacks, bleed)
    magicResist: 50, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.5, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 200, // per basic attack
    attackSpeed: 0.65, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full (0: no active ability)
    startingMana: 30, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'rope_of_heaven',
      name: 'Rope of Heaven',
      description:
        'Enemies within {0.target.radius} [stun:taunted {0.0}s]; [buff:+{1.0.buff.stats.pct.armor}% armor and MR] for [time:{1.0}s].',
      headline: 'Taunt and harden',
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 2, team: 'enemies' },
          effects: [{ type: 'taunt', durationSec: 3 }],
        },
        {
          target: { kind: 'self' },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'rope_of_heaven',
                durationSec: 3,
                stacking: 'refresh',
                stats: { pct: { armor: 50, magicResist: 50 } },
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'shiko',
      name: 'Shiko',
      role: 'Stamps the ground and slows the foes around him.',
      description:
        'Every {0.intervalSec}s: adjacent enemies take [dmg:{0.0.0}] and [frost:{0.0.1.buff.stats.pct.attackSpeed}% attack speed] for [time:{0.0.1}s].',
      headline: 'Stomp and slow',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 6,
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
              effects: [
                { type: 'damage', damageType: 'physical', amount: { flat: 150, ap: true } },
                {
                  type: 'buff',
                  buff: {
                    id: 'shiko_slow',
                    durationSec: 3,
                    stacking: 'refresh',
                    stats: { pct: { attackSpeed: -25 } },
                  },
                },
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
