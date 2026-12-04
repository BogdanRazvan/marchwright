import { Gold } from '../components/Icon';
import { useGame } from '../store';
import { useKeys } from './shared';

/** Pip spots on a 3 by 3 grid for faces 1 to 5. */
const PIPS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2],
  ],
  5: [
    [0, 0],
    [2, 0],
    [1, 1],
    [0, 2],
    [2, 2],
  ],
};

/** One face of the bone die: pips, or the skull (face 0). */
export function DieFace({ face, size = 96 }: { readonly face: number | null; readonly size?: number }) {
  return (
    <svg
      className="die"
      width={size}
      height={size}
      viewBox="0 0 60 60"
      role="img"
      aria-label={face === null ? 'The die' : face === 0 ? 'A skull' : `A ${face}`}
    >
      <rect className="die-body" x="3" y="3" width="54" height="54" rx="10" />
      {face === 0 ? (
        <g className="die-skull">
          <path d="M30 14 C19 14 15 22 15 29 C15 35 19 37 21 38 L21 45 L39 45 L39 38 C41 37 45 35 45 29 C45 22 41 14 30 14 Z" />
          <circle className="die-eye" cx="24" cy="29" r="4.5" />
          <circle className="die-eye" cx="36" cy="29" r="4.5" />
        </g>
      ) : (
        (PIPS[face ?? 0] ?? []).map(([x, y], i) => (
          <circle key={i} className="die-pip" cx={15 + x * 15} cy={15 + y * 15} r="5" />
        ))
      )}
    </svg>
  );
}

/**
 * Bones (spec 0059 step 6): roll the die, each number adds to the pot, stop any time; a skull loses the
 * pot. The faces come from the phase; each roll goes to the core.
 */
export function Bones({
  rolls,
  rolled,
  pot,
}: {
  readonly rolls: readonly number[];
  readonly rolled: number;
  readonly pot: number;
}) {
  const { ctx, dispatch } = useGame();
  const cap = ctx.config.places.minigame.maxGold;
  const face = rolled > 0 ? (rolls[rolled - 1] ?? null) : null;
  const roll = (): void => void dispatch({ type: 'minigameStep', choice: 'roll' });
  const stop = (): void => {
    if (rolled > 0) dispatch({ type: 'minigameStep', choice: 'stop' });
  };
  useKeys((k) => {
    if (k === 'r' || k === ' ') roll();
    if (k === 's') stop();
  });
  return (
    <div className="panel-play">
      <div className="bones-table">
        <span key={rolled} className="die-roll">
          <DieFace face={face} />
        </span>
        <div className="bones-pot">
          <span className="dim small">The pot</span>
          <Gold amount={pot} size={28} />
          <span className="dim small">pays up to {cap}</span>
        </div>
      </div>
      <p className="panel-status" aria-live="polite">
        {rolled === 0
          ? 'Roll to start the pot.'
          : `Rolled a ${face}. ${rolled} roll${rolled === 1 ? '' : 's'} so far.`}
      </p>
      <div className="minigame-actions">
        <button className="btn primary" onClick={roll} autoFocus>
          Roll (R)
        </button>
        <button className="btn" onClick={stop} disabled={rolled === 0}>
          Stop with <Gold amount={pot} size={16} /> (S)
        </button>
      </div>
    </div>
  );
}
