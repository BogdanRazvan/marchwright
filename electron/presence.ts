/** What Steam friends read under the player's name (spec 0165). The texts themselves are in `steam/presence.vdf`. */
import { warlords } from '../src/content/warlords';

/** Steam's keys. An empty one is cleared: Steam shows nothing at all when a text names a key that isn't set. */
export interface Status {
  readonly act: string;
  readonly warlord: string;
  /** The text to show. Last, so the keys it names are already there. */
  readonly steam_display: string;
}

/** Null for anything the game never sends. */
export function statusOf(now: unknown): Status | null {
  if (typeof now !== 'object' || now === null) return null;
  const { state, act, warlord } = now as Readonly<Record<string, unknown>>;
  if (state === 'menu') return { act: '', warlord: '', steam_display: '#Menu' };
  if (state === 'daily') return { act: '', warlord: '', steam_display: '#Daily' };
  if (state !== 'run' || typeof act !== 'number' || !Number.isInteger(act) || act < 1 || act > 99)
    return null;
  if (warlord === null) return { act: String(act), warlord: '', steam_display: '#Act' };
  const leader = warlords.find((w) => w.id === warlord);
  return leader ? { act: String(act), warlord: leader.id, steam_display: '#Act_Led' } : null;
}
