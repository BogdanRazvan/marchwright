import { buildContentIndex } from '../core/content';
import type { GameCtx } from '../core/context';
import type { ContentDb } from '../core/defs';
import { act1 } from './acts/act1';
import { act2 } from './acts/act2';
import { config } from './config';
import { detours } from './detours';
import { bands } from './encounters';
import { events } from './events';
import { items } from './items';
import { puzzles } from './minigames';
import { quests } from './quests';
import { recipes } from './recipes';
import { layouts } from './terrain/layouts';
import { traits } from './traits';
import { abilities, units } from './units';

export const contentDb: ContentDb = {
  units,
  abilities,
  traits,
  items,
  recipes,
  events,
  quests,
  bands,
  puzzles,
  acts: [act1, act2],
  layouts,
  detours,
};

/** Validates all content (throws ContentError with every problem) and builds the game context. */
export function createGameCtx(db: ContentDb = contentDb): GameCtx {
  return { content: buildContentIndex(db, config), config };
}
