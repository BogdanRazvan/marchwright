import { useCallback, useEffect, useRef, useState } from 'react';
import type { BattleResult, BossSkill, UnitDef } from '../../core';
import { gameCtx } from '../store';

/** How long a skill's name stays up when it joins (spec 0153): real time, whatever the fight's speed. */
const BANNER_MS = 1500;

/** The act boss of this fight, if the enemy has one. */
export function bossOfFight(result: BattleResult | null): UnitDef | null {
  for (const e of result?.events ?? []) {
    if (e.tick > 0) return null;
    const def = e.type === 'unitSpawned' && e.team === 'enemy' ? gameCtx.content.db.units[e.def] : undefined;
    if (def?.bossSkills) return def;
  }
  return null;
}

/** The skills of `def` that `uid` has used by `tick`, in the order they joined. */
export function usedSkills(result: BattleResult, uid: number, def: UnitDef, tick: number): BossSkill[] {
  return result.events.flatMap((e) =>
    e.type === 'bossSkill' && e.uid === uid && e.joined && e.tick <= tick
      ? (def.bossSkills?.filter((k) => k.id === e.skill) ?? [])
      : [],
  );
}

/** Banners in line: `push` adds one, each stays 1.5 seconds, `clear` drops them all (a skipped fight). */
export function useBanners(): {
  readonly shown: { readonly id: number; readonly text: string } | null;
  readonly push: (text: string) => void;
  readonly clear: () => void;
} {
  const [queue, setQueue] = useState<readonly { readonly id: number; readonly text: string }[]>([]);
  const next = useRef(0);
  const shown = queue[0] ?? null;
  const id = shown?.id;
  useEffect(() => {
    if (id === undefined) return;
    const t = window.setTimeout(() => setQueue((q) => q.slice(1)), BANNER_MS);
    return () => window.clearTimeout(t);
  }, [id]);
  const push = useCallback((text: string) => setQueue((q) => [...q, { id: next.current++, text }]), []);
  const clear = useCallback(() => setQueue([]), []);
  return { shown, push, clear };
}

export function BossBanner({ text }: { text: string }) {
  return (
    <div className="boss-banner plate" role="status">
      {text}
    </div>
  );
}
