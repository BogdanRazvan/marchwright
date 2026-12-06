import { useEffect, useMemo, useState } from 'react';
import { battleMeter, type BattleResult, type MeterRow } from '../../core';
import { useGame } from '../store';
import { factionColors } from '../theme';

/** Battle ticks between refreshes while the fight plays (a quarter second at 20 ticks a second). */
const REFRESH_TICKS = 5;

type Side = 'player' | 'enemy';
type TypeKey = keyof MeterRow['byType'];

/** The damage types, in bar order; their colours and textures live in `.damage-meter .ty-*`. */
const TYPES: readonly { key: TypeKey; label: string }[] = [
  { key: 'physical', label: 'Physical' },
  { key: 'magic', label: 'Magic' },
  { key: 'true', label: 'True' },
];

const fmt = (n: number): string => (n >= 10000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)));
const dealt = (r: MeterRow): number => r.byType.physical + r.byType.magic + r.byType.true;

/** One line of the board: a unit, or every summon of a side folded together. */
interface Line {
  key: string;
  name: string;
  color: string;
  summon: boolean;
  /** How many summons this line stands for (folded line only). */
  count?: number;
  byType: MeterRow['byType'];
  taken: number;
  healed: number;
}

/**
 * The damage board (spec 0073, option G of the design round): a slim rail under the enemy synergies.
 * Each unit shows its damage dealt as one number and a bar stacked by damage type, with the damage it
 * took and the health it restored under it. A switch shows your warband or the enemy's; summons fold
 * into one line until shown. Live while the battle plays, final once it ends; × or D hides it.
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
  const db = ctx.content.db;
  const [tick, setTick] = useState(0);
  const [side, setSide] = useState<Side>('player');
  const [showSummons, setShowSummons] = useState(false);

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
    () => battleMeter(result.events, side, db, done ? Infinity : tick),
    [result, db, side, tick, done],
  );

  const lines = useMemo((): Line[] => {
    const colorOf = (r: MeterRow): string => {
      const f = db.units[r.def]?.faction;
      return (f && factionColors[f]) ?? '#8f8a80';
    };
    const line = (r: MeterRow): Line => ({
      key: String(r.uid),
      name: db.units[r.def]?.name ?? r.def,
      color: colorOf(r),
      summon: r.summoned,
      byType: r.byType,
      taken: r.taken,
      healed: r.healed,
    });
    const summons = rows.filter((r) => r.summoned);
    if (showSummons || summons.length < 2) return rows.map(line);
    const first = summons[0] as MeterRow;
    const sum = (f: (r: MeterRow) => number): number => summons.reduce((n, r) => n + f(r), 0);
    const folded: Line = {
      key: 'summons',
      name: `Summons ×${summons.length}`,
      color: colorOf(first),
      summon: true,
      count: summons.length,
      byType: {
        physical: sum((r) => r.byType.physical),
        magic: sum((r) => r.byType.magic),
        true: sum((r) => r.byType.true),
      },
      taken: sum((r) => r.taken),
      healed: sum((r) => r.healed),
    };
    return [...rows.filter((r) => !r.summoned).map(line), folded].sort(
      (a, b) => dealtOf(b) - dealtOf(a) || (a.summon ? 1 : 0) - (b.summon ? 1 : 0),
    );
  }, [rows, db, showSummons]);

  const max = Math.max(1, ...lines.map(dealtOf));
  const total = rows.reduce((n, r) => n + dealt(r), 0);
  const summonCount = rows.filter((r) => r.summoned).length;
  const title = done ? 'Battle report' : 'Damage';

  return (
    <section
      className={`damage-meter ${side}`}
      aria-label={`${title}: ${side === 'player' ? 'your warband' : 'the enemy'}`}
    >
      <header className="dm-head">
        <h2 className="dm-title">{title}</h2>
        <span className="dm-total">{fmt(total)}</span>
        <button
          className="dm-close"
          onClick={onClose}
          aria-label="Hide the damage board (D)"
          title="Hide (D)"
        >
          ×
        </button>
      </header>
      <div className="dm-side" role="group" aria-label="Whose damage">
        {(['player', 'enemy'] as const).map((s) => (
          <button
            key={s}
            className={side === s ? 'on' : ''}
            aria-pressed={side === s}
            onClick={() => setSide(s)}
          >
            {s === 'player' ? 'Yours' : 'Enemy'}
          </button>
        ))}
      </div>
      <div className="dm-legend" aria-label="Damage types">
        {TYPES.map((t) => (
          <span key={t.key}>
            <i className={`dm-sw ty-${t.key}`} aria-hidden="true" />
            {t.label}
          </span>
        ))}
      </div>
      {lines.length === 0 ? (
        <p className="dm-empty">No damage yet.</p>
      ) : (
        <ol className="dm-list">
          {lines.map((l) => (
            <li key={l.key} className={`dm-row ${l.summon ? 'summon' : ''}`}>
              <span className="dm-name">
                <i style={{ background: l.color }} aria-hidden="true" />
                <span>{l.name}</span>
              </span>
              <b className="dm-dealt">{fmt(dealtOf(l))}</b>
              <span className="dm-bar" role="img" aria-label={barWords(l)}>
                {TYPES.map((t) =>
                  l.byType[t.key] > 0 ? (
                    <i
                      key={t.key}
                      className={`ty-${t.key}`}
                      style={{ width: `${(l.byType[t.key] / max) * 100}%` }}
                    />
                  ) : null,
                )}
              </span>
              <span className="dm-sub">
                took {fmt(l.taken)}
                {l.healed > 0 && <span className="dm-healed"> · +{fmt(l.healed)} healed</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
      {summonCount > 1 && (
        <button className="dm-link" onClick={() => setShowSummons((v) => !v)}>
          {showSummons ? 'Fold the summons' : `Show the ${summonCount} summons`}
        </button>
      )}
    </section>
  );
}

function dealtOf(l: Line): number {
  return l.byType.physical + l.byType.magic + l.byType.true;
}

/** The bar in words, for screen readers: "Deadeye: physical 3718, magic 708". */
function barWords(l: Line): string {
  const parts = TYPES.filter((t) => l.byType[t.key] > 0).map(
    (t) => `${t.label.toLowerCase()} ${fmt(l.byType[t.key])}`,
  );
  return `${l.name}: ${parts.length ? parts.join(', ') : 'no damage'}`;
}
