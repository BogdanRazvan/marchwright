# 0165a. Desktop shell

## Summary

Electron opens one window and shows the built game in it. The page is locked down, and everything that touches the computer or
Steam happens outside the page. The game also runs when Steam doesn't.

## Design

**Files**: `electron/main.ts` (start, window), `electron/preload.ts` (the bridge), `electron/steam.ts` (the only file that imports the Steam
library), `electron/files.ts` (saves), `electron/log.ts`. They get their own Vite build, and `tsconfig.json` and ESLint cover them.

**Start order** (main process):

1. Ask Steam whether to relaunch, and exit if it says yes. This comes before the lock, or the copy Steam starts would find the lock taken and exit too.
   Skip it in development, with `--no-steam` and with `--smoke`.
2. Take the single copy lock, else focus the first window and exit.
3. Connect to Steam. If the relaunch check or this step fails, log it and go on with `steam: false`.
4. Pick the save folder and read the files (see _Saves and cloud_).
5. Open the window. The page calls `boot` before it loads the rest of the game, because settings are read as modules load.

**Page address**: the game is served from `app://game/`, registered as a standard and secure scheme that `fetch` may use. `file://` would break workers and model
loading. Requests outside the build folder are refused.

**Locked down page**: `contextIsolation` and `sandbox` on, `nodeIntegration` off, a content security policy that allows only the game's own files, no
navigation away, no new windows, permission requests refused except writing to the clipboard.

**Window**: borderless fullscreen first. `local/window.json` keeps mode, size and position. A position on a screen that is gone goes
back to the main one. On desktop the Fullscreen switch in
`src/ui/screens/Menu.tsx` uses the bridge instead of the browser's own fullscreen, and follows `windowChanged`.

**Testing area**: shown when `import.meta.env.DEV` is true or `boot.testing` is.

**Log**: `logs/main.log`, 1 MB, the last three kept. It takes main process errors, page errors and unhandled rejections. The home folder is
replaced by `~` and every 17 digit number (a Steam ID) by `<id>`.

**Steam Deck**: the layout is made in Steam's own editor and published as the default. The trackpad and the touch screen move the pointer, and buttons
press fixed extra keys: each action in `src/ui/keys.ts` gets one that players can't
see, change or bind to something else. Players report that Steam's editor refuses F13 to F24, so they are F1 to F10, Insert and Delete (`FIXED_KEYS`). So a player's own keys never break the layout.

**Small text**: the game is drawn at 1920x1080 and scaled, so a Deck shows it at two thirds. No `font-size` goes under 14px, and a test reads the CSS for it. The limit in
`src/ui/fit.ts` changes from a fixed 0.6 to `9 / (14 × stage scale)`, never under 0.6 or over 1. Below it a dialog scrolls. Check every screen at 1280x800 and 1920x1080.

**Value sourcing**:

| Value         | Source                                                |
| ------------- | ----------------------------------------------------- |
| Version       | `version` in `package.json`, put in at build time     |
| Steam app ID  | the build variable `STEAM_APP_ID`; 480 in development |
| Graphics card | Electron's `app.getGPUInfo('basic')`                  |
| System        | Node's `os` module                                    |

**Decided here**:

- The Steam callbacks run on a timer in main, every 100 ms, so unlocks and leaderboards don't depend on the page.
- If the graphics process crashes, reload the page once. If the overlay on Windows turns out to need graphics inside the main process, this can't work there, so drop it on Windows only.
- Desktop Linux has no Steam overlay, so its build sets no overlay flags and doesn't use the library's own overlay window. On Windows, flags are set only if task 1 proves they help.

## Tests

- With `--no-steam`: starts, plays, saves, starts again and continues, verifies **AC-3**
- Started from its folder with Steam closed: Steam opens and one game window follows, verifies **AC-3**, **AC-4**
- A rebound key leaves the fixed extra key working, verifies **AC-7**
- The bridge refuses an unknown file name, achievement and table, verifies the shared contracts
- A log with a home path and a Steam ID in the error text holds neither, verifies **AC-6**
