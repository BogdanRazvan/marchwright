# 0165. Rationale

## Context

> ⚠️ Premise note: this covers five parts that could each have a spec. They stay together because they share one bridge, and each has its own page.

Marchwright is a web game: Vite, React and Three.js, about 53 MB of models and sound. Steam needs a program it can install and start. You work alone, develop on Linux and plan
to sell the game in Early Access while acts and features are still being added.

Four things in the code matter here:

- Run saves go through `src/platform/Platform.ts`. Settings, keys, sound, history and the testing area write to `localStorage` directly, and most of them read it while
  the modules load.
- `loadSave` drops every run from an older save version. The version is already 24, so formats change often.
- `achievements.unlock` exists, but nothing calls it.
- The daily run is the same for everyone on the same game version, and uses the player's own clock.

The GitHub repo was public when this was written.

## Options considered

### Option 1: Electron with steamworks-ffi-node

Electron ships its own browser, so the game looks and runs the same everywhere. The library calls Steam's files directly, with nothing to compile.

**Pros**:

- One browser engine to test, the same family as Chrome in development.
- The library lists all four features, and was updated on 2026-12-21.

**Cons**:

- A large download, and more memory used.
- The library is version 0.x. The Steam overlay in Electron is a known weak spot.

### Option 2: Electron with steamworks.js

The best known Steam library for web games.

**Pros**:

- More games and guides use it.

**Cons**:

- Last published in August 2024, and its README shows no leaderboards. A personal fork adds them, kept by one person.

### Option 3: Tauri

A small shell that uses the browser already on the system.

**Pros**:

- A much smaller download.

**Cons**:

- A different browser engine on each system. On Linux and Steam Deck that is WebKit, a risk for a heavy WebGL game.
- Adds Rust to a TypeScript project.

## Rationale

Option 1 fits one developer best: the game already works in this browser engine, and nothing new has to be learned except Electron itself. The daily leaderboard ruled out
Option 2. Steam Deck ruled out Option 3. The library's youth is the main risk, so it sits in one file, its version is pinned, and task 1 tests it first.

Smaller calls:

- **Auto-Cloud over the Cloud API**: plain files work without Steam and need no sync code.
- **The save version in the file name**: an older branch then finds its own run, and a new run can't overwrite it.
- **`app://` over `file://`**: web workers and model loading need a real address.
- **`electron-builder` over Forge**: we need a plain folder and no installers, and it unpacks native files.
- **A table per version**: a balance change gives a different run, so the scores can't be compared.
- **Our own upload script over a ready made action**: the Steam login then never passes through someone else's code.

## Results of task 1

**Not finished.** Run on 2026-12-25 with Electron 45.8.2, `steamworks-ffi-node` 0.13.0 and app 480, on Linux Mint 22.3 (X11, Radeon RX 9070).
The Steam file (`libsteam_api.so`) was borrowed from an installed game, for this test only.

| Check                                        | Linux                                                                          | Steam Linux runtime (sniper)   | Windows |
| -------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------ | ------- |
| The game loads from `app://`, page sandboxed | yes                                                                            | yes, sandbox flags left alone  | not run |
| Connect to Steam                             | yes, about 50 ms                                                               | yes, about 50 ms               | not run |
| Unlock                                       | yes, read back as unlocked, then cleared                                       | not run                        | not run |
| Leaderboard: create, write, read             | yes                                                                            | not run                        | not run |
| Player names                                 | yes, for 10 strangers at once                                                  | not run                        | not run |
| WebGL 2 on the graphics card                 | yes                                                                            | yes, also with the flags below | not run |
| Overlay                                      | **fails**, see below                                                           | not run                        | not run |
| Frame rate                                   | title only: 60 a second, on a machine with a 144 Hz screen. No battle measured | not run                        | not run |

**Overlay**: Steam's overlay library was loaded by hand, not by starting from Steam. "Opened by code" means the game calls `activateGameOverlay`.

| Setup                                             | Steam says it is on | Opened by code                     | Shift+Tab (sent by a script)      |
| ------------------------------------------------- | ------------------- | ---------------------------------- | --------------------------------- |
| Plain Electron                                    | no                  | not checked by eye                 | no, the page got the keys         |
| `in-process-gpu` and `disable-direct-composition` | yes                 | **yes, drawn over the game**       | no                                |
| `in-process-gpu` with Vulkan                      | no                  | no                                 | no                                |
| `in-process-gpu` with `use-angle=gl`              | yes                 | our window was covered, no result  | our window was covered, no result |
| The library's own overlay window                  | yes                 | Steam says it opened, nothing seen | no                                |

You then tried it by hand, with the `in-process-gpu` setup. Shift+Tab alone gave no overlay. With the game catching Shift+Tab and opening the overlay by code,
Steam said it opened, but a picture of the window taken afterwards showed no overlay, and the game still got the keys and clicks. Steam never said it closed.

So on desktop Linux the overlay **fails** in this setup: it was drawn once, not reliably, and it doesn't take the input. Not tried: starting the game from Steam itself,
Windows, and a Steam Deck. If the flags stay, the page reload after a graphics crash has to go (see _Desktop shell_).

**Likely cause**: Steam's overlay library watches Xlib's functions for reading keys and clicks, but not XCB's (checked in the names it replaces). Electron's program uses XCB's.
The library's own overlay window reads keys through Xlib, and in a test it did get a real key press. A click on it moved the focus back to the game window, though, and Shift+Tab
hasn't been tested on it with the focus in the right place. The earlier "nothing seen" for that window came from a test that sent the keys to the wrong window.

**Decided on 2026-12-25**: you also tried the library's overlay window, with the game catching Shift+Tab, and no overlay appeared. The overlay is dropped on desktop Linux. Windows and Steam Deck are
still to be checked.

**Without Steam**: with no Steam files in the home folder, connecting fails in under 10 ms and the game still loads. Steam closed, Steam offline and the relaunch were not run,
and neither was `--testing` through a relaunch.

**Watch out**: an overlay call goes to every game running on that Steam account's computer, not just ours. Close other games before testing it.
