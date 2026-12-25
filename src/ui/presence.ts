import type { RunState } from '../core';
import { getPlatform, type Presence } from '../platform';
import { useGame } from './store';

/** What friends see (spec 0165). The testing area's practice runs count as the menu. */
export function presenceOf(run: RunState | null, practice: boolean): Presence {
  if (!run || practice) return { state: 'menu' };
  if (run.daily !== undefined) return { state: 'daily' };
  return { state: 'run', act: run.act + 1, warlord: run.warlord ?? null };
}

/** Tells friends now, and again each time it changes. Returns how to stop. */
export function watchPresence(): () => void {
  let told = '';
  const tell = ({ run, practice }: { readonly run: RunState | null; readonly practice: boolean }): void => {
    const now = presenceOf(run, practice);
    const text = JSON.stringify(now);
    if (text === told) return;
    told = text;
    getPlatform().presence(now);
  };
  tell(useGame.getState());
  return useGame.subscribe(tell);
}
