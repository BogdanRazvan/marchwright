# 0153. Nine act bosses, with rolled skills, phases and rewards

**Date**: 2026-12-24, updated 2026-12-25 (AC-18 reworded, AC-19 added, Offering and the drag rule corrected, later blows of one action settled)
**Status**: Accepted

## Summary

Each act gets three possible bosses, and each run meets one of them. Every boss has five skills and fights with
three of them, picked at random: one from the start, one more at 66% health and the last at 33%. Bosses are
retuned to beat the bot more often. Beating the act 1 or act 2 boss pays a little gold and a pick of an item, a
unit or that boss's relic (a special item found nowhere else). Every second plain battle you win also leaves a
common item. Floors 1 to 14 of acts 2 and 3 are harder, to make up for both.

## Requirements

**User stories**:
- As a player, I want a different boss with different skills each run, so that the end of an act stays fresh.
- As a player, I want a boss fight to change as the boss gets hurt, so that it feels like the peak of the act.
- As a player, I want a boss win to pay something special, so that beating it matters.
- As a player, I want to find more items during a run, so that my warband has more to build with.

**Acceptance criteria**:

*Which boss*
- **AC-1**: Each act has three bosses (see *The bosses*). One is picked per act with equal odds, from the run's
  seed. The same seed always gives the same boss.
- **AC-2**: The map shows the act's boss, by name and portrait, from the start of the act. Its escort stays
  unknown until scouted or reached, and its skills until used.

*Skills and phases*
- **AC-3**: Each boss has exactly five skills. Three different ones are picked from the run's seed, in a random
  order. The first is live from the start of the fight, the second joins at 66% of max health and the third at
  33%. A skill that joined stays until the boss dies, so all three run at the end.
- **AC-4**: The opening skill is first used 3 seconds into the fight. The other two are used the moment they
  join. Each then repeats on its own timer. Bosses have no mana, no other cast and no passive.
- **AC-5**: A phase starts once per battle, whatever the damage came from (overtime too). One blow can't skip a
  phase: a blow that would take the boss past a mark not yet reached leaves it exactly at that mark, and the rest
  of the blow is lost. Later blows of the same action (an item's bonus damage, a skill's second hit) land as usual,
  and can bring it to the next mark. No action can kill the boss before every skill whose mark it reached has joined:
  until then it keeps at least 1 health. Healing back over a mark undoes nothing, even within the same action.
- **AC-6**: Stun, sleep, root, silence and a Dreamwalker's wake stun last a tenth as long on a boss
  (`config.battle.bossDebuffMult`, 0.1; half as long until 2026-12-28), and an enemy's stat cuts are a tenth as strong.
  A boss can't be taunted, pushed, pulled, hurled or turned. Ailments (their slows too) and damage work in full.
- **AC-7**: Phases start, and skill timers run and fire, while a boss is stunned, asleep or rooted. A silenced boss
  holds back repeat uses until the silence ends. Silence never holds back a skill that is joining.
- **AC-8**: All 45 skills do what *The bosses* says.
- **AC-9**: Skills are hidden until used in the current battle. No tooltip, inspector, library page or scouting text
  names, describes or hints at one before that. The tooltip only says "Fights with three hidden skills." Once
  used, a skill shows in the battle inspector.

*Seeing it*
- **AC-10** (dropped 2026-12-28, the user did not need the bar; the boss keeps the bar over its head): A boss battle shows a wide health bar at the top with the boss's name, health, shield and a notch
  at 66% and 33%. When a skill joins, its name shows as a banner for 1.5 seconds of real time at any fight speed,
  the opening skill's at its first use. The fight never pauses. Banners queue. Skipping the fight shows none. With
  reduced motion on, a banner appears and goes without moving.

*Rewards*
- **AC-11**: Beating the act 1 boss pays 35 gold (15 until 2026-12-26) and the act 2 boss 20. A prize screen then shows three cards, and
  you pick one: a random item (tier 3 in act 1, tier 4 in act 2), a unit chosen by the siege prize's rule (spec
  0104), or the relic of the boss you beat. The act cleared screen follows.
- **AC-12**: With no unit to offer or no room for one, a second, different item of the same tier takes its place.
- **AC-13**: There are six relics, one for each act 1 and act 2 boss. A relic fills an item slot and is equipped
  like any item. It has no recipe and is part of none, and no shop, chest, event, auction, pit or enemy rolls one.
- **AC-14**: Beating the act 3 boss wins the run as today, with no gold and no prize screen.
- **AC-15**: A game saved in a boss fight or on the prize screen loads with the same boss, skills and cards. Older
  saves still load. A save already in an act may show a different boss than before.

*Items during a run*
- **AC-19**: Every second plain battle you win on the march leaves one random tier 1 item, and a message names it.
  Only the own fight of a `battle` place on the map counts, inside sites too. Elites, bosses, siege waves, duels,
  encounters, prisoner, event and minigame fights don't count and never leave this item. A loss neither adds to the
  count nor resets it. If an event promised an item for this battle, you get that item only, and the count starts
  over. If the same battle also pays a beaten traveler's gold, one message shows both. The count is kept in the save
  and carries into the next act. Older saves start at zero.

*Balance*
- **AC-16**: Over at least 400 bot teams per act, the average win rate over the act's three bosses is 70%, 60% and
  50% (acts 1, 2 and 3), each within 5 points. Each single boss is within 8 points of its act's target.
- **AC-17**: For each boss, the win rate of the fights that include a given skill is within 10 points of that
  boss's average.
- **AC-18**: The prize and the items of AC-19 are paid for by harder floors 1 to 14 in acts 2 and 3. Of the bot runs
  that begin act 2, at most 38.8% clear it, and of those that begin act 3, at most 45.8%. Check it with
  `npm run bosses -- --runs 1700 --fights 1 --seed 40000`. The limits are fixed: they are 5 points above what the new
  bosses gave on 2026-12-24 without the prize, the items or the harder floors (33.8% and 40.8%). Boss gold stays at
  15 and 20. Act 1's floors 1 to 14 do not change: the items make act 1 a little easier, which is intended and has
  no limit.

## The bosses

The skill numbers are the tuned ones (2026-12-24), and later tuning may change them. "Marked" means the ground is shown first and the blow
lands 1.2 seconds later, on whoever stands there. "Every" is the time between uses.

### Act 1, The Ember Marches

**The Ashen Marshal** (Templars, exists). A dead lord who burns. Escort as today.

| Skill | Every | What it does |
|---|---|---|
| Cinderfall | 6s | Fire around his target (radius 2): 180 magic damage and a 1s stun |
| Raise the Fallen | 9s | 2 Cinder Husks rise beside him, at most 3 standing |
| The Pyre | 4s | Marks 2 random enemies (radius 1): 140 magic damage and burn |
| Martyr's Flame | 9s | A shield of 10% of his max health. When broken, it burns every enemy within 2 cells |
| Ashen Brand | 7s | Heavy burn on the enemy with the most stars. If that unit dies burning, the burn jumps to its nearest ally |

**The Hollow King** (Barrow Host, new). A crowned skeleton who drags the living to him.
Escort: Grave Wight, Deadeye, Ghoul, Bone Bishop.

| Skill | Every | What it does |
|---|---|---|
| Grave Call | 8s | 2 Risen Minions rise beside him, at most 4 standing |
| Death Grip | 7s | Drags the farthest enemy next to him and roots it for 1.5s |
| Offering | 8s | Consumes his weakest summon, else his weakest ally under 40% health. The most hurt of him and his allies gets a shield of the consumed unit's max health for 8s |
| Rot Mist | 6s | Poisons enemies within 2 cells. A unit that dies with it spreads it to allies beside it |
| Dread Wail | 7s | Silences enemies within 2 cells for 2s and deals 100 magic damage |

**The Masterless Blade** (Eastern Dynasty, new). A ronin who is never where you aim.
Escort: 2 Chūnin, Gokenin, Bhikkhu Monk.

| Skill | Every | What it does |
|---|---|---|
| Blink Cut | 7s | Leaps to 3 enemies in a row, 140 physical damage each |
| Smoke Step | 8s | Vanishes for 1.5s and leaps to the farthest enemy |
| First Draw | 6s | Marks the cell of the enemy with the most stars: 420 physical damage. Moving off it dodges the blow |
| Still Water | 7s | Blocks the next 3 basic attacks. Using it again tops the blocks up to 3, and never lowers a higher count |
| Caltrops | 6s | Drops 3 traps near his target. Stepping on one bleeds and roots for 1s |

### Act 2, The Eastern Road

**The Iron Shogun** (Eastern Dynasty, exists). He picks your best fighter and breaks it. Escort as today.

| Skill | Every | What it does |
|---|---|---|
| The Duel | 10s | Drags the enemy with the most stars next to him. For 4s the two can only attack each other |
| Iron Storm | 4s | 290 physical damage to every enemy next to him, pushed back 1 cell |
| Shogun's Sweep | 7s | 450 physical damage to every enemy next to him, taunted for 2s |
| Banner Guard | 8s | He and all allies attack 30% faster for 4s |
| Mirror Stance | 9s | Sends the next enemy skill that would hurt him back at its caster. He never holds more than one mirror |

**The Pale Empress** (Barrow Host, new). A lich queen who ties your team's fate together.
Escort: Death Knight, Bone Bishop, Grave Wight, Deadeye.

| Skill | Every | What it does |
|---|---|---|
| Soul Chains | 8s | Chains 3 random enemies for 4s: each takes 30% of what the others lose |
| Bone Runes | 6s | Carves 3 runes near her target: 380 magic damage to whoever steps on one, or to all beside it after 3s |
| Stolen Crown | 8s | Takes every buff from the enemy with the most stars and stuns it for 1s |
| Life Tithe | 6s | 350 magic damage to 2 random enemies, and heals her for 4% of her max health |
| Unquiet Court | 9s | 1 Risen Guard and 1 Risen Archer rise beside her, at most 2 of each standing |

**The Fallen Grandmaster** (Templars, new). A broken paladin who still leads his men well.
Escort: Knight, Priest, Marshal, Longbowmen.

| Skill | Every | What it does |
|---|---|---|
| Judgement | 6s | Marks the most crowded spot of enemies (radius 1): 380 magic damage |
| Bulwark | 9s | He and all allies get a shield of 12% of their max health |
| Hold the Line | 7s | Trades places with his most hurt ally and taunts enemies next to him for 2s |
| Censure | 6s | Drains 40 mana from the enemy with the most mana and silences it for 2s |
| Last Rites | 9s | He and allies within 2 cells heal 3% of their max health per second for 4s |

### Act 3, The Frozen North

**The Frost Jarl** (Frostborn, exists). Winter itself walks with him. Escort as today.

| Skill | Every | What it does |
|---|---|---|
| Marching Winter | 3s | Frost and a 0.6s stun on the next row of enemies, front to back, then from the front again |
| Avalanche | 4s | Marks 3 random enemies (radius 1): 400 magic damage |
| Winter Cleave | 6s | 650 physical damage and frost to every enemy next to him |
| Rime Hide | 9s | +40% armor and magic resist for 5s. Melee attackers take frost meanwhile |
| Hew the Ice | 5s | 470 physical damage to his target, 80% more if it is chilled, which ends the chill |

**The Red Warchief** (Orc Warbands, new). The longer he lives, the angrier the horde.
Escort: Warlord, 2 Ravagers, Skull Hurler.

| Skill | Every | What it does |
|---|---|---|
| War Cry | 6s | 3 stacks of bloodlust on himself and every ally |
| Skullsplitter | 5s | 540 physical damage to his target, 50% more if it is under half health |
| Stampede | 7s | Charges the farthest enemy, and pushes every enemy next to him back 2 cells |
| Meat Hook | 7s | Drags the farthest enemy next to him and makes it bleed |
| Blood Feast | 9s | For 4s, his basic attacks heal him for 40% of what they deal |

**The Iron Praetor** (The Legion, new). A general who fights with his whole line.
Escort: 2 First Spears, 2 Pilum Hurlers.

| Skill | Every | What it does |
|---|---|---|
| Pilum Volley | 5s | Marks the cells of 3 random enemies: 480 physical damage and 30% less armor for 4s |
| Form Testudo | 8s | Allies close in on him and get a shield, bigger for each ally beside him |
| Decimate | 7s | 480 physical damage to the most hurt enemy, or death if it is under 12% health |
| Shield Bash | 6s | 370 physical damage and a 1s stun on every enemy next to him |
| Order to Strike | 6s | Every ally makes one extra basic attack at once |

### The relics

The numbers are the tuned ones (2026-12-24, health retuned 2026-12-25 with spec 0161). All are tier 3 in cost terms. Their card and tooltip say "Relic" where other items show a tier.

| Relic | From | Stats | What it does |
|---|---|---|---|
| Cinder Standard | Ashen Marshal | +20 health | First fall under 50% health: 2 Cinder Husks rise beside the holder |
| Gravebinder's Ring | Hollow King | +30 armor, +430 health, +15 attack damage | First fall under 50% health: drags in the farthest enemy and roots it for 2s |
| Masterless Edge | Masterless Blade | +35 attack damage, +0.15 attack speed | Every 6s, blocks the next 2 basic attacks on the holder. Unused blocks don't pile up: it tops them up to 2 |
| Duelist's Cord | Iron Shogun | +30 armor, +290 health, +15 attack damage | First fall under 50% health: a 3s duel with the enemy with the most stars, and a shield of 20% of max health |
| Empress's Locket | Pale Empress | +30 magic resist, +340 health, +15 starting mana | First fall under 50% health: chains 3 random enemies for 4s, sharing 40% |
| Broken Oath | Fallen Grandmaster | +420 health, +18 armor | At the start of battle, allies next to the holder get a shield of 20% of their max health |

## Decision

**Chosen option**: Option 3: five skills per boss as data, three rolled per run, joining at health marks.

**Implementation skills**: `character-builder` (`.agents/skills/character-builder/`), for the six new bosses and
the Cinder Husk.

## Rationale

The context, the options and the reasoning are in [rationale.md](./rationale.md).

## Feature design

**Data model sketch**:

```ts
// src/core/defs.ts
interface BossSkill {
  readonly id: string;                   // unique on the unit
  readonly name: string;                 // the banner and the inspector
  readonly description: string;          // number tokens, as in abilities
  readonly everySec: number;             // time between uses
  readonly steps: readonly EffectStep[]; // one use
}
interface ActBoss {
  readonly unit: UnitId;
  readonly escort: readonly UnitId[];
  readonly items: readonly ItemId[];
  readonly relic?: ItemId;               // acts 1 and 2
}
// UnitDef:                 readonly bossSkills?: readonly BossSkill[];   // exactly five
// ActDef:                  readonly bosses: readonly ActBoss[];          // replaces boss; exactly three
// ItemDef:                 readonly relic?: true;
// BattleUnitSetup:         readonly skills?: readonly string[];          // the three ids, in order
// config.battle:           bossDebuffMult 0.1, bossPhasesPct [66, 33], bossFirstUseSec 3
// config.economy.bossGold: readonly number[]                             // was a number: [15, 20, 0]
// config.economy.bossItemTier: readonly number[]                         // [3, 4, 0]
// config.economy.battleItemEvery: number                                 // 2; 0 means never
// config.economy.battleItemTier: number                                  // 1
// RunState:                readonly dryWins?: number;                    // plain wins since a plain battle last left an item
// Phase: { kind: 'bossPrize'; node; gold; cards }                        // cards: SiegePrizeCard[]
// PlayerAction: { type: 'bossPrize'; index }
// BattleEvent: { type: 'bossSkill'; tick; uid; skill; joined: boolean }  // each use; joined on its first
```

New or changed effects:

- `duel { durationSec }`: its own state on both units, checked before any taunt when a unit picks its target. No
  taunt breaks it. It ends early if either dies. It never picks a boss, statue, egg, cannon or summon. With nobody
  left to pick, nothing happens. A healer keeps healing. A unit that can't aim that close attacks nobody.
- `winterPulse` gains `also?: readonly Effect[]`, landing on the same row after the chill.

**When a phase starts**: right after the action that reached the mark has fully resolved, with all its blows and any
`onLowHealth` trigger, and before the next unit acts. If one action reached both marks, both skills join then, in
order. Skills run at proc depth 0. The lost part of a blow counts for nothing: not the damage meter, mana, drain or
Soul Chains.

- **One action** is a unit's turn with everything it triggers, or one hit, marked strike, ailment tick or overtime hit
  that lands.
- **A joining skill that gets the boss hurt** (a reflected hit, say) finishes first. If he reached his next mark, that
  skill then joins too, before the next unit acts.
- **Max health changes** move the marks with it. If his health is then at or under a mark, it counts as reached.
- **Shields** absorb first. Only the part of a blow that reaches his health is held at the mark.
- **Instant kills** (an execute, a shatter) never work on a boss.
- **The last player unit falls in the same action**: the skill still joins, since the winner is decided at the end of
  the tick.

**The bot's pick**: the unit if it would beat the weakest on the board (as for the siege prize), else the relic,
given to its strongest tank with a free slot, else to its strongest unit with one.

**State transitions**:
- Boss: one skill → two skills (66%) → three skills (33%) → dead.
- Run: `battle` won on a boss → `bossPrize` → `actCleared` → next act's `map`. Act 3: `battle` → `ended`.

**API surface** (game actions):

| Action | Allowed in | Input | Result | Fails when |
|---|---|---|---|---|
| `bossPrize` | phase `bossPrize` | `index` | the card is yours, phase `actCleared` | wrong phase, no such card, no room for the unit |

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Act start, map | which boss | `bossOf(ctx, seed, act)`: a pure function over `hashSeed(seed, 'boss', act)` |
| Fight setup | the three skills and their order | the same function, a shuffle of the five, stored in the enemy's `BattleUnitSetup.skills` |
| Fight outside a run (testing area) | the three skills | picked in the editor, else the first three |
| Phase start | the mark in health | `bossPhasesPct` × the boss's current max health, rounded up |
| Phase start | which marks count as reached | a count kept on the boss for the battle: it goes up when its health is at or under the next mark, and never down |
| Any damage to a boss | the least health it can leave | the next mark not yet reached. With none left: 1 while a reached skill has yet to join, else 0. It never heals him |
| Any skill | damage | flat, as listed. The floor's stat multiplier covers only health and attack damage, as today |
| Summons | cells and stats | the `summon` effect's rules: free cells nearest the owner, the summon's own stats, not the boss's bonus |
| Cinder Husk | stats | 700 health, 45 attack damage, 0.7 attack speed, 2 move speed, range 1, 15 armor, 15 magic resist, no skill. It counts for no faction and gets no trait bonus, on either side |
| Random targets, or a tie for most stars | who | the battle's seeded random. Other ties go by a fixed order, so a replay is always the same |
| Death Grip, Meat Hook, The Duel, Gravebinder's Ring | landing cell | the `over` pull's rule (spec 0135): the free cell beside the boss (or the ring's holder) nearest to the target. With none free, it is pulled in a line toward him until something is in the way. A target that can't move, or is already beside him, stays put. The rest of the skill still happens, except that an untouchable target is neither dragged nor rooted |
| Offering | who is consumed | the summon with the least health, else the ally with the least health among those under 40% (never a boss). With none, nothing happens |
| Offering | who gets the shield | the lowest share of health left, him included, after the consumed unit is gone |
| New bosses | stats | the act's existing boss, shifted by at most 15% for role, then tuned |
| Boss bar | health and shield | the battle playback state the unit bars use |
| Boss bar | which unit, notches | the first enemy with `bossSkills`, and `bossPhasesPct` |
| Prize | gold | `economy.bossGold[act]`, paid through the battle reward as today |
| Prize | item | `itemPool` at `economy.bossItemTier[act]` |
| Prize | unit | the unit half of `rollSiegePrize`, moved to a shared function |
| Prize | relic | `relic` of the `ActBoss` that was fought |
| Won plain battle | whether it leaves an item | `dryWins` in the run, against `economy.battleItemEvery` |
| Won plain battle | which item | one roll of the usual item offer at `economy.battleItemTier`, from the run's `rewards` stream |
| Floors 1 to 14 | the rise | each act's `enemyStatMult`: 0.49 added in act 2, 0.3 in act 3 |
| Prize | randomness | `hashSeed(seed, 'bossPrize', act)`, so the prize never shifts other rolls |

**Key invariants**:
- `src/core` stays deterministic. A replay needs only the battle input.
- One blow never takes a boss past a mark it had not reached, from any source of damage.
- A boss never dies while a skill whose mark it reached has yet to join.
- `itemPool` never returns a relic. This is the one gate for shops, chests, events, auctions, the pit and enemies.
- `bossIds` (used for every boss immunity) holds all nine bosses, in any act.
- The content check fails unless every act has three bosses, every boss has five skills with different ids, acts 1
  and 2 have a relic per boss, and no relic is in a recipe. A relic is exempt from "an item over tier 1 needs a
  recipe", and a boss from needing a cast.
- A prize always has three different cards.
- Escorts keep today's rule: only units of unlocked factions join (spec 0032). The boss itself always appears.

**Security model**: none needed. The game is single player and runs in the browser. Loading a save checks the prize
phase like `siegePrize`, and that a boss's saved skills are three of its five.

**Critical test scenarios**:
- 3000 seeds give each boss about a third of the time, and each skill in about 3 of 5 fights; **AC-1**, **AC-3**.
- A blow for 90% of a boss's health leaves it at 66% with two skills live; **AC-5**.
- One action with a blow to the mark and a small second one: the second lands. With three huge blows, the boss is left
  at 1 health and both skills join. A heal in the same action doesn't stop the skill from joining; **AC-5**.
- A stunned boss crosses a mark: the skill joins and is used at once. A silenced one waits only for repeats; **AC-7**.
- A 2 second stun lasts 1 second on a boss and 2 on others; the same for sleep, root and silence; **AC-6**.
- One test per skill, including a full board for summons and no free cell for drags; **AC-8**.
- A player tank taunts the Shogun during a duel: he keeps his target; **AC-8**.
- No tooltip, library or scouting text of any boss contains one of its skill names; **AC-9**.
- Win act 1's boss, pick each kind of card, reach act 2; a full warband gets two items; **AC-11**, **AC-12**.
- 1000 rolls of every item source give no relic; **AC-13**.
- Save and load in a boss fight and on the prize screen; **AC-15**.
- Win two plain battles: the first leaves nothing, the second a tier 1 item, and the count starts over; **AC-19**.

## Build plan

No build approach is recorded, so this assumes thin end to end slices. Steps 1 to 6 give a complete game with the
three bosses that already have art. The six new bosses then land one at a time.

1. Data and roll: `bosses`, `bossSkills`, `bossOf`, `skills` in the battle setup, content checks. The three existing
   bosses move over, alone in their act until step 7 (the "three per act" check comes on at step 9).
   Satisfies **AC-1**, **AC-3**, **AC-15**
2. Skill engine: timers, joining at marks, the health hold, the control helper, the `bossSkill` event, `duel` and the
   `winterPulse` addition. Satisfies **AC-3**, **AC-4**, **AC-5**, **AC-6**, **AC-7**
3. The 15 skills of the Marshal, the Shogun and the Jarl, and the Cinder Husk with its sprite. Satisfies **AC-8**
4. Hidden skills, the inspector, the boss bar, the banner and the boss on the map. Reword the four scouting events:
   they now reveal the escort. Satisfies **AC-2**, **AC-9**, **AC-10**
5. The prize: config, the `bossPrize` phase and action, the shared unit roll, save check, bot choice, the screen, the
   relic flag and gate, and the Cinder Standard and Duelist's Cord. Satisfies **AC-11** to **AC-15**
6. `npm run bosses`: parallel workers play bot runs until each act's boss has met 400 teams. Each team fights all three
   bosses of the act, 10 times each on different seeds and skill rolls, and the run goes on by its own boss's first
   result. It prints win rate per boss and per skill, and fight length. `--no-prize` drops the gold and the card, and
   `--prize item|unit|relic` forces one kind, and `--runs` plays an exact number of runs. Do a first tuning pass. Satisfies **AC-16**, **AC-17**, **AC-18**
7. Act 1's new bosses, the Hollow King and the Masterless Blade: character, sprite, skills, relic, icon.
   Satisfies **AC-1**, **AC-8**, **AC-13**
8. Act 2's, the Pale Empress and the Fallen Grandmaster, the same way. Satisfies **AC-1**, **AC-8**, **AC-13**
9. Act 3's, the Red Warchief and the Iron Praetor, without relics. Satisfies **AC-1**, **AC-8**
10. Final tuning, in this order: the boss floor's `enemyStatMult` for the act average, each boss's own stats, then skill
    numbers. Run `sim` and `items` before and after, then `match-model`, and record it in `docs/PLAN.md`.
    Satisfies **AC-16**, **AC-17**, **AC-18**
11. Items from battles: the two config values, the count in the run, the item in the battle reward and its message. Then
    raise floors 1 to 14 of acts 2 and 3 until AC-18 holds. Satisfies **AC-18**, **AC-19**

## Consequences

**Positive**:
- 27 combinations of bosses in a run, and 10 sets of skills for each boss.
- Seeing the boss on the map gives the whole act something to prepare for.
- A new skill or boss is data plus art.
- A bot run ends with the worth of 8.9 common items, up from 5.8.

**Negative / tradeoffs**:
- Far fewer runs are won: 8.4% for the bot, from 26%. A person plays better than the bot, but will feel it.
- Acts 2 and 3 are harder on every floor, so a run that misses its prize or its items falls behind faster.
- Some rolls are harder than others. AC-17 limits this but can't remove it.
- Hidden skills plus a loss that ends the run can feel unfair.
- A lot of content: six new bosses with their own sprites, 45 skills, six relics with icons and one summon.
- The part of a blow past a mark is lost, so teams built on one huge blow are a little weaker against bosses than
  teams that hit many times.

**Neutral**:
- `ActDef.boss` becomes `bosses` and `economy.bossGold` becomes a list, so every use of them changes.
- Tests that name a boss's old skill or use one as a strong stand in (`skillKind`, `passiveKind`, `acts`, `run`,
  `places`, `hex`, `prisonerResult`, `runPool`) need updating.
- The working tree holds uncommitted Moonbound work, including `match-model.json`. Commit it before tuning.

## Follow-up

- [x] Show the traveler's gold and the item in one message (AC-19). Today the item's message replaces the gold's at
      once (`src/ui/store.ts`). A small fix for `/develop`.
- [ ] A reward for beating the act 3 boss that lasts between runs (such as an unlock). You asked for this. It needs
      its own spec: what unlocks, where it is saved and how it is shown.
- [ ] After some real play, check whether 8.4% feels right. If not, easing floors 1 to 14 is the first lever.
- [ ] README says two acts are playable. There are three.
