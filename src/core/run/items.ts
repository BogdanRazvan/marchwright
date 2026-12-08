import { recipeFor } from '../content';
import type { GameCtx } from '../context';
import type { ItemId, UnitUid } from '../ids';
import { type Draft, fail } from './draft';
import type { RunState } from './types';

export type EquipPreview =
  | { readonly kind: 'equip' }
  /** Fusion is mandatory when possible; the UI confirms which held item to fuse with. */
  | {
      readonly kind: 'fuse';
      readonly options: readonly { readonly heldIndex: number; readonly output: ItemId }[];
    }
  | { readonly kind: 'blocked'; readonly reason: string };

export function previewEquip(ctx: GameCtx, s: RunState, item: ItemId, uid: UnitUid): EquipPreview {
  const u = s.units.find((x) => x.uid === uid);
  if (!u) return { kind: 'blocked', reason: 'No such unit' };
  const options = u.items.flatMap((held, heldIndex) => {
    const output = recipeFor(ctx.content, held, item);
    return output ? [{ heldIndex, output }] : [];
  });
  if (options.length) return { kind: 'fuse', options };
  if (u.items.length >= ctx.config.run.itemSlots) return { kind: 'blocked', reason: 'Item slots full' };
  return { kind: 'equip' };
}

export function equipItem(
  ctx: GameCtx,
  s: Draft,
  inventoryIndex: number,
  uid: UnitUid,
  fuseWith: number | null,
): void {
  const item = s.inventory[inventoryIndex];
  if (item === undefined) fail('No such item');
  const u = s.units.find((x) => x.uid === uid);
  if (!u) fail('No such unit');
  const preview = previewEquip(ctx, s, item, uid);
  if (preview.kind === 'blocked') fail(preview.reason);
  if (preview.kind === 'fuse') {
    const opt = preview.options.find((o) => o.heldIndex === fuseWith);
    if (!opt) fail('Choose a held item to fuse with');
    u.items[opt.heldIndex] = opt.output;
    s.stats.itemsBuilt.push(opt.output);
  } else {
    if (fuseWith !== null) fail('Nothing to fuse with');
    u.items.push(item);
  }
  s.inventory.splice(inventoryIndex, 1);
}

export function unequipItem(s: Draft, uid: UnitUid, itemIndex: number): void {
  const u = s.units.find((x) => x.uid === uid);
  if (!u) fail('No such unit');
  const item = u.items[itemIndex];
  if (item === undefined) fail('No such item');
  u.items.splice(itemIndex, 1);
  s.inventory.push(item);
}

export function fuseInventory(ctx: GameCtx, s: Draft, a: number, b: number): void {
  if (a === b) fail('Pick two different items');
  const ia = s.inventory[a];
  const ib = s.inventory[b];
  if (ia === undefined || ib === undefined) fail('No such item');
  const out = recipeFor(ctx.content, ia, ib);
  if (!out) fail('These items do not combine');
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  s.inventory.splice(hi, 1);
  s.inventory.splice(lo, 1, out);
  s.stats.itemsBuilt.push(out);
}

/** Units holding an item that `item` would fuse with, and the result (for board highlights). */
export function fusionTargets(
  ctx: GameCtx,
  s: RunState,
  item: ItemId,
): { uid: UnitUid; heldIndex: number; output: ItemId }[] {
  return s.units.flatMap((u) =>
    u.items.flatMap((held, heldIndex) => {
      const output = recipeFor(ctx.content, held, item);
      return output ? [{ uid: u.uid, heldIndex, output }] : [];
    }),
  );
}

/** Loose item pairs that combine (spec 0100): one entry per distinct pair of ids, by first indices. */
export function inventoryUpgrades(ctx: GameCtx, s: RunState): { a: number; b: number; output: ItemId }[] {
  const seen = new Set<string>();
  const out: { a: number; b: number; output: ItemId }[] = [];
  s.inventory.forEach((ia, a) => {
    for (let b = a + 1; b < s.inventory.length; b++) {
      const ib = s.inventory[b];
      if (ib === undefined) continue;
      const key = ia < ib ? `${ia}|${ib}` : `${ib}|${ia}`;
      if (seen.has(key)) continue;
      const output = recipeFor(ctx.content, ia, ib);
      if (!output) continue;
      seen.add(key);
      out.push({ a, b, output });
    }
  });
  return out;
}
