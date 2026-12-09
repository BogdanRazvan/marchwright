import type { MinigamePhase } from '../../core';
import { useRef, useState } from 'react';
import { MIRRORS_TIME_UP, mirrorStates, traceBeam } from '../../core/minigames/mirrors';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { useLoop } from './shared';
import './mirrors.css';

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

/** The beacon's glyph and a tower's, drawn in ink. */
function Tower({ lit }: { readonly lit: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className={`mir-tower ${lit ? 'lit' : ''}`} aria-hidden="true">
      {lit && (
        <path
          className="mir-flame"
          d="M20 3c4 5 6 8 2 12 3-1 4-3 4-5 3 4 1 9-6 9s-9-5-6-9c0 3 2 4 3 4-2-4 0-7 3-11z"
        />
      )}
      <path className="mir-stone" d="M13 37 15 18h10l2 19z" />
      <path className="mir-stone" d="M11 18h18v-4h-4v2h-3v-2h-4v2h-3v-2h-4z" />
      <path className="mir-slit" d="M19 24h2v5h-2z" />
    </svg>
  );
}

function MirrorsPlay({ ph }: { ph: MinigamePhase }) {
  const { ctx, dispatch } = useGame();
  const cfg = ctx.config.places.minigame.mirrors;
  const su = ph.setup.game === 'mirrors' ? ph.setup : null;
  const playing = ph.state.stage === 'playing';
  // The clock: when it runs out the beacon lights itself with the towers lit then.
  const [until] = useState(() => performance.now() + cfg.seconds * 1000);
  const [now, setNow] = useState(() => performance.now());
  const sent = useRef(false);
  useLoop(playing, () => {
    const t = performance.now();
    setNow(t);
    if (t >= until && !sent.current) {
      sent.current = true;
      dispatch({ type: 'minigameMove', move: MIRRORS_TIME_UP });
    }
  });
  const secs = Math.max(0, Math.ceil((until - now) / 1000));
  if (!su) return null;
  const n = su.size;
  const moves = ph.state.moves ?? [];
  const states = mirrorStates(su, moves);
  const beam = traceBeam(su, states);
  const left = su.turns - moves.length;
  const mirrorAt = new Map(su.mirrors.map((m, i) => [m.cell, i]));
  const walls = new Set(su.walls);
  const centre = (c: number): [number, number] => [(c % n) + 0.5, Math.floor(c / n) + 0.5];
  // The beam: from the beacon at the edge, through each cell, to half a cell past the last.
  const [bx, by] = centre(su.beacon.cell);
  const from: [number, number] = [bx - (DX[su.beacon.dir] ?? 0) * 0.5, by - (DY[su.beacon.dir] ?? 0) * 0.5];
  const last = beam.cells[beam.cells.length - 1] ?? su.beacon.cell;
  const [lx, ly] = centre(last);
  const to: [number, number] = [lx + (DX[beam.dir] ?? 0) * 0.5, ly + (DY[beam.dir] ?? 0) * 0.5];
  const points = [from, ...beam.cells.map(centre), to].map(([x, y]) => `${x},${y}`).join(' ');
  const turn = (i: number): void => {
    if (left > 0) dispatch({ type: 'minigameMove', move: i });
  };
  const side =
    su.beacon.dir === 1 ? 'left' : su.beacon.dir === 3 ? 'right' : su.beacon.dir === 2 ? 'top' : 'bottom';

  return (
    <div className="panel-play">
      <p className="panel-status" aria-live="polite">
        Turns left {left} · towers lit {beam.lit.length} of {su.towers.length}
        {playing && (
          <>
            {' '}
            · <span className={secs <= 10 ? 'loss' : ''}>{secs}s</span>
          </>
        )}
      </p>
      <div className="mir-board" style={{ ['--mir-n' as string]: n }}>
        <span
          className={`mir-beacon on-${side}`}
          style={{ left: `${(from[0] / n) * 100}%`, top: `${(from[1] / n) * 100}%` }}
          aria-label={`The beacon, on the ${side}`}
          role="img"
        />
        <div className="mir-grid" role="group" aria-label="The mirror field">
          {Array.from({ length: n * n }, (_, c) => {
            const m = mirrorAt.get(c);
            const t = su.towers.indexOf(c);
            if (m !== undefined) {
              const lean = states[m] === 0 ? '/' : '\\';
              return (
                <button
                  key={c}
                  type="button"
                  className={`mir-cell mir-mirror lean-${states[m]}`}
                  disabled={left <= 0}
                  onClick={() => turn(m)}
                  aria-label={`Mirror leaning ${lean === '/' ? 'right' : 'left'}, turn it`}
                >
                  <span className="mir-glass" aria-hidden="true" />
                </button>
              );
            }
            if (walls.has(c))
              return <span key={c} className="mir-cell mir-wall" role="img" aria-label="Stone wall" />;
            if (t >= 0) {
              const lit = beam.lit.includes(t);
              return (
                <span
                  key={c}
                  className="mir-cell mir-tower-cell"
                  role="img"
                  aria-label={lit ? 'Tower, lit' : 'Tower, dark'}
                >
                  <Tower lit={lit} />
                </span>
              );
            }
            return <span key={c} className="mir-cell" aria-hidden="true" />;
          })}
        </div>
        <svg className="mir-beam" viewBox={`0 0 ${n} ${n}`} preserveAspectRatio="none" aria-hidden="true">
          <polyline points={points} />
        </svg>
      </div>
      <p className="place-note">
        Click a mirror to turn it. Light all {su.towers.length} towers for {su.towers.length * cfg.gold} gold.
        The beacon can be lit once every tower is, or when your turns run out. After {cfg.seconds} seconds it
        lights itself.
      </p>
      <div className="minigame-actions">
        <button
          type="button"
          className="btn primary"
          disabled={left > 0 && beam.lit.length < su.towers.length}
          title={left > 0 && beam.lit.length < su.towers.length ? 'Light every tower first' : undefined}
          onClick={() => dispatch({ type: 'minigameMove', move: -1 })}
        >
          Light the beacon
        </button>
      </div>
    </div>
  );
}

/** Spec 0111: The Beacon Mirrors. */
export const mirrorsUi: GameUi = {
  title: 'The Beacon Mirrors',
  rules:
    'Turn the mirrors to bend the beacon’s beam through every tower. Stone walls stop it, and not every mirror is needed. You have only a few turns and 30 seconds.',
  reward: (cfg) => `${cfg.mirrors.gold} gold for each tower the beam lights.`,
  verdict: (ph, cfg) => {
    const lit = ph.state.score ?? 0;
    const all = ph.setup.game === 'mirrors' ? ph.setup.towers.length : cfg.mirrors.towers;
    if (lit >= all) return `The beam runs through every tower: ${lit * cfg.mirrors.gold} gold.`;
    if (lit === 0) return 'The beam lights no tower.';
    return `The beam lights ${lit} of ${all} towers: ${lit * cfg.mirrors.gold} gold.`;
  },
  Play: MirrorsPlay,
};
