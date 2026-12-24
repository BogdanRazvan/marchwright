---
name: game-text
description: 'Write or improve any text a player reads in Marchwright: skills, passives, faction bonuses, items, events. Use when a text is unclear, or when adding or changing one.'
---

# Game text

Write for a player who has never seen the unit.

1. Read what the code does first: the data, then its effect in `src/core/battle/simulate.ts`.
   Find who it affects, when, the limit, what does not count, and the order: an enemy killed
   by the hit itself can miss an effect that lands after the damage.
2. Say these in plain sentences:
   - **When and who.** "A unit dies" hides that enemies count: "When a friend or foe dies".
   - **What the player gets.** "a skeleton minion rises to fight for him".
   - **The limit, and what happens at it.** Not "1 at a time" or "counts toward his cap", but
     "He cannot raise another while it lives".
   - **Exceptions, next to the word they limit.** Not "Dead summons do not count" at the end,
     but "a friend or foe (not a summoned one)".
   - **All of them or only some.** When a skill hits several units, say how many get the
     effect: "Only 1 can live at once".
   - **The effect, not just its name.** "Puts his Grave Mark on them" sends the player to
     another text. Say what happens: "Survivors that die within 4s rise".
   - **When it starts.** Not "At the start", but "When combat begins".
   - **A change of state.** Not "and is untouchable", but "and becomes untouchable".
   - **The final number.** Not "or 100% more", but "or 320 magic damage". For damage under half
     health, use the token `{0.0.lowHpAmount}`.
   - **Damage over time, always the same way.** Not "2 frost", "frost (20 damage/s)" or "2 burns of
     22%/s", but "40 frost/s for 3s": write `[frost:{path.perSec}] for [time:{path.durationSec}s]`,
     and the same for `burn`, `poison` and `bleed`. It adds up all the stacks. If it shows a %, the
     text must say "of attack damage". Only stacks that deal no damage may be a bare count:
     "3 frost stacks".
   - **What happens, not the skill's name as a verb.** Not "Harpoons the farthest enemy", but
     "Throws a harpoon at the farthest enemy".
   - **What an object does when it goes off.** Not "the rest hit enemies", but "the runes
     explode and hit enemies next to them".
3. Each text stands alone. If two skills share a limit, both state it. If a text can't reach the
   number, add it to that skill's data, with a test that the two match.
4. Say "20% less damage", not "-20% damage": `{-path}` drops the minus.
5. Update every star of the line, and check that each reads right with its own numbers.
6. Skill texts are at most 150 characters once numbers are filled in. Cut words, not facts.
7. Never "they" for one character: use he, she or the name.
8. Show any text with `[kind:words]` marks through `MarkedText`, or the player sees the raw code.

Show the user the old and new text with the numbers filled in. Then run
`npx vitest run tests/skillText.test.ts tests/traitText.test.ts tests/content.test.ts`.

Any change to a unit, item or faction text makes the saved even matches outdated. Run
`npm run match-model` once, after the last wording change.

## Example: Volley of Bones (Bone Archer, 1★)

- Before: "Shoots the 3 nearest enemies for 70 damage each and puts his Grave Mark on them
  for 4s."
- After: "Shoots the 3 nearest enemies for 70 damage each. Survivors (not summoned) that die
  within 4s rise as his skeleton archers. Only 1 can live at once."
