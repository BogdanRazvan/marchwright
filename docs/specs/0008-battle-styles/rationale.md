# 0008. Battle styles replace roles: rationale

The decision record behind [index.md](index.md).

## Context

Each unit today carries one faction and one `role` (`tank | fighter | marksman | caster | turret`,
`src/core/defs.ts`). The type comment says role is "not a trait: it sets base stats and the look, never a
bonus", but since spec 0002 every character file states its own stats and looks, so role no longer drives
either. What still reads it:

- The UI: a role tag on unit cards and tooltips (`src/ui/components/info.tsx`), the selected unit panel
  (`src/ui/components/BoardEditor.tsx`), and the library list, detail line and sort
  (`src/ui/screens/Library.tsx`), all through `roleLabel` in `src/ui/format.ts`, styled by `.role-tag` in
  `src/ui/styles.css`.
- One content rule: an evolution must keep faction and role (`src/core/content.ts`).
- The look fallback for units outside the content, such as test units (`src/art/look3d.ts`, matched by
  faction and role; test units use the `t_neutral` faction, so they already land on the first character).
- The evolution balance report, grouped by role (`src/tools/evolutions.ts`, including its "role / level"
  header).
- `artShape` in `src/art/role.ts`, which nothing in `src` calls; only `tests/looks.test.ts` uses it.
- Tests that build or group units by role, and stale mentions in `docs/GRAPHICS.md` and `docs/PLAN.md`.

Nothing in the battle engine, enemy generation, auto placement, the bot or save loading reads role.

Role says how a unit fights (melee, ranged, spells), not what it does for the team. Players need the
second: who soaks damage, who deals it, who keeps allies up, who locks enemies down, who brings extra
bodies. A unit can also do two jobs at once (a tank that taunts is a tank and a disabler), which one role
value cannot say. The roster has 203 character files today (52 caster, 59 fighter, 52 marksman, 39 tank,
1 turret), and the templars rework (spec 0004, templars rework) is still changing it.

## Options considered

### Option 1: Keep role, add styles

Role stays as "how it fights" and styles are added as "what it does for the team".

**Pros**:

- No churn in tests or tools that read role.
- Keeps the melee, ranged or spell cue (Fighter, Marksman, Caster) on cards.

**Cons**:

- Two tags that overlap (role `tank` and style `tank`) confuse players and the designer.
- Role no longer drives looks or stats, so it would be a label kept only out of habit.

### Option 2: Replace role with styles

`role` is removed; `styles` takes its place in the model, the character files and every screen.

**Pros**:

- One label system, no overlap, and it says what players need.
- Cheap: role feeds only labels, one rule, a test fallback and a report.

**Cons**:

- The Fighter, Marksman and Caster cue leaves the cards; range shows only in the unit's stats.
- Tests and the evolution report that group by role need a new grouping.

### Option 3: Rename role to a look only field

Role becomes a field such as `shape` used only for art, and styles become the gameplay label.

**Pros**:

- Keeps a grouping for art tests.

**Cons**:

- Nothing in the game uses it for art any more (looks live in each file), so it would be dead data.

## Rationale

You asked for labels only and chose to replace role. That fits the code: since spec 0002 each character
file holds its own looks and stats, so role is just a label plus a few leftovers. Keeping both (Option 1)
would show two overlapping tags on every card, and renaming role (Option 3) would keep data nothing reads.

The cost worth calling out is the lost melee or ranged cue. Fighter, Marksman and Caster told players at a
glance whether a unit stands at the front or the back. After this change that lives only in the range stat.
If players miss it, the answer is a small range marker on the card, not bringing role back.

Starting every file from the old role keeps the game whole from the first commit: every unit has at least one
style, so the content check can require one from day one. Your hand edits then refine a working state
instead of filling a blank one. Most characters will read Striker until you edit them, because four of the
five old roles map to dps.
