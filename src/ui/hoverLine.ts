import { create } from 'zustand';
import type { ContentIndex as Content, UnitId } from '../core';

/** The recruit or ware under the pointer: your units of its line light up on the board and bench. */
export const useHoverLine = create<{ def: UnitId | null; set: (def: UnitId | null) => void }>((set) => ({
  def: null,
  set: (def) => set({ def }),
}));

/** The units a unit evolves from (its downgrades). */
export function parentsOf(content: Content, def: UnitId): UnitId[] {
  return Object.values(content.db.units)
    .filter((u) => u.evolvesInto.includes(def))
    .map((u) => u.id);
}

/** Every unit of a unit's evolution line: its bases up to the root, and all they evolve into. */
export function lineOf(content: Content, def: UnitId): Set<UnitId> {
  const roots: UnitId[] = [];
  const up = [def];
  const seen = new Set<UnitId>();
  while (up.length) {
    const id = up.pop() as UnitId;
    if (seen.has(id)) continue;
    seen.add(id);
    const ps = parentsOf(content, id);
    if (ps.length === 0) roots.push(id);
    up.push(...ps);
  }
  const line = new Set<UnitId>();
  const down = [...roots];
  while (down.length) {
    const id = down.pop() as UnitId;
    if (line.has(id)) continue;
    line.add(id);
    down.push(...(content.db.units[id]?.evolvesInto ?? []));
  }
  return line;
}
