# 0120. The Moonbound, werewolf clans who change shape

**Date**: 2026-12-14
**Status**: Accepted (the user approved the six lines on 2026-12-13 and asked for the build while away;
every judgment call below is marked Assumed)

## Summary

A twelfth faction: the Moonbound, six lines (18 units: 2 common, 2 rare, 1 unique, 1 legendary) of cursed
hunters, farmhands, pack runners, moon priestesses, hulking brutes and an alpha. Every Moonbound has two
forms. It starts the fight as a human (often ranged or a healer) and, once under half its health, turns
into a wolf: it heals, goes melee and attacks faster, for the rest of the fight. Their trait is Moonrise:
every few seconds the moon rises and every Moonbound still human turns at once, while the wolves howl
(heal and a burst of attack speed). The trait works at 3 or more and again at 6 or more.

## Context

The eleven factions and their bonuses: Templars (armor and resist), Eastern Dynasty (attack speed, dodge),
Barrow (the dead rise), Northmen (chill), Elves (marked prey), Dwarves (a cannon), Sun Sultanate (a blinding
sandstorm), Coven (hex), Legion (shield wall), Orcs (rage on every death), Grand Carnival (applause and
encores). No unit changes what it is in the middle of a fight. Shapes in use: 2/4, exactly 3/6, 3/7,
exactly 2/4/6, 3/5, 4, exactly 1/3/5, exactly 4, 2/6, 2/5. The pair 3 and 6 (at least) is free.

The engine has `onLowHealth` triggers (fire once under a share of health), `onInterval` trait triggers that
fire once per team (`teamOnce`, moving to a living ally when the host dies), and an `all` target with a
faction filter (spec 0117). It has no second form, and a trigger cannot ask which form its owner is in.

The battle view shows every unit as its pixel sprite (spec 0026), driven by a hidden 3D model. A war wolf
drawing already exists (`src/art/sprites/kit/wolf.ts`, spec 0117), made from the horse's poses.

## Requirements

**User stories**:

- As a player, I want units that change mid-fight, so that a fight has a turn in it: a human back line
  that becomes a wolf pack.
- As a player, I want to see each unit turn, so that I know when my pack is out.

**Acceptance criteria**:

- **AC-1**: Every Moonbound unit has a wolf form (`passive.wolf`). The first time its health drops under
  `atPct`% of its max (50 for all but the Alpha line, 70), it turns: it heals `healPct`% of its max health,
  its range becomes 1 (no minimum range), its wolf stats apply, and it fires `onTransform`. It turns once a
  fight and stays a wolf (wolves don't turn back).
- **AC-2**: A turn shows: the battle event `statusApplied` with status `wolf` (no end), and the battle view
  swaps the unit's sprite for its wolf drawing.
- **AC-3**: A `transform` effect turns its target at once if it has a wolf form and is still human (heal
  included); anything else, nothing.
- **AC-4**: A trigger with `form: 'wolf'` (or `'human'`) fires only while its owner is in that form; one
  with `selfLacks` only while its owner does not carry that status.
- **AC-5**: The Moonbound trait applies at 3 to 5 distinct Moonbound unit ids (tier 1) and at 6 or more
  (tier 2); summons don't count. While active, every `intervalSec` (6 at tier 1, 5 at tier 2, after tuning) the moon
  rises: every living Moonbound of the team turns (AC-3), heals a share of its max health and gains a
  short burst of attack speed (`moonrise`).
- **AC-6**: The six lines below work as written in a battle, each star keeping its earlier twists
  (`tests/moonbound.test.ts`).
- **AC-7**: Each unit has its own figure and sprite with the Moonbound mark and none of another faction's;
  each line has its own wolf drawing (coat colour).
- **AC-8**: All six lines are in the run pool, unlocked, and evolve to 3 stars.
- **AC-9**: Both tiers inside their bands in `npm run factions` (at least, 3 to 5.5% per slot).
- **AC-10**: No Moonbound unit beyond ±0.25 of its cost peers, every star step over +100%, no rarity
  break, bot win rate near today's (act 1 about 50%, whole run 18 to 23%).
- **AC-11**: Every number in a tooltip comes from a `{...}` token.

## Options considered

### Option 1: The wolf form as data on the unit's passive, a flag on the battle unit (chosen)

`PassiveDef.wolf = { atPct, healPct, stats }`. The battle unit carries `wolf: boolean`; turning pushes the
wolf stats onto its permanent modifiers and `recompute` sets range 1 while it is a wolf. Form-gated
triggers (`form`) and an `onTransform` trigger give each line its wolf tricks.

**Pros**: one small rule, no new units in the roster, abilities and items stay as they are; every line's
human and wolf behaviour lives in its one file.
**Cons**: a wolf keeps its human skill (it can't learn a new one); skills are written to work in both forms.

### Option 2: The wolf as a second unit definition swapped in

**Pros**: a wolf could have its own skill and look.
**Cons**: 18 hidden units more (figures, sprites, roster tests), and a unit's id changing mid-fight breaks
the trait counts, the meter and the fight stats keyed by unit.

## Decision

**Chosen option**: Option 1.

**Implementation skills**: `faction-builder` · `character-builder`

## Feature design

| Thing           | Where                                              | Fields                                                                                                         |
| --------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Wolf form       | `PassiveDef.wolf` (`src/core/defs.ts`)             | `atPct`, `healPct`, `stats`                                                                                    |
| Turning         | `simulate.ts`, `turnWolf`                          | heal, stats, range 1, `wolf` status, `onTransform`                                                             |
| Effect          | `transform`                                        | turns the target if it can                                                                                     |
| Trigger filters | `TriggeredEffect.form`, `selfLacks`                | form gate, status gate                                                                                         |
| Trigger         | `onTransform`                                      | fires on the unit that just turned                                                                             |
| Pack bite       | damage `perPackmate`                               | times the owner's faction allies next to the target (none: no damage)                                          |
| Moonbound trait | `traits.ts`, id `moonbound`                        | 3+ every 6 s (heal 18%, +45% speed), 6+ every 5 s (heal 15%, +35% speed): transform, heal, 4 s `moonrise` buff |
| Wolf drawings   | `src/art/sprites/units/moonbound.ts`, `WOLF_FORMS` | one four-legged wolf per line                                                                                  |
| View            | `BattleView3D.ts`                                  | on the `wolf` status, swap the sprite card                                                                     |
| Units           | `src/content/characters/moonbound/*.ts` × 18       | `faction: 'moonbound'`                                                                                         |

### The roster

Each star keeps its line's skill and passive and adds the twist shown. Every unit turns wolf under half
health (the Alpha line at 70%).

| Line (rarity, class)             | 1★                                                                                                                                                                                                                | 2★                                                                       | 3★                                                                                  |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Cursed Hunter (common, marksman) | **Silver Arrow**: an arrow through its target and 1 enemy behind, each hit takes damage and is silvered (takes more damage for a while). **Last Quarry**: on turning, leaps at the one he was shooting and bites. | **Silverbolt**: the arrow goes through 2 behind; the leap stuns.         | **Moonhunter**: through 3 behind; as a wolf his bites on silvered prey bite deeper. |
| Farmhand (common, blade)         | **Hayfork**: a thrust that pins (roots) its target. **Hunger**: turns with a big heal (30%) and drinks blood as a wolf (lifesteal).                                                                               | **Ripper**: as a wolf each kill heals him.                               | **Bloodmoon Beast**: on turning, the allies next to him heal too.                   |
| Pack Runner (rare, blade)        | **Run Down**: leaps on the most hurt enemy and bites. **Pack Hunting**: each hit bites again for every other Moonbound next to the prey.                                                                          | **Pack Stalker**: Run Down roots the prey.                               | **Packlord**: Run Down sends every Moonbound near him into a frenzy.                |
| Moon Priestess (rare, mystic)    | **Moonlight**: heals the most hurt ally. **Howl**: as a wolf, every few seconds she howls: allies near her attack faster, enemies next to her flinch (stun).                                                      | **Howling Seer**: Moonlight also heals the allies around the one healed. | **Voice of the Moon**: the howl turns every Moonbound near her.                     |
| Hulking Brute (unique, vanguard) | **Moon Slam**: hits every enemy next to him and knocks them back. **Unnatural Vigor**: heals a little every second, except for a few seconds after a skill hurts him.                                             | **Ironhide**: the slam stuns.                                            | **Moon Colossus**: as a wolf he heals twice as fast.                                |
| Alpha (legendary, blade)         | **Rend**: a deep wound and bleeding. **Lead the Pack**: turns at 70%; when he turns, every Moonbound turns with him, and he goes into a frenzy that each kill extends.                                            | **Elder Alpha**: Rend also tears the enemies around the target.          | **The Wolf King**: when he turns, the whole pack heals.                             |

**Look**: rough homespun in moonlit slate blue, patched cloaks, silver charms; ragged hair and heavy
brows that hint at the beast. Faction mark (`FACTION_LOOKS`): **moonlit slate cloth** (a `moonbound` ramp).
Colour: moonlit slate blue. Weapons: a hunting bow without a quiver, a hayfork (spear), short swords, a
staff, bare fists, a greatsword. Each line's wolf has its own coat: grey (hunter), brown (farmhand),
tawny (runner), silver white (priestess), black (brute), black with gold eyes (alpha).

**Critical test scenarios**: a unit turns once under its `atPct` and heals (AC-1); range becomes 1 and the
`wolf` status goes out (AC-2); `transform` on a human with a form turns it, on a wolf or a unit without a
form does nothing (AC-3); `form` and `selfLacks` gate triggers (AC-4); 2 Moonbound give no moonrise, 3 and
6 give the two intervals (AC-5); every skill and twist (AC-6).

## Build plan

1. Core: `wolf`, `turnWolf`, `transform`, `onTransform`, `form`, `selfLacks`, `perPackmate`. **AC-1** to
   **AC-4**.
2. Content: the `moonbound` trait, colour, emblem, `FACTION_LOOKS`. **AC-5**.
3. The six lines, sprites, wolf drawings, the view's swap, spell signs. **AC-6** to **AC-8**, **AC-11**.
4. Balance: `factions`, `power`, `stars`, `evolutions`, `sim`; before and after in `docs/PLAN.md`.
   **AC-9**, **AC-10**.
5. `npm run check` green.

## Consequences

**Positive**: fights with a turn in them; a back line that becomes a front line rewards placing human
forms behind and planning for the turn.
**Negative / tradeoffs**: a twelfth faction thins each run's pool further (spec 0032); wolves keep their
human skills, so a few skills read oddly from a wolf (a healer wolf still heals).
**Neutral**: traits count distinct ids, so a 1★ and a 2★ of one line count as two.

## Follow-up

- [ ] Assumed: trait shape 3+ and 6+ (atLeast); first drafted at 12 s and 8 s, measured weak (0.6% and 1.8% a slot), tuned with `factions` to 6 s and 5 s.
- [ ] Assumed: faction id `moonbound`, display name "The Moonbound", colour moonlit slate blue.
- [ ] Assumed: Moonbound turn under half health without the trait (the curse is each unit's own); the
      trait only adds Moonrise.
- [ ] Assumed: wolves never turn back; Moonrise on a wolf heals it and gives the attack speed burst only.
- [ ] Assumed: a wolf keeps its human skill (no second skill), and its range is 1 whatever its items say.
- [ ] Assumed: the 2★ Farmhand is named Ripper (the Orc line already has a Ravager).
- [ ] Assumed: Silver Arrow's silver is a debuff (more damage taken for a while), not bonus damage against
      summons or shields.
- [ ] Assumed: Howl's "flee" is a short stun on the enemies next to her (no fear exists).
- [ ] Assumed: Unnatural Vigor stops after any skill damage (no damage-element filter exists), not only magic
      or fire.
- [ ] Assumed: Pack Hunting counts other Moonbound (summons included) next to the prey, not those hitting it.
- [ ] Assumed: unit stats come from the Orc lines of the same rarity and star (costs 1/4/12 common, 2/6/16
      rare, 3/6/16 unique, 4/8/20 legendary), then the balance cuts recorded in `docs/PLAN.md`.
- [ ] Assumed: the wolf drawings are the Orc war wolf's poses without a rider, recoloured per line.
- [ ] Assumed: Silver Arrow hits its target as a second step: a `line` with `beyond` only takes the enemies
      behind the target.
- [ ] Assumed: tooltips name only the wolf numbers that fit the 150-character line (the Moon Colossus's
      says the attack damage, not the speed; the Voice of the Moon's leaves out the turning heal).
- [ ] Assumed: sprite looks: the lines differ by cloth (linen, umber, plum, stone, white, dark steel) and
      weapon (bow, spear, sword pair, staff, bare hand, greatsword, greataxe), since knives, wands, hand axes,
      war hammers and night black are other factions' marks.
- [ ] Skipped: `npm run match-model` (its file holds someone else's uncommitted edits).
