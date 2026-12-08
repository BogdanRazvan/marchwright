import { recipeFor } from '../content';
import type { GameCtx } from '../context';
import type { ItemId, UnitUid } from '../ids';
import { type Draft, fail } from './draft';
import type { ItemRef, RunState } from './types';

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

/** The item a ref points at, or undefined. */
export function itemAt(s: RunState | Draft, ref: ItemRef): ItemId | undefined {
  if (ref.kind === 'bench') return s.inventory[ref.index];
  return s.units.find((u) => u.uid === ref.uid)?.items[ref.index];
}

const sameRef = (a: ItemRef, b: ItemRef): boolean =>
  a.kind === b.kind && a.index === b.index && (a.kind === 'bench' || (b.kind === 'unit' && a.uid === b.uid));

/**
 * Combine two items you own (spec 0101). The result takes the slot of a part a unit carried (the first
 * such part), and the other part is removed; with both parts on the bench it goes on the bench.
 */
export function craftItem(ctx: GameCtx, s: Draft, a: ItemRef, b: ItemRef): void {
  if (sameRef(a, b)) fail('Pick two different items');
  const ia = itemAt(s, a);
  const ib = itemAt(s, b);
  if (ia === undefined || ib === undefined) fail('No such item');
  const out = recipeFor(ctx.content, ia, ib);
  if (!out) fail('These items do not combine');
  const [keep, drop] = a.kind === 'unit' ? [a, b] : [b, a];
  if (keep.kind === 'unit') {
    const u = s.units.find((x) => x.uid === keep.uid);
    if (!u) fail('No such unit');
    u.items[keep.index] = out;
    if (drop.kind === 'bench') s.inventory.splice(drop.index, 1);
    else {
      const v = s.units.find((x) => x.uid === drop.uid);
      if (!v) fail('No such unit');
      v.items.splice(drop.index, 1);
    }
  } else {
    const hi = Math.max(a.index, b.index);
    const lo = Math.min(a.index, b.index);
    s.inventory.splice(hi, 1);
    s.inventory.splice(lo, 1, out);
  }
  s.stats.itemsBuilt.push(out);
}

/**
 * Everything you can make from the items you own (spec 0101): one entry per result, from the first pair
 * found, looking at the bench first and then at what each unit carries.
 */
export function craftOptions(ctx: GameCtx, s: RunState): { a: ItemRef; b: ItemRef; output: ItemId }[] {
  const pool: { ref: ItemRef; id: ItemId }[] = [
    ...s.inventory.map((id, index) => ({ ref: { kind: 'bench' as const, index }, id })),
    ...s.units.flatMap((u) =>
      u.items.map((id, index) => ({ ref: { kind: 'unit' as const, uid: u.uid, index }, id })),
    ),
  ];
  const out = new Map<ItemId, { a: ItemRef; b: ItemRef; output: ItemId }>();
  for (let i = 0; i < pool.length; i++)
    for (let j = i + 1; j < pool.length; j++) {
      const p = pool[i];
      const q = pool[j];
      if (!p || !q) continue;
      const output = recipeFor(ctx.content, p.id, q.id);
      if (output && !out.has(output)) out.set(output, { a: p.ref, b: q.ref, output });
    }
  return [...out.values()];
}
