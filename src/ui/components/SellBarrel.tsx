import { useEffect, useState, type DragEvent } from 'react';
import { Gold } from './Icon';

/**
 * The sell barrel's hit area and label (spec 0094), kept by the view over the barrel the engine draws
 * past the bench's end. Drop a unit on it, or pick a unit and click the barrel or its label, to sell that unit. While a unit
 * is carried or picked the label shows what it sells for; after a sale the gold rises from the barrel.
 */
export function SellBarrel({
  name,
  value,
  carrying,
  onOver,
  onSell,
  onDropUnit,
  sold,
}: {
  /** The unit carried or picked, or null. */
  name: string | null;
  /** What that unit sells for. */
  value: number;
  /** A unit is being dragged: the barrel takes drops. */
  carrying: boolean;
  /** A carried unit came over the barrel (true) or left it (false). */
  onOver: (over: boolean) => void;
  /** Click: sell the picked unit. */
  onSell: () => void;
  /** A unit dropped in the barrel. */
  onDropUnit: (e: DragEvent) => void;
  /** Bumped on every sale, with what it paid: the gold rises. */
  sold: { n: number; gold: number } | null;
}) {
  const lit = name !== null;
  return (
    <div className={`sell-barrel${lit ? ' lit' : ''}`}>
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
        onDragEnter={() => carrying && onOver(true)}
        onDragLeave={(e) => {
          // Moving onto the label (inside the button) is not leaving.
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          onOver(false);
          onDropUnit(e);
        }}
      >
        <span className="sb-label" aria-hidden="true">
          {lit ? (
            <>
              <span>Sell for</span> <Gold amount={value} size={16} />
            </>
          ) : (
            'Sell'
          )}
        </span>
      </button>
      {sold && <Gain key={sold.n} gold={sold.gold} />}
    </div>
  );
}

/** One sale's gold, rising from the barrel and gone after a second. */
function Gain({ gold }: { gold: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOn(false), 1100);
    return () => clearTimeout(t);
  }, []);
  if (!on) return null;
  return (
    <span className="sb-gain" aria-hidden="true">
      +<Gold amount={gold} size={16} />
    </span>
  );
}
