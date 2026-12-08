import { recipeFor, recipeKey } from '../content';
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

const refKey = (r: ItemRef): string => (r.kind === 'bench' ? `b${r.index}` : `u${r.uid}:${r.index}`);

/**
 * Make an item from two or three you own (spec 0101, 0102). The result takes the slot of the first part a
 * unit carried, and the other parts are used up; with every part on the bench it goes on the bench, where
 * the first of them was.
 */
export function craftItem(ctx: GameCtx, s: Draft, parts: readonly ItemRef[]): void {
  if (new Set(parts.map(refKey)).size !== parts.length) fail('Pick different items');
  const ids = parts.map((r) => itemAt(s, r));
  if (ids.some((id) => id === undefined)) fail('No such item');
  const out = ctx.content.recipeByKey.get(recipeKey(ids as ItemId[]));
  if (!out) fail('These items do not combine');
  const keep = parts.find((r) => r.kind === 'unit');
  if (keep?.kind === 'unit') {
    const u = s.units.find((x) => x.uid === keep.uid);
    if (!u) fail('No such unit');
    u.items[keep.index] = out;
  }
  // Use up the other parts, highest index first so earlier indices stay put.
  const gone = parts.filter((r) => r !== keep).sort((x, y) => y.index - x.index);
  const benchAt = Math.min(...parts.filter((r) => r.kind === 'bench').map((r) => r.index));
  for (const r of gone) {
    if (r.kind === 'bench') s.inventory.splice(r.index, 1);
    else s.units.find((x) => x.uid === r.uid)?.items.splice(r.index, 1);
  }
  if (!keep) s.inventory.splice(benchAt, 0, out);
  s.stats.itemsBuilt.push(out);
}

/**
 * Everything you can make from the items you own (spec 0101, 0102): one entry per result, its parts taken
 * from the bench first and then from what each unit carries.
 */
export function craftOptions(ctx: GameCtx, s: RunState): { parts: ItemRef[]; output: ItemId }[] {
  const pool: { ref: ItemRef; id: ItemId }[] = [
    ...s.inventory.map((id, index) => ({ ref: { kind: 'bench' as const, index }, id })),
    ...s.units.flatMap((u) =>
      u.items.map((id, index) => ({ ref: { kind: 'unit' as const, uid: u.uid, index }, id })),
    ),
  ];
  const out: { parts: ItemRef[]; output: ItemId }[] = [];
  for (const r of ctx.content.db.recipes) {
    const free = [...pool];
    const parts: ItemRef[] = [];
    for (const need of r.inputs) {
      const k = free.findIndex((p) => p.id === need);
      const hit = free[k];
      if (!hit) break;
      parts.push(hit.ref);
      free.splice(k, 1);
    }
    if (parts.length === r.inputs.length) out.push({ parts, output: r.output });
  }
  return out;
}
