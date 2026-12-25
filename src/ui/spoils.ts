import type { BattleReward } from '../core';

/**
 * What a won fight left, as one message: the beaten traveler's purse (spec 0095) and the item the enemy
 * dropped (spec 0153, AC-19). There is one message slot, so two messages would hide the first. Null: nothing.
 */
export function spoilsText(
  reward: Pick<BattleReward, 'traveler' | 'item' | 'promised'>,
  itemName: (id: string) => string,
): string | null {
  const parts: string[] = [];
  if (reward.traveler) parts.push(`You beat the traveler: +${reward.traveler} gold`);
  if (reward.item) parts.push(`The enemy left an item: ${itemName(reward.item)}`);
  if (reward.promised) parts.push(`As promised: ${itemName(reward.promised)}`);
  return parts.length ? parts.join('. ') : null;
}
