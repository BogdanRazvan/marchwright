# 0165d. Daily leaderboard

## Summary

Each day and game version has its own Steam table. Only your first try goes on it, because the run is the same every time. This changes two
choices of [0164](../0164-daily-run.md): the day is now UTC, and there is an online table.

## Data model

`DayScore` grows. Old entries still read, with the new fields missing.

| Field      | Type                              | Meaning                                      |
| ---------- | --------------------------------- | -------------------------------------------- |
| `best`     | number or null                    | as today                                     |
| `tries`    | number                            | as today                                     |
| `finished` | true or false                     | a try ended in a win or a loss, not given up |
| `first`    | number or null                    | the first try's score, once it ends          |
| `version`  | text                              | the game version the first try started on    |
| `sent`     | `pending`, `posted` or `unranked` | where the first try's score is               |

**States**: none, then `pending` when the first try ends, then `posted` once Steam has it. `unranked` if the game was updated during that try, if its run could not be converted, or if the day had
tries from before this feature.

## Rules

- **Table name**: `daily_<day>_<version>`, for example `daily_2027-03-01_0.3.1`. Highest first, whole numbers. The game creates it if it's missing.
- **First try**: the try that starts while `tries` is 0. Giving it up, or starting another try over it, ends it with the score it had reached,
  which also counts for `best`. So `startDaily` scores an unfinished daily for its own day before it overwrites it, and the title's "without a score" text changes.
- **Before sending**, the game asks Steam for your row. If there is one, it sends nothing and marks the score `posted`. The panel always shows Steam's
  row as your ranked score. So deleting the local file doesn't give a second chance.
- **An update on the same day** gives no new ranked try. The panel shows the table of the version you were ranked on, else the current version's, with the version in its heading.
- **Pending scores** go out on each start with Steam, to the table of their own day and version.
- **The day** is `dayOf` in UTC. The panel shows when the next daily starts, in the player's own time.
- **Copied results** get the version, so two players can see why their runs differ.

**The panel**: Top 10, Friends, and your own row with your rank. States: loading, empty ("No scores yet today"), offline ("Steam isn't connected. Your score will be sent later."), and
unranked ("The game was updated during this run, so it isn't ranked."). It reads the table when opened and after sending, never on a timer.

**Value sourcing**:

| Value        | Source                                                                         |
| ------------ | ------------------------------------------------------------------------------ |
| Score        | `dailyScore` in `src/core/daily.ts`                                            |
| Day          | `Platform.now()`, read as UTC                                                  |
| Version      | `boot.version`                                                                 |
| Rank, rows   | the Steam table                                                                |
| Player names | the Steam library's friends calls; "Unknown player" until Steam sends the name |

## Tests

- 23:59 and 00:00 UTC give different days, whatever the time zone, verifies **AC-14**
- A better second try changes `best` but not `first`, and sends nothing, verifies **AC-15**
- A first try finished offline is `pending`, then `posted` once, verifies **AC-16**
- A first try started on one version and finished on another is `unranked`, verifies **AC-15**
