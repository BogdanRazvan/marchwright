import { defineCharacter } from '../define';
import { poison } from '../../elements';

/** Eastern Dynasty, the Dao line (spec 0028): a Dao spell caster with a staff, quick and venomous. */
export default defineCharacter({
  id: 'daoist',
  name: 'Daoist',
  faction: 'empire',
  class: 'mystic',
  styles: ['dps', 'disabler'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 8,
  unlocked: true,
  looks: {
    body: 'Mage',
    props: ['2H_Staff', 'Mage_Cape'],
    clips: {
      idle: 'Idle',
      run: 'Running_A',
      attack: 'Spellcast_Shoot',
      attack2: 'Spellcast_Raise',
      attack3: '2H_Melee_Attack_Stab',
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
    hue: 160,
    accentHue: 40,
    tone: 0.75,
    gild: false,
    color: '#c0392b',
    height: 1.05,
    projectile: 'orb',
    feel: { weight: 0.85, impact: '#7fbf3f', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 1.95, torso: 1.15, arms: 1, bulk: 0.9, hips: 0.95, hunch: 0.05 },
      head: {
        shape: 'long',
        skin: '#d4a67c',
        nose: 'long',
        brow: 0.5,
        eyes: 'slits',
        hair: 'topknot',
        hairColor: '#14100c',
        beard: 'goatee',
        headwear: 'circlet',
        headwearColor: '#c9a24a',
      },
      garb: [
        { piece: 'robe', color: '#2a6a54' },
        { piece: 'sash', color: '#c9a24a' },
        { piece: 'shoulderCape', color: '#163e32' },
      ],
    },
  },
  stats: {
    maxHp: 2300, // health
    armor: 25, // reduces physical damage (basic attacks, bleed)
    magicResist: 30, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 768, // degrees per second (very fast)
    attackDamage: 150, // per basic attack
    attackSpeed: 0.8, // attacks per second
    range: 6, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 20, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'poison_cloud',
      name: 'Poison Cloud',
      description:
        'A poison cloud bursts over his target: every enemy within {0.target.radius} cell of it is poisoned for {0.0} magic damage per second for {0.0.durationSec}s and slowed.',
      steps: [
        {
          target: { kind: 'area', center: 'currentTarget', radius: 1, team: 'enemies' },
          effects: [poison(60, 5)],
        },
      ],
    },
    passive: {
      id: 'grasping_vines',
      name: 'Grasping Vines',
      role: 'Roots enemies in place with his blows.',
      description:
        'Each attack has a {0.chance%} chance to entangle the target for {0.0.0}s: it cannot move.',
      triggers: [
        {
          trigger: 'onAttackHit',
          chance: 0.3,
          steps: [{ target: { kind: 'eventTarget' }, effects: [{ type: 'root', durationSec: 2 }] }],
        },
      ],
    },
  },
  upgrade: ['dao_master'],
  stars: 2,
  rarity: 'legendary',
});
