import type { MinigamePhase } from '../../core';
import { useRef, useState } from 'react';
import { MAZE_TIME_UP, replay, STOP, TILT_LEFT, TILT_RIGHT } from '../../core/minigames/maze';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { motionScale, useKeys, useLoop } from './shared';
import './maze.css';

function Flag() {
  return (
    <svg viewBox="0 0 24 24" className="maze-flag" aria-hidden="true">
      <path d="M6 22V3" />
      <path className="maze-flag-cloth" d="M6 3h13l-3 4 3 4H6z" />
    </svg>
  );
}

/** The box's quarter turn (ms, as its CSS transition) before the marble rolls, and each cell it rolls. */
const TURN_MS = 300;
const ROLL_MS = 62;

function MazePlay({ ph }: { ph: MinigamePhase }) {
  const { ctx, dispatch } = useGame();
  const cfg = ctx.config.places.minigame.maze;
  const su = ph.setup.game === 'maze' ? ph.setup : null;
  const moves = ph.state.moves ?? [];
  const over = ph.state.stage === 'done';
  // The clock: when it runs out the maze ends with the coins taken so far.
  const [until] = useState(() => performance.now() + cfg.seconds * 1000);
  const [now, setNow] = useState(() => performance.now());
  // The tilt being shown: after the box turns, the marble rolls cell by cell. `n` is the move count it shows.
  const [roll, setRoll] = useState({ n: -1, t0: 0, slow: 1 });
  const sent = useRef(false);
  const before = su ? replay(su, moves.slice(0, -1)) : null;
  const after = su ? replay(su, moves) : null;
  // The cells the last tilt rolls over, from where the marble rested.
  const path = before && after ? [before.at, ...after.trail.slice(before.trail.length)] : [];
  const showing = roll.n === moves.length && moves.length > 0;
  const rollMs = (TURN_MS + (path.length - 1) * ROLL_MS) / roll.slow;
  const rolling = showing && now - roll.t0 < rollMs + 40;
  useLoop(!over || rolling, () => {
    const t = performance.now();
    setNow(t);
    if (!over && t >= until && !sent.current) {
      sent.current = true;
      dispatch({ type: 'minigameMove', move: MAZE_TIME_UP });
    }
  });
  const secs = Math.max(0, Math.ceil((until - now) / 1000));
  const tilt = (move: number): void => {
    if (!su || over || moves.length >= su.tilts) return;
    // With reduced motion the marble rolls at the same pace, its slide just slower and plainer.
    setRoll({ n: moves.length + 1, t0: performance.now(), slow: motionScale() });
    dispatch({ type: 'minigameMove', move });
  };
  useKeys((k) => {
    if (k === 'ArrowLeft') tilt(TILT_LEFT);
    if (k === 'ArrowRight') tilt(TILT_RIGHT);
  });
  if (!su || !after) return null;
  const n = su.rows.length;
  const { at, got, out } = after;
  const left = su.tilts - moves.length;
  // The box's turn so far, in quarter turns: right adds one, left takes one away (no spin back at a full turn).
  const quarter = moves.reduce((a, m) => a + (m === TILT_RIGHT ? 1 : -1), 0);
  const coinAt = new Map(su.coins.map((c, i) => [c, i]));
  // Where the marble is drawn: still while the box turns, then along the path (fractions between cells).
  const step = showing ? Math.max(0, ((now - roll.t0) * roll.slow - TURN_MS) / ROLL_MS) : Infinity;
  const reached = Math.min(path.length - 1, Math.floor(step));
  const cellAt = (c: number): [number, number] => [c % n, Math.floor(c / n)];
  const [ax, ay] = cellAt(path[reached] ?? at);
  const [bx, by] = cellAt(path[Math.min(path.length - 1, reached + 1)] ?? at);
  const f = Math.min(1, Math.max(0, step - reached));
  const [mx, my] = showing && step < path.length - 1 ? [ax + (bx - ax) * f, ay + (by - ay) * f] : cellAt(at);
  const settled = !showing || step >= path.length - 1;
  // A coin this tilt picks up stays until the marble reaches it.
  const taken = before ? new Set(before.got) : new Set<number>();
  const passed = new Set(showing ? path.slice(0, reached + 1) : path);
  const gold = got.length * cfg.coinGold;
  const paid = ph.state.paid?.gold ?? 0;

  return (
    <div className="panel-play">
      {over ? (
        <p className={`event-result maze-verdict ${paid > 0 ? 'is-gain' : ''}`} aria-live="polite">
          {mazeUi.verdict(ph, ctx.config.places.minigame)}
        </p>
      ) : (
        <p className="panel-status" aria-live="polite">
          {left} tilt{left === 1 ? '' : 's'} left ·{' '}
          <b key={got.length} className={`maze-count ${got.length > 0 ? 'maze-gain' : ''}`}>
            {got.length} of {su.coins.length}
          </b>{' '}
          coins · <span className={`maze-clock ${secs <= 10 ? 'loss' : ''}`}>{secs}s</span>
        </p>
      )}
      <div className="maze-stage">
        <div
          className="maze-frame"
          style={{
            ['--maze-n' as string]: n,
            ['--maze-turn' as string]: `${TURN_MS / roll.slow}ms`,
            transform: `rotate(${quarter * 90}deg)`,
          }}
          role="img"
          aria-label={`The maze, turned ${((quarter % 4) + 4) % 4} quarter turns. The marble is at row ${Math.floor(at / n) + 1}, column ${(at % n) + 1}.`}
        >
          {su.rows.flatMap((row, y) =>
            [...row].map((ch, x) => {
              const c = y * n + x;
              const coin = coinAt.get(c);
              const exit = c === su.exit;
              const fresh = coin !== undefined && got.includes(coin) && !taken.has(coin);
              return (
                <span
                  key={c}
                  className={`maze-cell ${ch === '#' ? 'is-wall' : ''} ${exit ? 'is-exit' : ''} ${exit && out && settled ? 'is-reached' : ''}`}
                >
                  {exit ? (
                    <Flag />
                  ) : coin === undefined || taken.has(coin) ? null : fresh && passed.has(c) ? (
                    <span className="maze-coin is-taken" style={{ ['--maze-q' as string]: quarter }}>
                      <span className="maze-plus">+{cfg.coinGold}</span>
                    </span>
                  ) : (
                    <span className="maze-coin" />
                  )}
                </span>
              );
            }),
          )}
          <span
            className={`maze-ball maze-marble ${out && settled ? 'is-out' : ''}`}
            style={{ ['--x' as string]: mx, ['--y' as string]: my }}
            aria-hidden="true"
          />
        </div>
      </div>
      <div className="maze-key" aria-hidden="true">
        <span>
          <span className="maze-ball" /> marble
        </span>
        <span>
          <span className="maze-coin" /> coin, {cfg.coinGold} gold
        </span>
        <span>
          <Flag /> exit, {cfg.exitGold} gold
        </span>
        {!over && <span className="maze-keys">← → tilt</span>}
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
            {gold > 0 ? `Stop with ${gold} gold` : 'Stop'}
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
    'Tilt the box a quarter turn left or right; the marble rolls until something stops it. Roll over the coins and out at the flag before the tilts or the clock run out.',
  reward: (cfg) =>
    `${cfg.maze.coinGold} gold a coin, ${cfg.maze.exitGold} for the exit (${cfg.maze.coins * cfg.maze.coinGold + cfg.maze.exitGold} in all).`,
  verdict: (ph) => {
    const gold = ph.state.paid?.gold ?? 0;
    const coins = ph.state.score ?? 0;
    const haul = coins > 0 ? ` with ${coins} coin${coins === 1 ? '' : 's'}` : '';
    if (ph.state.outcome === 'won') return `Out through the exit${haul}: ${gold} gold.`;
    if (ph.state.outcome === 'stopped')
      return gold > 0 ? `You stop with ${gold} gold.` : 'You stop. No gold.';
    const timeUp = ph.setup.game === 'maze' && (ph.state.moves ?? []).length < ph.setup.tilts;
    const why = timeUp ? 'Time is up' : 'Out of tilts';
    return gold > 0 ? `${why}: ${gold} gold.` : `${why}. No gold.`;
  },
  endLabel: (ph) => ((ph.state.paid?.gold ?? 0) > 0 ? 'Take the gold' : 'Leave'),
  Play: MazePlay,
};
