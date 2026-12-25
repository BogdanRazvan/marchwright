import type { GameConfig, WarlordDef } from './config/types';
import type { ContentIndex } from './defs';

/** Everything the rules need besides state. Passed explicitly; the core has no globals. */
export interface GameCtx {
  readonly content: ContentIndex;
  readonly config: GameConfig;
  /** The trial `config` is patched for (spec 0162); absent on the normal game. Made by `atTrial`. */
  readonly trial?: number;
  /** Who leads the run (spec 0163), its patch laid on `config` too. Made by `forRun`. */
  readonly warlord?: WarlordDef;
  /** The normal game's context, on a trial's own. */
  readonly base?: GameCtx;
}
