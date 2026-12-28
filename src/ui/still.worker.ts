/// <reference lib="webworker" />
/** Builds still portraits off the main thread: a unit's first picture takes about 45 ms (`stillPool.ts`). */
import { SPRITE_DEFS } from '../art/sprites';
import { stillOf } from '../art/sprites/still';
import { WOLF_FORMS } from '../art/sprites/units/moonbound';
import type { StillAnswer, StillJob } from './stillPool';

const page = self as unknown as Worker;

self.onmessage = (e: MessageEvent<StillJob>) => {
  const { unit, wolf } = e.data;
  const def = (wolf ? WOLF_FORMS : SPRITE_DEFS)[unit];
  if (!def) throw new Error(`no sprite for ${unit}`);
  const still = stillOf(def);
  page.postMessage({ still } satisfies StillAnswer, [still.rgba.buffer as ArrayBuffer]);
};
// Loaded: ready for its first job.
page.postMessage({ still: null } satisfies StillAnswer);
