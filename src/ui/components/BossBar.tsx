import { useCallback, useEffect, useRef, useState } from 'react';
import type { BattleResult, BossSkill, UnitDef } from '../../core';
import { gameCtx, useGame } from '../store';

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

/** The boss's health across the top of the fight, notched where its next skills join. */
export function BossBar({ ref, def }: { ref: React.Ref<HTMLDivElement>; def: UnitDef }) {
  const { ctx } = useGame();
  return (
    <div ref={ref} className="boss-bar plate" role="img" aria-label={`${def.name}: health`}>
      <div className="boss-bar-head">
        <b>{def.name}</b>
        <span className="boss-bar-hp" />
      </div>
      <div className="boss-bar-track">
        <i className="boss-bar-fill" style={{ width: '100%' }} />
        <i className="boss-bar-shield" style={{ width: 0 }} />
        {ctx.config.battle.bossPhasesPct.map((p) => (
          <span key={p} className="boss-bar-notch" data-at={p} style={{ left: `${p}%` }} />
        ))}
      </div>
    </div>
  );
}

/** Writes the boss's health straight to the bar: it changes many times a second. */
export function updateBossBar(el: HTMLDivElement | null, hp: number, maxHp: number, shield: number): void {
  if (!el) return;
  // A shield past full health squeezes the bar, notches included, as on the unit's own bar.
  const total = Math.max(1, maxHp, hp + shield);
  const pct = (x: number): string => `${(100 * Math.max(0, x)) / total}%`;
  const text = `${Math.ceil(Math.max(0, hp))} / ${Math.round(maxHp)}${shield > 0 ? ` +${Math.round(shield)}` : ''}`;
  const num = el.querySelector<HTMLElement>('.boss-bar-hp');
  if (num) num.textContent = text;
  el.setAttribute('aria-label', `${el.querySelector('b')?.textContent ?? 'Boss'}: ${text} health`);
  const fill = el.querySelector<HTMLElement>('.boss-bar-fill');
  const over = el.querySelector<HTMLElement>('.boss-bar-shield');
  if (fill) fill.style.width = pct(hp);
  if (over) {
    over.style.left = pct(hp);
    over.style.width = pct(shield);
  }
  for (const n of el.querySelectorAll<HTMLElement>('.boss-bar-notch'))
    n.style.left = pct((Number(n.dataset.at) * maxHp) / 100);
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
