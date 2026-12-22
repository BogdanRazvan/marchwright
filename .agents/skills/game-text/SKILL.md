---
name: game-text
description: 'Write or improve any text a player reads in Marchwright: skills, passives, faction bonuses, items, events. Use when a text is unclear, or when adding or changing one.'
---

# Game text

Write for a player who has never seen the unit.

1. Read what the code does first: the data, then its effect in `src/core/battle/simulate.ts`.
   Find who it affects, when, the limit, and what does not count.
2. Say these in plain sentences:
   - **When and who.** "A unit dies" hides that enemies count: "When a friend or foe dies".
   - **What the player gets.** "a skeleton minion rises to fight for him".
   - **The limit, and what happens at it.** Not "1 at a time" or "counts toward his cap", but
     "He cannot raise another while it lives".
   - **Exceptions, next to the word they limit.** Not "Dead summons do not count" at the end,
     but "a friend or foe (not a summoned one)".
3. Each text stands alone. If two skills share a limit, both state it. If a text can't reach the
   number, add it to that skill's data, with a test that the two match.
4. Say "20% less damage", not "-20% damage": `{-path}` drops the minus.
5. Update every star of the line, and check that each reads right with its own numbers.
6. Skill texts are at most 150 characters once numbers are filled in. Cut words, not facts.
7. Never "they" for one character: use he, she or the name.

Show the user the old and new text with the numbers filled in. Then run
`npx vitest run tests/skillText.test.ts tests/content.test.ts`.

Any change to a unit, item or faction text makes the saved even matches outdated. Run
`npm run match-model` once, after the last wording change.

## Example: Dig (Gravedigger, 1★)

- Before: "Digs up a skeleton minion beside him (counts toward his cap)."
- After: "Digs up a skeleton minion nearby to fight for him. Does nothing while he has a living
  minion, from Dig or Grave Robber."
