# Steam setup, step by step

What only you can do for spec 0165 (tasks 13 to 15): it needs your Steamworks account, your own app ID and a Steam Deck. The code for all of it is in the repo.
Do the parts in this order.

## 1. The repo and Valve's files

1. Make the GitHub repo private. Copies made while it was public stay out there.
2. From the Steamworks SDK, copy `redistributable_bin/win64/steam_api64.dll` and `redistributable_bin/linux64/libsteam_api.so` into
   `vendor/steam/redistributable_bin/`, in the same folders.
3. Delete the `vendor/steam` line from `.gitignore`, and commit those two files. Nothing else from the SDK goes in the repo.

## 2. The app in Steamworks

1. Make two depots: one for Windows, one for Linux (64 bit both). Add both to the packages you test and sell with.
2. Installation, General: two launch options. `Marchwright.exe` for Windows, `marchwright` for Linux and SteamOS.
3. SteamPipe, Builds: make the branch `beta`, with a password.
4. Achievements: `npm run steam:achievements` prints the list. Each needs its icon in colour and in grey.
5. Community, Rich Presence: upload `steam/presence.vdf`.
6. Publish.

## 3. The upload from GitHub

1. Make a new Steam account just for uploads. In Steamworks give it only "Edit App Metadata" and "Publish App Changes To Steam", for this app only.
2. On your own computer, sign in with it once: `steamcmd +login <account>`, then the password and the Steam Guard code, then `quit`.
3. Turn the saved login into one line: `base64 -w0 ~/Steam/config/config.vdf` on Linux. Anyone who has this text can sign in as that account.
4. On GitHub, Settings, Environments: make `steam`, and allow only the branch `main`. GitHub's free plan has no environments in a private repo; there, put the
   same names under Settings, Secrets and variables, Actions.

| Name                  | Kind     | Holds                     |
| --------------------- | -------- | ------------------------- |
| `STEAM_BUILD_USER`    | secret   | the upload account's name |
| `STEAM_CONFIG_VDF`    | secret   | the line from step 3      |
| `STEAM_APP_ID`        | variable | your app ID               |
| `STEAM_DEPOT_WINDOWS` | variable | the Windows depot's ID    |
| `STEAM_DEPOT_LINUX`   | variable | the Linux depot's ID      |

**To release**: raise `version` in `package.json` and push. Then GitHub, Actions, Steam, Run workflow. It checks the game, builds both systems, uploads them and
sets them live on `beta`. Play that branch, then set the same build live for everyone in Steamworks yourself.

When the upload says the login failed, the saved login has run out: do steps 2 and 3 again.

**First run, check**:

- [ ] A branch other than `main` is refused in the first job (AC-17)
- [ ] The same version a second time is refused (AC-17)
- [ ] The upload's log has neither the account's name nor its login (AC-18)
- [ ] The game starts from Steam on Windows and on Linux, and plays with the network off (AC-1)

## 4. Steam Cloud

Steamworks, Application, Steam Cloud. Set 10 MB (10485760 bytes) and 100 files for each user, and tick "Enable cloud support for developers only" at first.

One root path:

| Field          | Value                              |
| -------------- | ---------------------------------- |
| Root           | `WinAppDataRoaming`                |
| Subdirectory   | `marchwright/saves/{64BitSteamID}` |
| Pattern        | `*.json`                           |
| OS restriction | `[Cross-Platform]`                 |
| Recursive      | off                                |

One root override, because Linux keeps the same folder in `~/.config`:

| Field            | Value               |
| ---------------- | ------------------- |
| Original root    | `WinAppDataRoaming` |
| OS               | Linux               |
| New root         | `LinuxHome`         |
| Add/Replace path | `.config`           |
| Replace path     | off                 |

`local/` and `logs/` lie outside that folder, so window and graphics settings and the log stay on each computer. Backups end in `.bak` and don't match.

Publish, then in Steam's console (`steam://open/console`) run `testappcloudpaths <app ID>` and `set_spew_level 4 4`, and start the game. End with
`testappcloudpaths 0` and `set_spew_level 0 0`.

**Between two computers, one Windows and one Linux, check** (wait for the cloud icon each time):

- [ ] A run started on one goes on on the other, both ways (AC-8)
- [ ] Trials, history, keys, sound and settings come along; graphics and window size don't (AC-8)
- [ ] A run finished on one doesn't come back on the other (AC-8)
- [ ] Play on both with the network off: Steam asks which to keep (AC-8)
- [ ] A second Steam account on the same computer sees none of the first one's saves (AC-11)

Then untick the developers only box and publish.

## 5. The Steam Deck layout

Make it in Steam's own editor on the Deck, in Game Mode, from an empty keyboard and mouse template. The keys F1 to F10, Insert and Delete always work, whatever keys the
player chooses (`FIXED_KEYS` in `src/ui/keys.ts`). This is a proposal, so change what feels wrong:

| Button         | Sends        | Does                           |
| -------------- | ------------ | ------------------------------ |
| Right trackpad | mouse        | the pointer                    |
| R2, A          | left click   | press; hold to drag            |
| L2             | right click  | right click                    |
| Left trackpad  | scroll wheel | scroll, zoom                   |
| B, Menu        | Escape       | back, the menu                 |
| X              | F6           | fight                          |
| Y              | F9           | pause and resume               |
| L1             | F7           | normal speed                   |
| R1             | F8           | fast speed                     |
| D pad up       | F1           | character library              |
| D pad left     | F3           | warband                        |
| D pad right    | F4           | item recipes                   |
| D pad down     | Delete       | damage report                  |
| L4             | F10          | skip to the end                |
| R4             | Insert       | continue after the fight       |
| L5             | Space        | throw, drop, fire in the games |
| Left stick     | arrow keys   | aim and tilt in the games      |
| View           | F2           | mute                           |

Export it as the game's official layout (Steamworks, Steam Input: a custom configuration, for the Steam Deck).

**On the Deck, check**:

- [ ] A whole run, from the title to its summary, with only the Deck's own controls (AC-7)
- [ ] The same after changing a few shortcuts in Settings: every button still works (AC-7)
- [ ] The text can be read on every screen (AC-7)
- [ ] The seed field opens the Deck's keyboard with Steam and X
