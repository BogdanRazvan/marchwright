import type { GameConfig } from './config/types';
import type { ContentIndex } from './defs';

/** Everything the rules need besides state. Passed explicitly; the core has no globals. */
export interface GameCtx {
  readonly content: ContentIndex;
  readonly config: GameConfig;
  /** The ascension `config` is patched for (spec 0162); absent on the normal game. Made by `ascended`. */
  readonly ascension?: number;
  /** The normal game's context, on an ascended one. */
  readonly base?: GameCtx;
}
