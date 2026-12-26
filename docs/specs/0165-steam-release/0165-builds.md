# 0165e. Builds and upload

## Summary

A button in GitHub checks the game, builds it on Windows and Linux and uploads it to a private Steam branch. You make it public yourself in Steamworks.

## Design

**Packaging**: `electron-builder` with the plain folder target for 64 bit Windows and 64 bit Linux. No installer and no auto update, because Steam does both. The koffi files
(the native part of the Steam library) stay outside the packed archive, or they can't load. The build holds `dist`, the compiled `electron/` files, the
licences of the art, fonts and packages, and the Steam files.

**Steam files**: `steam_api64.dll` and `libsteam_api.so` from the SDK live in `vendor/steam/`, only once the repo is private. The rest of the SDK is never committed.

**Scripts**:

| Script                  | Does                                         |
| ----------------------- | -------------------------------------------- |
| `npm run desktop`       | the dev server inside Electron, with app 480 |
| `npm run desktop:build` | builds this system into `release/`           |

**The action** (`.github/workflows/steam.yml`), started by hand with a branch name, `beta` by default:

1. `npm ci` and `npm run check`.
2. Build on `windows-latest` and `ubuntu-latest`. Each build starts once with `--smoke`, which skips Steam, opens the title, writes a save and exits with 0 or 1.
   Linux runs it under a virtual display with software graphics.
3. Hand the Linux build over as a tar file, because GitHub's own transfer drops the mark that lets a file run. Check that mark before the upload.
4. Upload both with Valve's `steamcmd`, called from our own script, as two depots (one per system) of one app.

It uploads only to branches on a list in the workflow (`beta` at first), so it can't reach the public or replace a branch kept for old runs. It builds only from `main`,
and refuses a `version` it has already uploaded, because the daily tables depend on it. A git tag per upload records that.

**Configuration required** (a GitHub environment named `steam`):

- `STEAM_BUILD_USER` (secret): a separate Steam account that may only upload builds for this app
- `STEAM_CONFIG_VDF` (secret): that account's saved login, in base64. It expires now and then, and must then be made again
- `STEAM_APP_ID`, `STEAM_DEPOT_WINDOWS`, `STEAM_DEPOT_LINUX` (variables)

**Releasing**: raise `version` in `package.json`, run the action, play the `beta` branch, then set that build live in Steamworks. A save break
(see _Saves and cloud_) first keeps the current public build on its own branch.

**Going back**: set the previous build live in Steamworks. Runs saved by the newer version stay on disk until the player updates again.

**Linux**: the build runs in the Steam Linux runtime that task 1 tested. Chromium's sandbox may not start inside it. Turn it off only there, and only if task 1 shows it is needed.

## Tests

- A failing test stops the action before any upload, verifies **AC-17**
- A branch that isn't on the list and a version already uploaded are refused, verifies **AC-17**
- The log of a full run holds no login text, verifies **AC-18**
- `--smoke` passes on both systems, verifies **AC-1**
