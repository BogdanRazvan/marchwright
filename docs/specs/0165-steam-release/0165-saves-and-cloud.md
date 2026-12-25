# 0165b. Saves and cloud

## Summary

The game writes plain files, and Steam copies one folder between computers (Steam Auto-Cloud). A run's file name carries its save version, so a
new version of the game never deletes a run it can't read.

## Data model

Under Electron's `userData` folder:

| File                                      | Holds                                                       | Cloud |
| ----------------------------------------- | ----------------------------------------------------------- | ----- |
| `saves/<account>/run.v<N>.json`           | the run, N is `RUN_STATE_VERSION`                           | yes   |
| `saves/<account>/daily.v<N>.json`         | the unfinished daily                                        | yes   |
| `saves/<account>/trial.json`              | trials open and chosen                                      | yes   |
| `saves/<account>/daily-scores.json`       | scores, first tries, unsent scores                          | yes   |
| `saves/<account>/history.json`            | the last 12 runs and which is active                        | yes   |
| `saves/<account>/achievements.json`       | ids earned                                                  | yes   |
| `saves/<account>/settings.json`           | speed, shake, numbers, report, calm motion, director camera | yes   |
| `saves/<account>/keys.json`, `audio.json` | key bindings, volumes                                       | yes   |
| `local/graphics.json`                     | quality, resolution, scale, frame cap                       | no    |
| `local/window.json`, `local/testing.json` | window, testing area setup                                  | no    |
| `local/account.json`                      | the last account used                                       | no    |

`<account>` is the Steam ID. Without Steam it is the last account used, else `offline`. The first start with Steam moves `offline` into the account if
the account has no files yet. Otherwise it merges the highest trial, the achievements and the daily scores, keeps the account's run, and leaves the offline run where it is, with a notice.

**Writing**: the page's `store` holds all files in memory, answers reads at once and sends each write to main in order. Main writes a temporary
file, forces it to disk (fsync), keeps the previous version as `.bak` and renames the new one into place. Deleting a file deletes its `.bak`. A file that doesn't parse is read from its `.bak`. Main alone writes
`achievements.json`, on `unlock`. Closing the window waits for `flush`,
for two seconds at most.

**Cloud**: Auto-Cloud syncs `saves/<account>/*.json` for both systems. `.bak` and temporary files don't match. When two computers disagree, Steam asks the player.

## Old runs

`src/core/run/migrations.ts` holds one pure step per version: `MIGRATIONS[n]` turns a version `n` run into `n + 1`. `loadSave` runs the steps in order and then
`checkRun`. A missing step gives `OUTDATED`, as today.

On start the game looks for the newest run file it can open:

| Found                                         | What happens                                                                                                               |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| This version                                  | Continue works                                                                                                             |
| Older, and it converts                        | saved as this version, then the old file is removed                                                                        |
| Older, and a step is missing                  | the file stays, and the title says "Your run needs an older version. Pick the branch X in Steam's Betas tab to finish it." |
| Any, but it fails `checkRun` or doesn't parse | the file is renamed to `run.v<N>.broken.json` and never deleted by the game. The title says the run couldn't be loaded     |
| Newer                                         | the file stays, with no notice                                                                                             |

- `FIRST_RELEASE` is the save version of the first public build. A test fails when a later version has neither a step nor an entry in `BREAKS`, which maps
  a save version to its Steam branch.
- Each release adds a real save to `tests/fixtures/saves/`. A test loads them all.
- Dailies are converted too. One that can't be is dropped with a notice, since its day will have passed.
- The notice shows until a new run starts. The file stays after that.
- `src/ui/history.ts` finds a run's record by its id, seed and day, no longer by version, so a converted run keeps its one record.
- Trials, scores and the other shared files never depend on the version. From the first public build on, every reader keeps fields and values it doesn't know and
  writes them back. Players on an old branch share the same cloud folder, so anything dropped there would be lost everywhere.

**Value sourcing**:

| Value                     | Source                                                                         |
| ------------------------- | ------------------------------------------------------------------------------ |
| Account                   | the Steam ID from the Steam library, else `local/account.json`, else `offline` |
| Branch name in the notice | `BREAKS` at the version where the steps stopped, not the file's version        |
| The version of a kept run | its file name                                                                  |

**The browser** keeps its `localStorage` keys and splits settings the same way. It reads the old single settings entry once, so your own setup survives.

## Tests

- Kill the process while writing, and cut a save short by hand: the next start loads the last good save, verifies **AC-9**
- Each shared file with an unknown field keeps it after a read and a write, verifies **AC-10**
- A finished run deleted on one computer doesn't come back on the other, verifies **AC-8**
- Every example save loads or is in `BREAKS`, verifies **AC-10**
- A run that can't convert is still on disk after a new run starts, verifies **AC-10**
- Two accounts get two folders; `offline` moves only into an empty one, verifies **AC-11**
