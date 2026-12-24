import { defineCharacter, hiddenSkills } from '../define';
import { hit } from '../../elements';

/** An act 3 boss (spec 0153): a general who fights with his whole line. */
export default defineCharacter({
  id: 'iron_praetor',
  name: 'The Iron Praetor',
  faction: 'legion',
  styles: ['tank', 'support'],
  pool: 'enemy',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 60,
  unlocked: true,
  looks: {
    body: 'Knight',
    props: ['1H_Sword', 'Rectangle_Shield', 'Knight_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: '1H_Melee_Attack_Chop',
      attack2: '1H_Melee_Attack_Slice_Horizontal',
      attack3: '1H_Melee_Attack_Stab',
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
    hue: 350,
    accentHue: 220,
    tone: 0.5,
    gild: false,
    color: '#7a2a30',
    height: 1.9,
    projectile: null,
    feel: { weight: 1.6, impact: '#f2c27a', debris: 'holy' },
    figure: {
      build: { head: 0.45, legs: 2.1, torso: 1.45, arms: 1.2, bulk: 1.4, hips: 1.2, hunch: 0 },
      head: {
        shape: 'square',
        skin: '#c89a78',
        nose: 'broad',
        brow: 0.9,
        jaw: 'heavy',
        eyes: 'slits',
        hair: 'shaved',
        hairColor: '#5a5a5a',
        beard: 'stubble',
        scar: true,
        mask: 'iron',
        maskColor: '#3a3a40',
        headwear: 'crest',
        headwearColor: '#5a1218',
      },
      garb: [
        { piece: 'plating', color: '#3e4046' },
        { piece: 'shoulderCape', color: '#7a1a22' },
        { piece: 'tassets', color: '#3a2a22' },
        { piece: 'greaves', color: '#3e4046' },
      ],
    },
  },
  stats: {
    maxHp: 15600, // health
    armor: 66, // reduces physical damage (basic attacks, bleed)
    magicResist: 53, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 240, // degrees per second
    attackDamage: 265, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 0, // its skills run on timers
    startingMana: 0,
  },
  abilities: { cast: hiddenSkills('iron_praetor') },
  bossSkills: [
    {
      id: 'praetor_volley',
      name: 'Pilum Volley',
      description:
        'Marks the ground under {0.target.count} random enemies. After [time:{0.0}s], whoever stands there takes [dmg:{0.0.effects.0} damage] and has [dmg:{-0.0.effects.1.buff.stats.pct.armor}% less armor] for [time:{0.0.effects.1}s].',
      everySec: 5,
      steps: [
        {
          target: { kind: 'random', team: 'enemies', count: 3 },
          effects: [
            {
              type: 'strike',
              radius: 0,
              delaySec: 1.2,
              effects: [
                hit('physical', 480),
                {
                  type: 'buff',
                  buff: {
                    id: 'pierced_shield',
                    durationSec: 4,
                    stats: { pct: { armor: -30 } },
                    stacking: 'refresh',
                  },
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'praetor_testudo',
      name: 'Form Testudo',
      description:
        'Legion allies close in around him. He and every ally get a [shield:shield of {1.0.amount.pct.value}% of their max health] per ally next to them (at least one) for [time:{1.0.durationSec}s].',
      everySec: 8,
      steps: [
        { target: { kind: 'self' }, effects: [{ type: 'formUp' }] },
        {
          target: { kind: 'all', team: 'allies' },
          effects: [
            {
              type: 'shield',
              amount: { pct: { of: 'targetMaxHp', value: 4 } },
              durationSec: 4,
              perAdjacentAlly: true,
            },
          ],
        },
      ],
    },
    {
      id: 'decimate',
      name: 'Decimate',
      description:
        'Strikes the most hurt enemy for [dmg:{0.0} damage]. Under {0.0.executeBelowPct}% health, it [dmg:dies outright].',
      everySec: 7,
      steps: [
        {
          target: { kind: 'lowest', team: 'enemies', by: 'hpPct' },
          effects: [{ type: 'damage', damageType: 'physical', amount: { flat: 480 }, executeBelowPct: 12 }],
        },
      ],
    },
    {
      id: 'praetor_bash',
      name: 'Shield Bash',
      description: 'Strikes enemies next to him for [dmg:{0.0} damage] and [stun:stuns them for {0.1}s].',
      everySec: 6,
      steps: [
        {
          target: { kind: 'area', center: 'self', radius: 1, team: 'enemies' },
          effects: [hit('physical', 370), { type: 'stun', durationSec: 1 }],
        },
      ],
    },
    {
      id: 'order_to_strike',
      name: 'Order to Strike',
      description: 'Every ally strikes at once: [dmg:one extra basic attack] on an enemy in reach.',
      everySec: 6,
      steps: [
        {
          target: { kind: 'random', team: 'allies', count: 99, excludeSelf: true },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'order_to_strike',
                durationSec: 1,
                charges: 1,
                triggers: [
                  {
                    trigger: 'onInterval',
                    intervalSec: 0.05,
                    consumesCharge: true,
                    steps: [
                      {
                        target: { kind: 'random', team: 'enemies', count: 1, reachable: true },
                        effects: [{ type: 'extraAttack' }],
                      },
                    ],
                  },
                ],
                stacking: 'refresh',
              },
            },
          ],
        },
      ],
    },
  ],
  upgrade: [],
  stars: 4,
  rarity: 'legendary',
});
