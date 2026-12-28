import type { BattleReward } from '../core';

/**
 * What a won fight left, as one message: the beaten traveler's purse (spec 0095) and the item the enemy
 * dropped (spec 0153, AC-19), and whether the hired traveler stayed. There is one message slot, so two messages would hide the first. Null: nothing.
 */
export function spoilsText(
  reward: Pick<BattleReward, 'traveler' | 'item' | 'promised'>,
  itemName: (id: string) => string,
  hired?: { readonly name: string; readonly joined: boolean },
): string | null {
  const parts: string[] = [];
  if (hired)
    parts.push(
      hired.joined ? `${hired.name} joins your warband` : `${hired.name} moves on: your bench has no room`,
    );
  if (reward.traveler) parts.push(`You beat the traveler: +${reward.traveler} gold`);
  if (reward.item) parts.push(`The enemy left an item: ${itemName(reward.item)}`);
  if (reward.promised) parts.push(`As promised: ${itemName(reward.promised)}`);
  return parts.length ? parts.join('. ') : null;
}
