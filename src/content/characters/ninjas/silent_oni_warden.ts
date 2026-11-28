import { defineCharacter } from '../define';
import ninjaOni from './ninja_oni';

export default defineCharacter({
  id: 'silent_oni_warden',
  name: 'Silent Oni Warden',
  faction: 'ninjas',
  styles: ['tank'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 4,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: ['1H_Sword', 'Badge_Shield', 'Knight_Helmet', 'Barbarian_Cape'],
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
    hue: 21,
    accentHue: 52,
    tone: 1,
    gild: false,
    color: '#a8323a',
    height: 1.05,
    projectile: null,
    feel: {
      weight: 1.45,
      impact: '#c89bff',
      debris: 'shadow',
    },
  },
  stats: {
    maxHp: 1639, // health
    armor: 66, // reduces physical damage (basic attacks, bleed)
    magicResist: 38, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 436.8, // degrees per second
    attackDamage: 72, // per basic attack
    attackSpeed: 0.6, // attacks per second
    range: 1, // 1 = melee, else how many cells away it can attack
    maxMana: 90, // casts its ability when mana is full
    startingMana: 30, // mana at the start of a battle
    dodgeChance: 0.2,
  },
  abilities: {
    cast: ninjaOni.abilities.cast,
    passive: {
      id: 'bastion',
      name: 'Bastion',
      role: 'Protector: heavy armor, shields the allies beside it.',
      description: 'Every {0.intervalSec}s, shields itself and adjacent allies for {0.0.0}.',
      triggers: [
        {
          trigger: 'onInterval',
          intervalSec: 5,
          steps: [
            {
              target: {
                kind: 'area',
                center: 'self',
                radius: 1,
                team: 'allies',
              },
              effects: [
                {
                  type: 'shield',
                  amount: {
                    pct: {
                      of: 'selfMaxHp',
                      value: 4.5,
                    },
                  },
                  durationSec: 3,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  upgrade: ['midnight_oni_warden', 'phantom_oni_warden'],
  stars: 2,
  rarity: 'unique',
});
