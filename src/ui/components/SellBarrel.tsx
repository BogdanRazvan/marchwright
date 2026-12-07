import { useEffect, useState, type CSSProperties, type DragEvent } from 'react';
import { Gold } from './Icon';

/**
 * The sell barrel (spec 0094): it stands just past the bench's lower end. Drop a unit in it, or pick a
 * unit and click it, to sell that unit; it splashes and the gold pops out. While a unit is carried or
 * picked it shows what that unit sells for.
 */
export function SellBarrel({
  name,
  value,
  carrying,
  onSell,
  onDropUnit,
  splash,
}: {
  /** The unit carried or picked, or null. */
  name: string | null;
  /** What that unit sells for. */
  value: number;
  /** A unit is being dragged: the barrel takes drops. */
  carrying: boolean;
  /** Click: sell the picked unit. */
  onSell: () => void;
  /** A unit dropped in the barrel. */
  onDropUnit: (e: DragEvent) => void;
  /** Bumped on every sale, with what it paid: plays the splash. */
  splash: { n: number; gold: number } | null;
}) {
  const [over, setOver] = useState(false);
  const lit = name !== null;
  return (
    <div className={`sell-barrel${lit ? ' lit' : ''}${over && carrying ? ' over' : ''}`}>
      <button
        type="button"
        className="sb-hit"
        aria-label={
          name ? `Sell ${name} for ${value} gold` : 'Sell barrel: drop a unit here, or pick one and click'
        }
        title={name ? undefined : 'Drop a unit here to sell it'}
        onClick={onSell}
        onDragOver={(e) => {
          if (carrying) e.preventDefault();
        }}
        onDragEnter={() => carrying && setOver(true)}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          onDropUnit(e);
        }}
      >
        <svg className="sb-art" viewBox="0 0 96 96" aria-hidden="true">
          <ellipse cx="48" cy="88" rx="30" ry="5" fill="rgba(42,31,18,.22)" />
          <path
            d="M24 18 C17 46 17 58 24 86 h48 C79 58 79 46 72 18Z"
            fill="#b8763a"
            stroke="#2a1f12"
            strokeWidth="2.4"
          />
          <path
            d="M33 20 C28 48 28 58 33 85 M63 20 C68 48 68 58 63 85"
            stroke="#7a4d22"
            strokeWidth="1.6"
            fill="none"
          />
          <path d="M21 34 h54 M20 70 h56" stroke="#2a1f12" strokeWidth="3.4" />
          <ellipse cx="48" cy="18" rx="24" ry="6.5" fill="#7a4d22" stroke="#2a1f12" strokeWidth="2.4" />
          <ellipse className="sb-water" cx="48" cy="19" rx="19" ry="4.2" />
        </svg>
        <span className="sb-label">
          {lit ? (
            <>
              <span>Sell for</span> <Gold amount={value} size={16} />
            </>
          ) : (
            'Sell'
          )}
        </span>
      </button>
      {splash && <Splash key={splash.n} gold={splash.gold} />}
    </div>
  );
}

/** One sale's splash: droplets, a ripple and the gold rising, gone after a second. */
function Splash({ gold }: { gold: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOn(false), 1100);
    return () => clearTimeout(t);
  }, []);
  if (!on) return null;
  return (
    <span className="sb-splash" aria-hidden="true">
      {DROPS.map((d, i) => (
        <i
          key={i}
          style={{ '--dx': `${d[0]}px`, '--dy': `${d[1]}px`, '--d': `${d[2]}ms` } as CSSProperties}
        />
      ))}
      <span className="sb-ring" />
      <span className="sb-gain">
        +<Gold amount={gold} size={16} />
      </span>
    </span>
  );
}

/** The splash's droplets: where each lands (px from the barrel's mouth) and its delay. */
const DROPS: readonly (readonly [number, number, number])[] = [
  [-34, -30, 0],
  [-22, -46, 30],
  [-8, -54, 10],
  [8, -50, 40],
  [22, -44, 0],
  [34, -28, 20],
  [-28, -14, 60],
  [28, -12, 50],
];
