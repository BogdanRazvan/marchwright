import { useEffect, useMemo, useState } from 'react';
import { battleMeter, type BattleResult, type MeterRow } from '../../core';
import { useGame } from '../store';
import { factionColors } from '../theme';

/** Battle ticks between refreshes while the fight plays (a quarter second at 20 ticks a second). */
const REFRESH_TICKS = 5;

const COLUMNS: readonly {
  key: keyof Pick<MeterRow, 'attack' | 'ability' | 'taken' | 'healed' | 'crits'>;
  label: string;
  title: string;
}[] = [
  { key: 'attack', label: 'Attack', title: 'Damage its basic attacks dealt' },
  {
    key: 'ability',
    label: 'Ability',
    title: 'Damage from abilities, damage over time and passive or item effects',
  },
  { key: 'taken', label: 'Taken', title: 'Damage it took' },
  { key: 'healed', label: 'Healed', title: 'Health it restored to its allies or itself' },
  { key: 'crits', label: 'Crits', title: 'Critical hits it landed' },
];

const fmt = (n: number): string => (n >= 10000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)));

/**
 * Your units' attack damage, ability damage, damage taken and healing, live while the battle plays and
 * final once it ends (spec 0015). `subscribe` delivers the playback tick.
 */
export function DamageMeter({
  result,
  subscribe,
  done,
  onClose,
}: {
  result: BattleResult;
  subscribe: (fn: (tick: number) => void) => () => void;
  done: boolean;
  onClose: () => void;
}) {
  const { ctx } = useGame();
  const [tick, setTick] = useState(0);

  // A new battle remounts the panel (the screen keys it per battle), so the tick starts at 0.
  useEffect(() => {
    let last = 0;
    return subscribe((t) => {
      if (t - last >= REFRESH_TICKS || t >= result.ticks) {
        last = t;
        setTick(t);
      }
    });
  }, [subscribe, result]);

  const rows = useMemo(
    () => battleMeter(result.events, 'player', ctx.content.db, done ? Infinity : tick),
    [result, ctx, tick, done],
  );
  const max = useMemo(() => {
    const m = { attack: 1, ability: 1, taken: 1, healed: 1, crits: 1 };
    for (const r of rows) for (const c of COLUMNS) m[c.key] = Math.max(m[c.key], r[c.key]);
    return m;
  }, [rows]);

  return (
    <div className="damage-meter" role="table" aria-label="Damage report">
      <div className="dm-head" role="row">
        <span className="dm-title" role="columnheader">
          {done ? 'Battle report' : 'Damage'}
        </span>
        {COLUMNS.map((c) => (
          <span key={c.key} className={`dm-col dm-${c.key}`} role="columnheader" title={c.title}>
            {c.label}
          </span>
        ))}
        <button
          className="dm-close"
          onClick={onClose}
          aria-label="Hide the damage report (D)"
          title="Hide (D)"
        >
          ×
        </button>
      </div>
      {rows.map((r) => {
        const d = ctx.content.db.units[r.def];
        return (
          <div key={r.uid} className={`dm-row ${r.summoned ? 'summon' : ''}`} role="row">
            <span className="dm-name" role="cell">
              <i style={{ background: d ? (factionColors[d.faction] ?? '#8f8a80') : '#8f8a80' }} />
              {d?.name ?? r.def}
              {r.summoned && <em> summon</em>}
            </span>
            {COLUMNS.map((c) => (
              <span key={c.key} className={`dm-cell dm-${c.key}`} role="cell">
                <b style={{ width: `${(r[c.key] / max[c.key]) * 100}%` }} />
                <span>{fmt(r[c.key])}</span>
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
