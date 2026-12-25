# 0165. Electron packaging and Steam integration

**Date**: 2026-12-25
**Status**: In Progress

## Summary

Marchwright becomes a desktop game sold on Steam in Early Access, for Windows and Linux (Steam Deck included).
Electron (a tool that wraps a web game in its own window) runs the game you already have, and a small layer
connects it to Steam for cloud saves, achievements, a daily leaderboard and friend status. Old runs are converted
after updates instead of deleted. The first task is a small test of the risky parts, before anything else is built on them.

## Structure

The parts share the contracts on this page. Build them in the order of the build plan.

- [0165-desktop-shell.md](0165-desktop-shell.md): the window, security, start without Steam, log and report button.
- [0165-saves-and-cloud.md](0165-saves-and-cloud.md): save files, Steam Cloud, converting old runs.
- [0165-achievements.md](0165-achievements.md): the 25 achievements and friend status.
- [0165-daily-board.md](0165-daily-board.md): the daily run on a Steam leaderboard.
- [0165-builds.md](0165-builds.md): packaging, the GitHub build and the upload to Steam.

## Requirements

**User stories**:

- As a player, I want to install and play from Steam, so that the game works like my other games.
- As a player, I want my runs and progress on every computer, and safe after updates.
- As a player, I want achievements and a fair daily table, so that I have goals beyond one run.
- As the developer, I want to ship an update with one button, so that Early Access can move fast.

**Acceptance criteria**:

_Shell_

- **AC-1**: The game starts from Steam on Windows and Linux and plays a full run with no network connection.
- **AC-2**: The first start is borderless fullscreen. F11, Alt+Enter and a setting switch to a window, and the choice, size and
  position are remembered on that machine. The window is never smaller than 1280x720. The title and the menu have a Quit button.
- **AC-3**: Started outside Steam, the game relaunches through Steam, which opens Steam if it is closed. If Steam can't be reached, the game plays normally
  with local saves. Achievements earned meanwhile unlock on the next start with Steam.
- **AC-4**: A second copy never opens: it brings the first window to the front.
- **AC-5**: The Steam build shows no testing area. The launch option `--testing` brings it back.
- **AC-6**: Errors go to a log file. "Report a problem" opens its folder and copies the version, system and
  graphics card. Nothing is sent, and neither holds the player's Steam ID or home folder path.
- **AC-7**: On a Steam Deck at 1280x800 a whole run can be played with the shipped controller layout, and no text is under 9 pixels.

_Saves_

- **AC-8**: Runs, trials, daily scores, history, achievements, key bindings, sound and gameplay settings follow the player through
  Steam Cloud, between Windows and Linux too. Graphics and window settings stay on each machine.
- **AC-9**: Closing the game or losing power never leaves a broken save: at worst the last action is lost.
- **AC-10**: After an update that changes the save format, an unfinished run is converted and goes on. If it can't be, its file is
  kept, and the title names the Steam branch that still opens it.
- **AC-11**: While Steam is connected, two Steam accounts on one computer never see each other's saves. Without Steam the game
  opens the last account's.

_Steam features_

- **AC-12**: Each of the 25 achievements unlocks once, when its condition is met. Practice runs unlock nothing.
- **AC-13**: Friends see the act and warlord being played, the daily run, or the menu.
- **AC-14**: The daily run changes at midnight UTC for everyone.
- **AC-15**: Only the first try of a day goes on the leaderboard, on a table for that day and game version. An update on the same day
  gives no second ranked try. Later tries still count for your own best.
- **AC-16**: The daily panel shows the top 10, your rank and your friends. With no connection it says so, and the daily is still playable.
  A score that couldn't be sent goes out on a later start.

_Builds_

- **AC-17**: One manual GitHub action runs `npm run check`, builds both systems and uploads to a private Steam branch. It never changes
  what the public plays, and a failed check stops it.
- **AC-18**: The Steam login never appears in the repo or in a build log.
- **AC-19**: `npm run dev`, the tests and the command line tools work as before, without Steam or Electron running.

## Decision

**Chosen option**: Option 1: Electron, with `steamworks-ffi-node` in the main process behind `Platform.ts`.

The page never talks to Steam or to files. It asks a small bridge, and only Electron's main process does the work.

**Implementation skills**: `game-text` (`.agents/skills/game-text/`) for achievement names, notices and friend status.

### Shared contracts

`window.desktop` is the bridge from `electron/preload.ts`. It is missing in the browser, and that is how the game knows where it runs.

| Call           | Input                              | Output                                                                               | On failure                                            |
| -------------- | ---------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `boot`         | none                               | version, platform, steam (true or false), testing, window mode, files (name to text) | the window doesn't open and an error dialog says why  |
| `write`        | file name, text or null to delete  | nothing                                                                              | logged, and the page shows a "could not save" notice  |
| `flush`        | none                               | done, once every write is on disk                                                    | logged                                                |
| `unlock`       | achievement id                     | nothing                                                                              | stays in the local list and is sent on the next start |
| `presence`     | state, act, warlord                | nothing                                                                              | ignored                                               |
| `board.submit` | table name, score                  | `posted`, `already` or `offline`                                                     | the score stays pending                               |
| `board.read`   | table name                         | top 10, your row, friends                                                            | `offline`                                             |
| `report`       | none                               | nothing                                                                              | a toast                                               |
| `window`       | `fullscreen`, `windowed` or `quit` | nothing; a `windowChanged` event follows, also after F11                             | logged                                                |
| `log`          | error text                         | nothing                                                                              | ignored                                               |

Main checks every input: file names against a fixed list and the pattern for run and daily files, achievement ids against the content list, table names against a pattern,
scores as whole numbers from 0 up. Anything else is refused and logged.

`Platform` (`src/platform/Platform.ts`) grows to match: `presence`, `board`, and a `store` with `get`, `set`, `remove` and `list` that answer at once.
The browser version backs `store` with `localStorage` and answers `offline` for the board.

**Key invariants**:

- Nothing in `src/core` knows about Steam, Electron or files.
- The game never waits on Steam to start, save or play.
- The browser version is for development and tests only. It is never published.
- Only `electron/` imports `electron` or `steamworks-ffi-node`. ESLint enforces it.
- Library versions are pinned exactly.

**Security model**: one local player, no server, no accounts of our own. The only personal data is the Steam ID and friends' names, shown on
screen and never logged. Scores can be faked by a determined player; that is accepted (see _Consequences_).

## Rationale

Reasoning and options: see [rationale.md](rationale.md).

## Build plan

No build approach is on record, so this uses thin end to end slices: a rough version of the whole path first, then each part made solid.

1. **Test the risky parts** with Valve's public test app (ID 480), in a throwaway window running the real game: overlay (Shift+Tab), one
   unlock, one leaderboard write and read with player names, frame rate. On Windows, Linux and inside Steam's Linux runtime.
   Also start it with Steam closed, offline and not installed, and see whether `--testing` survives a relaunch. Write the results in `rationale.md`. Stop and come back to this spec if the library fails, or the overlay fails on Windows. Desktop Linux ships without the overlay (decided 2026-12-25, see _Results of task 1_ in `rationale.md`). For **AC-1**, **AC-12**, **AC-16**
2. The shell: `electron/main.ts`, `preload.ts`, the `app://` address, single copy, window modes, Quit, for **AC-1**, **AC-2**, **AC-4**, **AC-19**
3. Packaging of both systems with `npm run desktop:build`, for **AC-1**
4. The `store` seam: settings, keys, audio, history and saves all go through it, for **AC-8**, **AC-19**
5. Save files: atomic writes, a folder per Steam account, flush on close, for **AC-9**, **AC-11**
6. Converting old runs, with a saved example of each released version in the tests, for **AC-10**
7. Steam start: relaunch, connect, go on without it, for **AC-3**
8. The achievement rules and their tests, then the unlocks, for **AC-12**, **AC-3**
9. Friend status, for **AC-13**
10. The UTC day, first try tracking and the daily table, for **AC-14**, **AC-15**, **AC-16**
11. Log, report button and hidden testing area, for **AC-5**, **AC-6**
12. Small text and the fixed extra keys, for **AC-7**
13. The GitHub action and the Steam upload, for **AC-17**, **AC-18**
14. The Steam Cloud setup and a test between two computers, for **AC-8**, **AC-11**
15. The Steam Deck controller layout and a full run on a Deck, for **AC-7**

Tasks 1 to 12 can be built with app 480 before your Steamworks account is verified. Tasks 13 to 15, and the final check of 7 to 10, need your own app ID.

## Consequences

**Positive**:

- The game, its tests and its tools stay one codebase.
- Players keep their runs through Early Access updates.
- No server to run or pay for.

**Negative / tradeoffs**:

- The download is far bigger than the game: Electron brings a whole browser.
- After the first release, every save format change needs a conversion and a test, or a branch kept on Steam.
- Leaderboard scores come from the player's machine, so cheats are possible. You can delete entries in Steamworks.
- `steamworks-ffi-node` is still version 0.x with few maintainers. The bridge keeps a swap inside `electron/`.
- On desktop Linux, Shift+Tab doesn't open Steam's overlay. Nothing in the game may depend on it.
- Electron needs regular updates, because it carries a browser's security fixes.

**Neutral**:

- Spec 0164's local day becomes a UTC day, in the browser too.
- The README says old saves are migrated. That is wrong today, and task 6 makes it true.

## Follow-up

- [ ] You: make the GitHub repo private before the Steam files are added. Copies made while it was public stay out there.
- [ ] You: put a password on the `beta` branch in Steamworks, or anyone can pick it.
- [ ] You: write the store page, and the AI disclosure for any art, sound or text that AI made.
- [ ] You: draw or approve 25 achievement icons, each in colour and grey.
- [ ] Later, each with its own spec: full controller support, a demo, macOS.
