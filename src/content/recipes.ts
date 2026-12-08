import type { RecipeDef } from '../core/defs';
import { combinedItems, forgedItems } from './items';

/**
 * Recipes are { inputs, output } between items of any tier. Combined items declare their inputs
 * next to their stats (which are derived from them), so the recipe list is built from that single
 * source. Hand-written recipes for higher tiers can be appended here.
 */
export const recipes: readonly RecipeDef[] = [
  ...combinedItems.map((it) => ({ inputs: it.inputs, output: it.id })),
  ...forgedItems.map((it) => ({ inputs: it.inputs, output: it.id })),
];
