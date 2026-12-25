/**
 * The log (spec 0165): errors go to `logs/main.log`, and the player may send it to us. So neither the log nor
 * what "Report a problem" copies holds the home folder or a Steam ID.
 */
import { appendFileSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { arch, homedir, release, type, version } from 'node:os';
import { join } from 'node:path';
import { format } from 'node:util';

/** A full file makes room for a new one; the last three are kept. */
const FULL = 1_000_000;
const NAMES = ['main.log', 'main.1.log', 'main.2.log'] as const;

/** One entry is never longer than this. */
const LONGEST = 8000;

const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Takes the home folder and every Steam ID out of a text. */
export function clean(text: string, home = homedir()): string {
  let out = text;
  if (home.length > 1) {
    const slashed = home.replaceAll('\\', '/');
    // As Windows writes it, inside JSON, and in an address.
    const ways = [home.replaceAll('\\', '\\\\'), home, slashed, encodeURI(slashed)];
    out = out.replace(new RegExp(ways.map(literal).join('|'), 'gi'), '~');
  }
  return out.replace(/(?<!\d)\d{17}(?!\d)/g, '<id>');
}

export interface Log {
  readonly dir: string;
  write(text: string): void;
}

/** Written at once, so the last words before a crash are there too. A log that can't be written is no trouble. */
export function openLog(dir: string, full = FULL): Log {
  const [now, ...older] = NAMES.map((name) => join(dir, name)) as [string, ...string[]];
  const makeRoom = (): void => {
    if ((statSync(now, { throwIfNoEntry: false })?.size ?? 0) < full) return;
    const files = [now, ...older];
    for (let i = files.length - 1; i > 0; i--)
      if (statSync(files[i - 1]!, { throwIfNoEntry: false })) renameSync(files[i - 1]!, files[i]!);
  };
  return {
    dir,
    write(text) {
      try {
        mkdirSync(dir, { recursive: true });
        makeRoom();
        // Cleaned before it is cut, or half a Steam ID could stay.
        appendFileSync(now, `${new Date().toISOString()} ${clean(text).slice(0, LONGEST)}\n`);
      } catch {
        // Nowhere left to say it.
      }
    },
  };
}

/** Everything the shell and its libraries complain about goes to the log as well. */
export function logConsole(log: Log): void {
  for (const level of ['error', 'warn'] as const) {
    const say = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      say(...args);
      log.write(format(...args));
    };
  }
}

/** The graphics cards in Electron's `getGPUInfo('basic')`, the one in use first. */
export function cardsOf(info: unknown): string {
  const devices = (info as { gpuDevice?: unknown } | null | undefined)?.gpuDevice;
  const hex = (v: unknown): string => (typeof v === 'number' ? v.toString(16).padStart(4, '0') : '?');
  const names = (Array.isArray(devices) ? (devices as Record<string, unknown>[]) : [])
    .toSorted((a, b) => Number(b['active'] === true) - Number(a['active'] === true))
    .map((d) => {
      const name = [d['vendorString'], d['deviceString']].filter((s) => typeof s === 'string' && s !== '');
      const driver = typeof d['driverVersion'] === 'string' ? d['driverVersion'] : '';
      const id = `${hex(d['vendorId'])}:${hex(d['deviceId'])}`;
      return [...name, name.length > 0 ? `(${id})` : id, ...(driver ? [`driver ${driver}`] : [])].join(' ');
    });
  return names.join(', ') || 'unknown';
}

/** What "Report a problem" copies. */
export function reportText(gameVersion: string, gpuInfo: unknown): string {
  // On Linux `version()` is only the day the kernel was built.
  const system = process.platform === 'win32' ? version() : type();
  return clean(
    [
      `Marchwright ${gameVersion}`,
      `System: ${system} ${release()} ${arch()}`,
      `Graphics card: ${cardsOf(gpuInfo)}`,
    ].join('\n'),
  );
}
