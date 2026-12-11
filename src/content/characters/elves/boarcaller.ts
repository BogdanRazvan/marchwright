import { defineCharacter } from '../define';

/** The Elves' beast master: an archer who brings two boars to every fight and drives them on. */
export default defineCharacter({
  id: 'boarcaller',
  name: 'Boarcaller',
  faction: 'elves',
  class: 'marksman',
  styles: ['summoner', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 3,
  // Kept out of runs until the line can evolve, like the Swiftbow (2026-12-10).
  unlocked: false,
  looks: {
    // A long auburn braid, a boar-tusk necklace, a leaf green tunic and a longbow.
    body: 'Rogue_Hooded',
    props: ['Longbow'],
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
    height: 1,
    projectile: 'bolt',
    feel: { weight: 0.8, impact: '#d8f5b0', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 2, torso: 1.2, arms: 1.15, bulk: 1, hips: 0.95, hunch: 0 },
      head: {
        shape: 'long',
        skin: '#e8c8a8',
        nose: 'small',
        eyes: 'dots',
        ears: 'pointed',
        hair: 'braid',
        hairColor: '#8a3a1c',
      },
      garb: [
        { piece: 'beads', color: '#ece0c4' },
        { piece: 'bracers', color: '#5a3a22' },
        { piece: 'belt', color: '#5a3a22' },
      ],
    },
  },
  stats: {
    maxHp: 315, // health
    armor: 10, // reduces physical damage (basic attacks, bleed)
    magicResist: 10, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 22, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'loose_the_boars',
      name: 'Loose the Boars',
      description:
        '[dmg:{0.0}]. The boars hit [buff:{1.0.buff.stats.pct.attackDamage}% harder] for [time:{1.0}s].',
      headline: 'Boars hit harder',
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
      id: 'tusk_and_thorn',
      name: 'Tusk and Thorn',
      role: 'Two boars hold the line ahead of the bow.',
      description: 'Starts each fight with {0.0.0} wild boars. They do not come back.',
      headline: 'Two wild boars',
      triggers: [
        {
          trigger: 'onBattleStart',
          oncePerBattle: true,
          steps: [{ target: { kind: 'self' }, effects: [{ type: 'summon', unit: 'wild_boar', count: 2 }] }],
        },
      ],
    },
  },
  upgrade: [],
  // The line's 2 and 3 star units are not made yet.
  lineEnds: true,
  stars: 1,
  rarity: 'unique',
});
