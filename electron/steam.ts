/**
 * Steam (spec 0165), and the only file that imports its library. The game never needs it: whatever goes wrong
 * here is logged, and the game starts without Steam.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { SteamworksSDK } from 'steamworks-ffi-node';
import type { Board } from '../src/platform/board';
import { isAccount } from './account';
import { openBoard } from './board';
import type { Status } from './presence';

/** Valve's public test app, for development. Relaunching it would start Valve's own game. */
export const TEST_APP = 480;

/** How often Steam gets to deliver what it has for us. */
const CALLBACKS_MS = 100;

const LIBRARY = process.platform === 'win32' ? 'win64/steam_api64.dll' : 'linux64/libsteam_api.so';

const complain = (what: string, e: unknown): void =>
  console.error(`${what}: ${e instanceof Error ? e.message : String(e)}`);

/** Loads Valve's file from a folder laid out like the Steamworks SDK. Null when it isn't there or won't load. */
export async function loadSteam(folder: string): Promise<SteamworksSDK | null> {
  try {
    if (!existsSync(join(folder, 'redistributable_bin', LIBRARY)))
      throw new Error(`${LIBRARY} is not in the Steam folder`);
    // Loaded here and not at the top, so a library that won't load can't stop the game.
    const { SteamworksSDK } = await import('steamworks-ffi-node');
    const sdk = SteamworksSDK.getInstance();
    sdk.setSdkPath(folder);
    return sdk;
  } catch (e) {
    complain('playing without Steam', e);
    return null;
  }
}

/** Whether this computer has Steam, looked up where Valve's library looks for it. */
export function steamInstalled(home = homedir()): boolean {
  if (process.platform !== 'win32') return existsSync(join(home, '.steam', 'root', 'steam.sh'));
  try {
    const reg = join(process.env['SystemRoot'] ?? 'C:\\Windows', 'System32', 'reg.exe');
    const found = execFileSync(reg, ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamExe'], {
      encoding: 'utf8',
      stdio: 'pipe',
      windowsHide: true,
    });
    const exe = /SteamExe\s+REG_SZ\s+(.+)/.exec(found)?.[1]?.trim();
    return exe !== undefined && existsSync(exe);
  } catch {
    return false;
  }
}

/** Whether Steam now starts the game itself, opening first if it is closed. This copy must then go. */
export function relaunches(sdk: SteamworksSDK, appId: number, installed = steamInstalled): boolean {
  if (appId === TEST_APP) return false;
  try {
    // Valve's library says yes on a computer without Steam too, and then nothing would ever open.
    if (!installed()) return false;
    return sdk.restartAppIfNecessary(appId);
  } catch (e) {
    complain('could not ask Steam to start the game', e);
    return false;
  }
}

export interface Steam {
  /** The player's Steam ID. Never logged. */
  readonly id: string;
  /** Steam shows a popup the first time, and ignores it after that. */
  unlock(achievement: string): void;
  /** What friends see the player doing. */
  show(status: Status): void;
  /** The daily run's tables. */
  readonly board: Board;
  close(): void;
}

/** Null when Steam is closed, not installed, or nobody is signed in. */
export function connectSteam(sdk: SteamworksSDK, appId: number): Steam | null {
  try {
    if (!sdk.init({ appId })) throw new Error('it did not answer');
    const id = sdk.getStatus().steamId;
    if (!isAccount(id)) {
      sdk.shutdown();
      throw new Error('nobody is signed in');
    }
    const timer = setInterval(() => sdk.runCallbacks(), CALLBACKS_MS);
    return {
      id,
      unlock: (achievement) => {
        sdk.achievements
          .unlockAchievement(achievement)
          .catch((e: unknown) => complain('could not unlock an achievement', e));
      },
      show: (status) => {
        for (const [key, value] of Object.entries<string>({ ...status }))
          if (!sdk.richPresence.setRichPresence(key, value))
            return complain('could not set the friend status', key);
      },
      board: openBoard(sdk, id),
      close: () => {
        clearInterval(timer);
        sdk.shutdown();
      },
    };
  } catch (e) {
    complain('playing without Steam', e);
    return null;
  }
}
