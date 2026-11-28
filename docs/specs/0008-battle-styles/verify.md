# Verify: battle styles · spec 0008 · updated 2026-11-28

_Steps derived from spec 0008 acceptance criteria and its value sourcing table. `/check verify` runs
these; `/test` locks the durable ones._

## UI / manual

Run `npm run dev`, open the app.

- [x] Press `L` (library). Every grid card shows the faction name with its style tags beside it, no old
      role word (Fighter, Marksman, Caster, Tank, Turret) anywhere → AC-5
- [x] Library detail panel (right) shows the selected unit's style tags next to its faction; the
      evolution chips under it show tags too → AC-5
- [x] Hover a style tag on a library card and in the detail panel: a tooltip shows the style name and
      its line, e.g. Guardian "Soaks up hits and holds the front line." → AC-6
- [x] Hover each of the five tags (edit a character to have all five if needed) and compare the lines
      with AC-6 word for word: Striker, Guardian, Mender, Binder, Conjurer → AC-6
- [x] Library "Style" group shows All, Striker, Guardian, Mender, Binder, Conjurer, with All on by
      default. Click Guardian: only units with Guardian remain (38 on today's roster). Click Mender: "No
      units match these filters." until the hand pass. Click All: every unit is back → AC-7
- [x] Click Foes, then Guardian: The Ashen Marshal only. Foes plus All: every foe → AC-7
- [x] Open the library from a Factions tab unit link: the Style filter resets to All → AC-7
- [x] Sort: in one stars, rarity and faction block, Strikers come before Guardians, and names run A to Z
      inside each style → AC-7
- [x] New run: each draft card shows its tag under the name; hovering the tag shows the hint, hovering
      the rest of the card shows the unit tooltip, which lists the tags too → AC-5, AC-6
- [x] Reach a reward or the shop: compact unit cards show their tags at the smaller size, and wrap onto a
      new line if they don't fit → AC-5
- [x] On the board before a fight, click one of your units: the selected unit panel shows its tags, and
      hovering a tag shows its hint. Hovering a unit on the board still shows its tooltip, and while
      carrying a unit or item the board still highlights the square under units → AC-5, AC-6
- [x] Value source, file order: set one character file to `styles: ['disabler', 'dps']`. Its tags read
      Binder then Striker everywhere, it sorts with the Binders in the library, and the Binder filter now
      lists it. Revert after → AC-1, AC-5, AC-7

## Commands

- [x] `npm run check` → typecheck, lint and all tests pass → AC-9
- [x] `npx vitest run tests/content.test.ts` → the three AC-3 messages and the AC-4 faction message
      tests pass, and an evolution with different styles is accepted → AC-1, AC-3, AC-4
- [x] Set one character's `styles` to `[]`, then `['dps', 'brawler']`, then `['tank', 'dps', 'tank']`,
      and run `npm test`: the content check fails with `unit <id>: needs at least one style`,
      `unknown style brawler`, `style tank listed twice`. Revert after → AC-3
- [x] `grep -rn "role: '" src/content/characters | grep -v "      role:"` → nothing (only evolution
      path pitches, `PassiveDef.role`, keep a `role` line) → AC-1, AC-2
- [x] `grep -rnE "roleLabel|role-tag|UnitRole|artShape|\.role\b" src tests | grep -v passive` → nothing
      → AC-1, AC-9
- [x] `npm run evolutions -- --seeds 2` → the header reads "style / level" and rows are grouped as
      `dps L2`, `tank L2`, … → AC-9
- [x] `docs/GRAPHICS.md` unit feel line no longer mentions role; `docs/PLAN.md` has the "battle styles
      replace roles" entry → AC-9
- [x] One time battle hash (done during the build, not kept): 235 seeded battles and 30 bot runs hashed
      the same on the commit before the change and after it,
      `6ab58ec36a15732fd62bc017fbffc5070136738accd47ac6482292a6d8428d38` → AC-8
- [x] One time first fill (done during the build, not kept): 203 character files, one line each,
      tank → `['tank']` (39), fighter, marksman, caster, turret → `['dps']` (164) → AC-2

## Acceptance-criteria coverage

- AC-1 · content test "one or more known styles", the grep steps, the file order step
- AC-2 · first fill record above, the grep step
- AC-3 · content tests and the manual break step
- AC-4 · content tests (faction message, different styles accepted)
- AC-5 · library, draft card, compact card, tooltip and selected panel steps
- AC-6 · hover steps
- AC-7 · Style filter, Foes, reset and sort steps
- AC-8 · battle hash record above
- AC-9 · `npm run check`, evolutions header, docs step
