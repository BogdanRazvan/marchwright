import type { GameConfig } from './config/types';
import type { ContentIndex } from './defs';

/** Everything the rules need besides state. Passed explicitly; the core has no globals. */
export interface GameCtx {
  readonly content: ContentIndex;
  readonly config: GameConfig;
}
