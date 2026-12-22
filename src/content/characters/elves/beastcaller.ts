import { defineCharacter } from '../define';

/** Boarcaller at two stars: the boars charge, and stun the first enemy each one hits. */
export default defineCharacter({
  id: 'beastcaller',
  name: 'Beastcaller',
  faction: 'elves',
  class: 'marksman',
  styles: ['summoner', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 6,
  unlocked: true,
  looks: {
    // Loose auburn hair under a leaf green band, a tusk necklace, bark brown leathers and a longbow.
    body: 'Rogue_Hooded',
    props: ['Longbow', 'Rogue_Cape'],
    clips: {
      idle: 'Unarmed_Idle',
      run: 'Running_A',
      attack: '1H_Ranged_Shoot',
      attack2: '1H_Ranged_Shooting',
      attack3: 'Spellcast_Shoot',
      cast: '1H_Ranged_Aiming',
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
    hue: 100,
    accentHue: 25,
    tone: 0.8,
    gild: false,
    color: '#6a9a58',
    height: 1.04,
    projectile: 'bolt',
    feel: { weight: 0.8, impact: '#d8f5b0', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 2.05, torso: 1.25, arms: 1.15, bulk: 1.05, hips: 0.95, hunch: 0 },
      head: {
        shape: 'long',
        skin: '#e8c8a8',
        nose: 'small',
        eyes: 'slits',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#8a3a1c',
        headwear: 'bandana',
        headwearColor: '#3a7038',
      },
      garb: [
        { piece: 'beads', color: '#ece0c4' },
        { piece: 'bracers', color: '#5a3a22' },
        { piece: 'mantle', color: '#62a548' },
      ],
    },
  },
  stats: {
    maxHp: 899, // health
    armor: 14, // reduces physical damage (basic attacks, bleed)
    magicResist: 14, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 73, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'loose_the_boars_caller',
      name: 'Loose the Boars',
      description:
        'Shoots his target for [dmg:{0.0}]. All allied summons, boars included, hit [buff:{1.0.buff.stats.pct.attackDamage}% harder] for [time:{1.0}s].',
      steps: [
        {
          target: { kind: 'currentTarget' },
          effects: [
            {
              type: 'damage',
              damageType: 'physical',
              amount: { pct: { of: 'selfAttackDamage', value: 160 } },
            },
          ],
        },
        {
          target: { kind: 'area', center: 'self', radius: 8, team: 'allies', summonsOnly: true },
          effects: [
            {
              type: 'buff',
              buff: {
                id: 'loosed',
                stats: { pct: { attackDamage: 40 } },
                durationSec: 4,
                stacking: 'refresh',
              },
            },
          ],
        },
      ],
    },
    passive: {
      id: 'charging_herd',
      name: 'Charging Herd',
      role: 'The boars open the fight at a run.',
      description:
        'Starts each fight with {0.0.0} tusked boars that charge the nearest enemy. The first hit of each [stun:stuns]. Dead boars do not come back.',
      triggers: [
        {
          trigger: 'onBattleStart',
          oncePerBattle: true,
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'summon', unit: 'tusked_boar', count: 2 }] }],
        },
      ],
    },
  },
  upgrade: ['lord_of_the_hunt'],
  stars: 2,
  rarity: 'unique',
});
