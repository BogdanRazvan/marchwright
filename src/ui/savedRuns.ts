/** Which saved run the title offers, and what it says about one it can't open (spec 0165). */
import {
  loadSave,
  NEWER,
  OUTDATED,
  RUN_STATE_VERSION,
  serializeSave,
  type GameCtx,
  type RunState,
} from '../core';
import { getPlatform, type RunSlot, type SavedRun } from '../platform';
import { startedSince } from './history';

export interface FoundRun {
  readonly run: RunState | null;
  readonly notice: string | null;
}

/** What names a run, read without checking the rest. */
function peek(text: string): { savedAt: number; id: string } {
  try {
    const v = JSON.parse(text) as { savedAt?: unknown; run?: { seed?: unknown; daily?: unknown } } | null;
    const savedAt = typeof v?.savedAt === 'number' ? v.savedAt : 0;
    return { savedAt, id: `${String(v?.run?.seed)} ${String(v?.run?.daily)}` };
  } catch {
    return { savedAt: 0, id: '' };
  }
}

function outdatedNotice(branch: string | undefined): string {
  return branch === undefined
    ? "Your saved run is from an older version of the game, and this one can't open it."
    : `Your run needs an older version. Pick the branch ${branch} in Steam's Betas tab to finish it.`;
}

/**
 * The newest run this version can open. An older one is converted and saved as this version's; one that can't be
 * stays for the version that can, and a broken one is put aside. A daily that can't be opened is dropped, since its
 * day will have passed.
 */
export function findRun(ctx: GameCtx, slot: RunSlot): FoundRun {
  const { store } = getPlatform();
  const saved = store.runs(slot).filter((s) => s.version === null || s.version <= RUN_STATE_VERSION);
  let notice: string | null = null;
  for (const s of saved) {
    const r = loadSave(ctx, s.text);
    if (r.ok) {
      if (r.from !== RUN_STATE_VERSION) store.convertRun(slot, s, serializeSave(r.run, r.savedAt));
      dropCopies(ctx, slot, s, saved);
      return { run: r.run, notice };
    }
    if (r.reason === NEWER) continue;
    console.error(`could not open a saved ${slot}: ${r.reason}`);
    if (slot === 'daily') {
      store.dropRun(slot, s);
      notice ??=
        r.reason === OUTDATED
          ? 'Your daily run was from an older version of the game, so it was dropped.'
          : "Your daily run couldn't be loaded, so it was dropped.";
    } else if (r.reason !== OUTDATED) {
      store.putAside(slot, s);
      notice ??= "Your saved run couldn't be loaded.";
    } else if (!startedSince(peek(s.text).savedAt)) notice ??= outdatedNotice(r.branch);
  }
  return { run: null, notice };
}

/** An older file of the same run is what a conversion cut short left behind: it would come back once this one ends. */
function dropCopies(ctx: GameCtx, slot: RunSlot, open: SavedRun, saved: readonly SavedRun[]): void {
  const { id } = peek(open.text);
  for (const s of saved.slice(saved.indexOf(open) + 1))
    if (peek(s.text).id === id && loadSave(ctx, s.text).ok) getPlatform().store.dropRun(slot, s);
}
