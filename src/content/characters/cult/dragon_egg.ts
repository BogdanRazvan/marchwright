import { defineCharacter } from '../define';

/** The egg the Cult's trait brings (spec 0122): fed by every cultist's skill, it hatches. */
export default defineCharacter({
  id: 'dragon_egg',
  name: 'Dragon Egg',
  faction: 'cult',
  styles: ['tank'],
  pool: 'summon',
  cost: 1,
  unlocked: true,
  looks: {
    body: 'Barbarian',
    props: [],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: 'Unarmed_Melee_Attack_Punch_A',
      attack2: 'Unarmed_Melee_Attack_Punch_B',
      attack3: 'Unarmed_Melee_Attack_Kick',
      cast: 'Cheer',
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
    hue: 10,
    accentHue: null,
    tone: 0.72,
    gild: false,
    color: '#a8321f',
    height: 0.7,
    projectile: null,
    feel: {
      weight: 1.0,
      impact: '#ffd27a',
      debris: 'ember',
    },
    figure: {
      build: {
        head: 0.7,
        legs: 1.3,
        torso: 1.0,
        arms: 0.85,
        bulk: 1.45,
        hips: 1.4,
        hunch: 0.0,
      },
      head: {
        shape: 'dome',
        skin: '#a8321f',
        eyes: 'hollow',
        eyeColor: '#ffb040',
      },
      garb: [
        {
          piece: 'plating',
          color: '#4a4542',
        },
      ],
    },
  },
  stats: {
    maxHp: 420,
    armor: 20,
    magicResist: 20,
    moveSpeed: 0,
    turnSpeed: 264,
    attackDamage: 0,
    attackSpeed: 0.5,
    range: 1,
    maxMana: 100,
    startingMana: 0,
  },
  abilities: {
    cast: {
      id: 'dragon_egg_idle',
      name: 'Egg',
      headline: 'Waits to hatch',
      description: 'Never moves, never strikes, casts nothing.',
      steps: [
        {
          target: {
            kind: 'self',
          },
          effects: [
            {
              type: 'gainMana',
              amount: {
                flat: 0,
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'about_to_hatch',
      name: 'About to Hatch',
      role: 'Hatches when fed.',
      headline: 'Feed it',
      description:
        'Its mana is how close it is to hatching: each Cult skill feeds it. Broken first, it never hatches.',
    },
  },
  upgrade: [],
  stars: 1,
  rarity: 'common',
});
