import { defineCharacter } from '../define';

/** Boarcaller at three stars: two dire boars and a great stag that fight on for their fallen. */
export default defineCharacter({
  id: 'lord_of_the_hunt',
  name: 'Lord of the Hunt',
  faction: 'elves',
  class: 'marksman',
  styles: ['summoner', 'dps'],
  pool: 'player',
  /** Price in recruit points (commons), or worth for selling and enemy budgets (evolved). */
  cost: 16,
  unlocked: true,
  looks: {
    // A crown of antlers, a full auburn beard, a leaf green cape and a great longbow.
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
    gild: true,
    color: '#6a9a58',
    height: 1.1,
    projectile: 'bolt',
    feel: { weight: 0.8, impact: '#d8f5b0', debris: 'holy' },
    figure: {
      build: { head: 0.52, legs: 2.15, torso: 1.3, arms: 1.2, bulk: 1.15, hips: 1, hunch: 0 },
      head: {
        shape: 'long',
        skin: '#e8c8a8',
        nose: 'small',
        eyes: 'glow',
        eyeColor: '#ffe9a0',
        ears: 'pointed',
        hair: 'mane',
        hairColor: '#8a3a1c',
        beard: 'full',
        headwear: 'antlers',
        headwearColor: '#d8d0bc',
      },
      garb: [
        { piece: 'beads', color: '#ece0c4' },
        { piece: 'belt', color: '#5a3a22' },
        { piece: 'shoulderCape', color: '#3a7038' },
      ],
    },
  },
  stats: {
    maxHp: 1460, // health
    armor: 18, // reduces physical damage (basic attacks, bleed)
    magicResist: 18, // magic armor: reduces magic damage (spells, burn, poison, frost)
    moveSpeed: 1.6, // cells per second
    turnSpeed: 480, // degrees per second (normal)
    attackDamage: 119, // per basic attack
    attackSpeed: 0.7, // attacks per second
    range: 5, // 1 = melee, else how many cells away it can attack
    maxMana: 70, // casts its ability when mana is full (0: no active ability)
    startingMana: 0, // mana at the start of a battle
  },
  abilities: {
    cast: {
      id: 'loose_the_beasts',
      name: 'Loose the Beasts',
      description:
        'Shoots his target for [dmg:{0.0}]. All allied summons, his beasts included, hit [buff:{1.0.buff.stats.pct.attackDamage}% harder] for [time:{1.0}s].',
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
      id: 'wild_hunt',
      name: 'The Wild Hunt',
      role: 'Each beast that falls drives on the rest.',
      description:
        'Starts each fight with {0.0.0} dire boars and a great stag that [stun:stun] on first hit. When one dies, the rest [heal:heal {1.0.0.amount.pct.value}% of max health] and [buff:attack {1.0.1.buff.stats.pct.attackSpeed}% faster].',
      triggers: [
        {
          trigger: 'onBattleStart',
          oncePerBattle: true,
          steps: [
            {
              target: { kind: 'self' },
              effects: [
                { type: 'summon', unit: 'dire_boar', count: 2 },
                { type: 'summon', unit: 'great_stag', count: 1 },
              ],
            },
          ],
        },
        {
          trigger: 'onSummonDeath',
          steps: [
            {
              target: { kind: 'area', center: 'self', radius: 8, team: 'allies', ownSummons: true },
              effects: [
                { type: 'heal', amount: { pct: { of: 'targetMaxHp', value: 20 } } },
                {
                  type: 'buff',
                  buff: {
                    id: 'wild_hunt',
                    stats: { pct: { attackSpeed: 30, moveSpeed: 30 } },
                    stacking: 'stack',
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
  rarity: 'unique',
});
