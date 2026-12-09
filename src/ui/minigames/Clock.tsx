import './clock.css';

/** Under this many seconds the clock turns red and its number beats each second. */
const LOW = 10;

/**
 * A timed game's clock (Beacon Mirrors, Tilt Maze): a wide bar that drains with an hourglass and the seconds
 * left in large type, so the time limit reads at a glance.
 */
export function Clock({ left, total }: { readonly left: number; readonly total: number }) {
  const secs = Math.max(0, Math.ceil(left));
  const share = Math.max(0, Math.min(1, left / total));
  const low = secs <= LOW;
  return (
    <div className={`game-clock ${low ? 'low' : ''}`} role="timer" aria-label={`${secs} seconds left`}>
      <svg className="game-clock-glass" viewBox="0 0 20 28" aria-hidden="true">
        <path d="M3 2 H17 M3 26 H17 M5 2 C5 10 15 10 15 14 C15 18 5 18 5 26 M15 2 C15 10 5 10 5 14 C5 18 15 18 15 26" />
      </svg>
      <span className="game-clock-track">
        <span className="game-clock-bar" style={{ transform: `scaleX(${share})` }} />
      </span>
      <b key={low ? secs : 'calm'} className="game-clock-secs">
        {secs}s
      </b>
    </div>
  );
}
