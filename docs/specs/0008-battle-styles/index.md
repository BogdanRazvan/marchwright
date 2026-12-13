# 0008. Battle styles replace roles

**Date**: 2026-11-28
**Status**: Accepted (built 2026-11-28)

Decision history (context, options, rationale): [rationale.md](rationale.md). Verify steps: [verify.md](verify.md).

## Summary

Every character gets one or more battle styles (dps, tank, support, disabler, summoner), shown on screen as
Striker, Guardian, Mender, Binder and Conjurer. Styles replace the old `role` field (tank, fighter, marksman,
caster, turret). They are labels only: they explain what a unit does for the team and change nothing in
battles, offers or synergies. You assign them by hand in each character file; the first fill comes straight
from the old role so nothing shows blank.

## Requirements

**User stories**:

- As a player, I want each unit to show what it does for the team, so I can build a balanced warband.
- As the designer, I want to set each character's battle styles by hand in its file, with any number of
  them, so the labels say exactly what I mean.

**Acceptance criteria**:

- **AC-1**: Every character file under `src/content/characters` (player, enemy and summon) has `styles`, a
  list of one or more battle styles from `dps`, `tank`, `support`, `disabler`, `summoner`, with no repeats,
  kept in the order written. The first style listed is the unit's main job. `role` (`UnitDef.role`,
  `UnitRole`, the character file field, `roleLabel`, `.role-tag`) no longer exists. `PassiveDef.role` (an
  evolution path's one line pitch) is a different thing and stays.
- **AC-2**: First fill: each character's styles come from its old role, `tank` → `['tank']`; `fighter`,
  `marksman`, `caster`, `turret` → `['dps']`. Nothing else in any character file changes. The first fill
  script checks this once when it runs; it is not a kept test, because your hand edits change styles later.
- **AC-3**: The content check at load validates styles at runtime against `BATTLE_STYLES` and rejects a
  unit with these messages:
  - `unit <id>: needs at least one style`
  - `unit <id>: unknown style <style>`
  - `unit <id>: style <style> listed twice`
- **AC-4**: An evolution may have different styles from the character it evolves from. The rule that an
  evolution keeps its faction stays, with the message `unit <id>: evolution <to> must keep faction`.
- **AC-5**: On screen the styles read: dps **Striker**, tank **Guardian**, support **Mender**, disabler
  **Binder**, summoner **Conjurer**. Everywhere the role tag showed (unit cards including compact ones, unit
  tooltip, selected unit panel, library list) now shows all of the unit's style tags, in file order, each a
  `.style-tag` inside a `.style-tags` row that wraps onto a new line when they don't fit. The library detail
  line that read "faction role" shows the faction name only, with the style tags beside it.
- **AC-6**: Hovering a style tag shows its one line hint, through the existing `Tip` component:
  - Striker: "Deals the damage that wins fights."
  - Guardian: "Soaks up hits and holds the front line."
  - Mender: "Heals, shields or strengthens allies."
  - Binder: "Stuns, roots, taunts or pushes enemies out of the fight."
  - Conjurer: "Calls extra fighters onto the board."
- **AC-7**: The library has a style filter, a button group labelled "Style" beside the faction, rarity and
  stars groups, defaulting to "All". A style lists only units that have it, in every view including foes;
  "All" lists every unit. The list sorts by stars, rarity, faction, then first style (its position in
  `BATTLE_STYLES`), then name.
- **AC-8**: Styles change nothing in play. A one time script hashes the full event log of a fixed set of
  seeded battles, once on a clean checkout of the commit before this change and once after; the hashes
  match. Offers, enemies, synergies and saves are untouched.
- **AC-9**: Tools, tests and docs that used role move to styles or drop it: the evolution report groups by
  first style; the look tests group by faction and pool (player, enemy or summon) instead of faction and
  role; role based test assertions are rewritten as listed in the build plan; `docs/GRAPHICS.md`,
  `docs/PLAN.md` and the `look3d.ts` comment stop describing role as live. `npm run check` passes.

## Decision

**Chosen option**: Option 2: Replace role with styles.

`UnitDef.role` and the character files' `role` become `styles: readonly BattleStyle[]`, filled once from the
old role and then set by hand; styles are labels only.

Settled during the build design (my calls, each with the runner up):

- **Hints and names live in `src/ui/format.ts`** as `styleLabel` and `styleHint`, next to the other display
  text, so you can edit the wording in one place. Runner up: on a style definition in `src/content`, which
  only pays off if styles ever get bonuses.
- **Tags are text plates like today's role tag**, one per style, hint on hover through `Tip`. Runner up:
  icons, which need new emblem art for a label with no gameplay weight.
- **The first style is the main job**, written as one line on the `styles` field in
  `src/content/characters/define.ts`. It drives the library sort and the evolution report. Runner up: the
  lowest `BATTLE_STYLES` index among all styles, which ignores the order you wrote.
- **The look fallback for units outside the content matches by faction only.** Runner up: faction plus
  first style, which adds nothing for test units.
- **The evolution report groups by first style.** Runner up: by faction, which mixes tanks with damage
  dealers.
- **Look tests group by faction and pool.** Measured on the current roster: grouping by faction alone
  leaves exactly one pair that look alike (`robot_gunner` and the `sentry_turret` summon); splitting by pool
  clears it, and every common still has its own body and weapon within its faction. This grouping does not
  depend on styles, so your hand edits can never break it. Runner up: faction plus first prop (weapon),
  which hits the same pair.
- **Test units get styles by the same mapping** (`tests/helpers.ts`: `testUnit` takes `styles`; tanks
  `['tank']`, the rest `['dps']`), and the inline unit in `tests/mechanics.test.ts` gets `['dps']`.
- **The first fill and the battle comparison are one time scripts in the scratch folder, not kept in the
  repo**, as spec 0002 did for the character files. The battle baseline runs on a temporary git worktree of
  the commit before the change, because the main working tree carries other sessions' uncommitted edits.
- **`artShape` and `src/art/role.ts` are deleted**; nothing in the game calls them.

## Feature design

**Data model sketch** (content data, no database):

| Name               | Where                                         | Shape                                                      | Rules                                                                               |
| ------------------ | --------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `BattleStyle`      | `src/core/defs.ts`                            | `'dps' \| 'tank' \| 'support' \| 'disabler' \| 'summoner'` | the five ids, nothing else                                                          |
| `BATTLE_STYLES`    | `src/core/defs.ts`                            | `readonly BattleStyle[]`                                   | fixed display and sort order: dps, tank, support, disabler, summoner                |
| `UnitDef.styles`   | `src/core/defs.ts`                            | `readonly BattleStyle[]`                                   | required, 1 or more, no repeats, order kept, first is the main job; replaces `role` |
| character `styles` | `src/content/characters/define.ts`, each file | same                                                       | written by hand; `src/content/units.ts` copies it to `UnitDef`                      |
| `styleLabel`       | `src/ui/format.ts`                            | `Record<BattleStyle, string>`                              | Striker, Guardian, Mender, Binder, Conjurer; replaces `roleLabel`                   |
| `styleHint`        | `src/ui/format.ts`                            | `Record<BattleStyle, string>`                              | the AC-6 lines                                                                      |

Removed: `UnitRole`, `UnitDef.role`, the character `role` field, `roleLabel`, `.role-tag`, `src/art/role.ts`.
Saves store units by id only, so no save version change.

**Interface surface** (no API; the touch points):

| Surface                                                   | Change                                                                                                         |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Content check (`src/core/content.ts`)                     | add the AC-3 checks against `BATTLE_STYLES`; the evolution rule keeps faction only (AC-4 message)              |
| Style tags (`src/ui/components/info.tsx`)                 | a small `StyleTags` component: a `.style-tags` row of `.style-tag` plates, each wrapped in `Tip` with its hint |
| Unit card, unit tooltip (`info.tsx`)                      | role tag → `StyleTags`                                                                                         |
| Selected unit panel (`src/ui/components/BoardEditor.tsx`) | role tag → `StyleTags`                                                                                         |
| Library (`src/ui/screens/Library.tsx`)                    | `StyleTags` in the list; detail line shows faction only plus tags; "Style" filter group; sort as AC-7          |
| Styles (`src/ui/styles.css`)                              | `.role-tag` rules become `.style-tag` (including the `.unit-card.compact` one); new `.style-tags` wrapping row |
| Look fallback (`src/art/look3d.ts`)                       | match by faction only; update its comment                                                                      |
| Evolution report (`src/tools/evolutions.ts`)              | group by first style; header "style / level"                                                                   |
| Docs                                                      | `docs/GRAPHICS.md` (unit feel line), `docs/PLAN.md` (change entry, older role lines left as history)           |

**Value sourcing**:

| Action              | Value produced / displayed       | Source                                                                            |
| ------------------- | -------------------------------- | --------------------------------------------------------------------------------- |
| Show a unit's tags  | which styles, in what order      | `UnitDef.styles` (from the character file)                                        |
| Show a tag          | its name                         | `styleLabel[style]`                                                               |
| Hover a tag         | its hint                         | `styleHint[style]`                                                                |
| Library detail line | the text                         | faction name from `db.traits[def.faction].name`; tags from `UnitDef.styles`       |
| Library filter      | the choices                      | "All" plus `BATTLE_STYLES` with `styleLabel`; state in the library, default "All" |
| Library filter      | whether a unit matches           | `def.styles.includes(choice)`                                                     |
| Library sort        | order                            | stars, rarity, faction, index of `def.styles[0]` in `BATTLE_STYLES`, name         |
| First fill          | each character's starting styles | its old `role`, mapped as in AC-2                                                 |
| Evolution report    | a row's group                    | `def.styles[0]`                                                                   |
| Look tests          | a unit's group                   | `def.faction` and `def.pool`                                                      |
| Content check       | the error text                   | the AC-3 and AC-4 message formats                                                 |

**Key invariants**:

- Every unit in the content has at least one style, each a known id, none repeated (checked at load).
- Styles never reach the battle engine, offers, enemy generation, synergies or saves.

**Security model**: none; this is local game content with no users or data.

**Critical test scenarios**:

- Content: every unit has valid styles; a unit with none, an unknown one or a repeat fails with the AC-3
  message, verifies **AC-1**, **AC-3**.
- Content: an evolution with different styles from its base passes, and one with a different faction fails
  with the AC-4 message, verifies **AC-4**.
- First fill: the script reports every character's new styles equal to the mapping of its old role,
  verifies **AC-2** (one time, not kept).
- Battles: the event log hashes match before and after, verifies **AC-8** (one time, not kept).
- Looks: no two units of the same faction and pool look alike; commons of a faction use different bodies or
  weapons, verifies **AC-9**.
- UI (in the running app): tags and hints on a card, a compact card, a tooltip, the selected panel and the
  library; the library filter narrows, works in the foes view and resets to All, verifies **AC-5**, **AC-6**,
  **AC-7**.

## Build plan

1. Record the battle baseline: in a temporary git worktree of the commit before this change, hash the event
   log of a fixed set of seeded battles (scratch script), then remove the worktree, satisfies **AC-8**
2. Add `BattleStyle` and `BATTLE_STYLES`; replace `role` with `styles` in `UnitDef`, the character
   definition (with the main job line) and `src/content/units.ts`; add the AC-3 checks and make the
   evolution rule faction only, satisfies **AC-1**, **AC-3**, **AC-4**
3. Rewrite every character file from `role` to `styles` with a one time script using the AC-2 mapping; the
   script checks the mapping and that no other line changed, satisfies **AC-2**
4. Remove the leftovers: `UnitRole`, `src/art/role.ts`, the faction and role look fallback (faction only,
   comment updated), and the role grouping and header in `src/tools/evolutions.ts` (first style),
   satisfies **AC-1**, **AC-9**
5. Add `styleLabel` and `styleHint` in place of `roleLabel`, the `StyleTags` component and the
   `.style-tag` and `.style-tags` styles; use it on the unit card, the tooltip, the selected unit panel and
   the library list and detail line, satisfies **AC-5**, **AC-6**
6. Library: the "Style" filter group and the AC-7 sort, satisfies **AC-7**
7. Tests, satisfies **AC-1**, **AC-3**, **AC-4**, **AC-9**:
   - `tests/content.test.ts`: new checks for the three AC-3 messages; the evolution test checks faction
     only, and the "changes role" rejection test becomes a "changes faction" one with the AC-4 message.
   - `tests/characters.test.ts`: the upgrade test compares stars, faction and rarity.
   - `tests/run.test.ts`: the evolution choice expects `styles` `['dps']` in place of role `'fighter'`.
   - `tests/turning.test.ts`: pick the melee ninja by faction and `range === 1`, not by role.
   - `tests/looks.test.ts`: drop `artShape`; group by faction and pool; the weight check compares units
     with `styles[0] === 'tank'` against `'dps'`, and the ninja check picks melee ninjas by range.
   - `tests/helpers.ts` and the inline unit in `tests/mechanics.test.ts`: `styles` by the AC-2 mapping.
8. Run the battle hash again and compare with step 1; run `npm run check`; look at the tags, hints and
   filter in the running app; update `docs/GRAPHICS.md` and add a change entry to `docs/PLAN.md`, satisfies
   **AC-5** to **AC-9**

## Consequences

**Positive**:

- One label system that says what each unit does for the team, with room for hybrids.
- You control every label by hand; the content check keeps them well formed.
- No balance risk: battles, offers and synergies are untouched.

**Negative / tradeoffs**:

- The melee, ranged or spell cue leaves the cards; players read range from stats until a range marker is
  added.
- Until you edit them, about four in five characters read Striker, so the labels undersell the roster and
  the library filter has little to separate until your hand pass.
- No upper limit invites tag inflation; a unit tagged with all five styles says nothing.
- The look test grouping gets stricter (whole faction per pool instead of faction and role); a future
  character that copies another's look within its faction will now fail the test.

**Neutral**:

- `PassiveDef.role` keeps its name though it is unrelated; renaming it is out of scope.
- No save version change.
- The templars rework is changing the roster at the same time; the first fill script runs on whatever
  character files exist when this is built, so build after that work lands or rerun the script on its new
  files.

## Follow-up

- [ ] Assign each character's styles by hand (yours; the first fill is only a starting point). Doing this
      before players see the library filter makes the filter useful.
- [ ] If styles should ever give synergy bonuses, that is a new spec (a second trait kind next to factions,
      budgeted with `npm run factions`).
- [ ] If players miss the melee or ranged cue, consider a small range marker on unit cards.
