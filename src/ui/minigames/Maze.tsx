import type { MinigamePhase } from '../../core';
import { useRef, useState } from 'react';
import { MAZE_TIME_UP, replay, STOP, TILT_LEFT, TILT_RIGHT } from '../../core/minigames/maze';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { useKeys, useLoop } from './shared';
import './maze.css';

function Flag() {
  return (
    <svg viewBox="0 0 24 24" className="maze-flag" aria-hidden="true">
      <path d="M6 22V3" />
      <path className="maze-flag-cloth" d="M6 3h13l-3 4 3 4H6z" />
    </svg>
  );
}

function MazePlay({ ph }: { ph: MinigamePhase }) {
  const { ctx, dispatch } = useGame();
  const cfg = ctx.config.places.minigame.maze;
  const su = ph.setup.game === 'maze' ? ph.setup : null;
  const moves = ph.state.moves ?? [];
  const over = ph.state.stage === 'done';
  // The clock: when it runs out the maze ends with the coins taken so far.
  const [until] = useState(() => performance.now() + cfg.seconds * 1000);
  const [now, setNow] = useState(() => performance.now());
  const sent = useRef(false);
  useLoop(!over, () => {
    const t = performance.now();
    setNow(t);
    if (t >= until && !sent.current) {
      sent.current = true;
      dispatch({ type: 'minigameMove', move: MAZE_TIME_UP });
    }
  });
  const secs = Math.max(0, Math.ceil((until - now) / 1000));
  const tilt = (move: number): void => {
    if (su && !over && moves.length < su.tilts) dispatch({ type: 'minigameMove', move });
  };
  useKeys((k) => {
    if (k === 'ArrowLeft') tilt(TILT_LEFT);
    if (k === 'ArrowRight') tilt(TILT_RIGHT);
  });
  if (!su) return null;
  const n = su.rows.length;
  const { at, got } = replay(su, moves);
  const left = su.tilts - moves.length;
  // The box's turn so far, in quarter turns: right adds one, left takes one away (no spin back at a full turn).
  const quarter = moves.reduce((a, m) => a + (m === TILT_RIGHT ? 1 : -1), 0);
  const coinAt = new Map(su.coins.map((c, i) => [c, i]));

  return (
    <div className="panel-play">
      <p className="panel-status" aria-live="polite">
        {over ? (
          mazeUi.verdict(ph, ctx.config.places.minigame)
        ) : (
          <>
            Tilts left {left} · coins {got.length} of {su.coins.length} ·{' '}
            <span className={secs <= 10 ? 'loss' : ''}>{secs}s</span>
          </>
        )}
      </p>
      <div className="maze-stage">
        <div
          className="maze-frame"
          style={{ ['--maze-n' as string]: n, transform: `rotate(${quarter * 90}deg)` }}
          role="img"
          aria-label={`The maze, turned ${((quarter % 4) + 4) % 4} quarter turns. The marble is at row ${Math.floor(at / n) + 1}, column ${(at % n) + 1}.`}
        >
          {su.rows.flatMap((row, y) =>
            [...row].map((ch, x) => {
              const c = y * n + x;
              const coin = coinAt.get(c);
              return (
                <span
                  key={c}
                  className={`maze-cell ${ch === '#' ? 'is-wall' : ''} ${c === su.exit ? 'is-exit' : ''}`}
                >
                  {c === at ? (
                    <span className="maze-ball" />
                  ) : c === su.exit ? (
                    <Flag />
                  ) : coin !== undefined && !got.includes(coin) ? (
                    <span className="maze-coin" />
                  ) : null}
                </span>
              );
            }),
          )}
        </div>
      </div>
      <div className="maze-key" aria-hidden="true">
        <span>
          <span className="maze-ball" /> marble
        </span>
        <span>
          <span className="maze-coin" /> {cfg.coinGold} gold
        </span>
        <span>
          <Flag /> exit, {cfg.exitGold} gold
        </span>
      </div>
      {!over && (
        <div className="minigame-actions">
          <button type="button" className="btn primary" disabled={left <= 0} onClick={() => tilt(TILT_LEFT)}>
            ⟲ Tilt left
          </button>
          <button type="button" className="btn primary" disabled={left <= 0} onClick={() => tilt(TILT_RIGHT)}>
            Tilt right ⟳
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => dispatch({ type: 'minigameMove', move: STOP })}
          >
            Stop, keep the coins
          </button>
        </div>
      )}
    </div>
  );
}

/** Spec 0111: The Tilt Maze. */
export const mazeUi: GameUi = {
  title: 'The Tilt Maze',
  rules:
    'Tilt the box a quarter turn left or right and the marble rolls until something stops it. Roll it over coins and out through the flag before the tilts or the 30 seconds run out.',
  reward: (cfg) =>
    `${cfg.maze.coinGold} gold a coin, ${cfg.maze.exitGold} for the exit (${cfg.maze.coins * cfg.maze.coinGold + cfg.maze.exitGold} gold).`,
  verdict: (ph) => {
    const gold = ph.state.paid?.gold ?? 0;
    const coins = ph.state.score ?? 0;
    const haul = coins > 0 ? ` with ${coins} coin${coins === 1 ? '' : 's'}` : '';
    if (ph.state.outcome === 'won') return `The marble rolls out through the exit${haul}: ${gold} gold.`;
    if (ph.state.outcome === 'stopped')
      return gold > 0 ? `You stop and keep ${gold} gold.` : 'You stop. No gold.';
    const timeUp = ph.setup.game === 'maze' && (ph.state.moves ?? []).length < ph.setup.tilts;
    const why = timeUp ? 'Time is up' : 'Out of tilts';
    return gold > 0 ? `${why}. You keep ${gold} gold.` : `${why}, and no gold.`;
  },
  endLabel: (ph) => ((ph.state.paid?.gold ?? 0) > 0 ? 'Take the gold' : 'Leave'),
  Play: MazePlay,
};
