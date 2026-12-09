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
        <g className="mir-fire">
          <path
            className="mir-flame"
            d="M20 3c4 5 6 8 2 12 3-1 4-3 4-5 3 4 1 9-6 9s-9-5-6-9c0 3 2 4 3 4-2-4 0-7 3-11z"
          />
        </g>
      )}
      <path className="mir-stone" d="M13 37 15 18h10l2 19z" />
      <path className="mir-stone" d="M11 18h18v-4h-4v2h-3v-2h-4v2h-3v-2h-4z" />
      <path className="mir-slit" d="M19 24h2v5h-2z" />
    </svg>
  );
}

/** Points along a polyline, as an SVG `points` string. */
const pts = (ps: readonly (readonly [number, number])[]): string => ps.map(([x, y]) => `${x},${y}`).join(' ');

/** How long the beam takes to draw a cell of new path, and its cap for the whole stretch (ms). */
const BEAM_CELL_MS = 45;
const BEAM_MAX_MS = 380;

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
  const all = su.towers.length;
  const ready = beam.lit.length >= all || left <= 0;
  const mirrorAt = new Map(su.mirrors.map((m, i) => [m.cell, i]));
  const walls = new Set(su.walls);
  const centre = (c: number): [number, number] => [(c % n) + 0.5, Math.floor(c / n) + 0.5];
  // The beam: from the beacon at the edge, through each cell, to half a cell past the last.
  const [bx, by] = centre(su.beacon.cell);
  const from: [number, number] = [bx - (DX[su.beacon.dir] ?? 0) * 0.5, by - (DY[su.beacon.dir] ?? 0) * 0.5];
  const last = beam.cells[beam.cells.length - 1] ?? su.beacon.cell;
  const [lx, ly] = centre(last);
  const to: [number, number] = [lx + (DX[beam.dir] ?? 0) * 0.5, ly + (DY[beam.dir] ?? 0) * 0.5];
  // What the beam did before the last turn: the part both share stays put, the new part draws on from the
  // mirror that turned (the whole beam draws on from the beacon when the board first shows).
  const before = moves.length > 0 ? traceBeam(su, mirrorStates(su, moves.slice(0, -1))) : null;
  let keep = 0;
  while (keep < beam.cells.length && before && before.cells[keep] === beam.cells[keep]) keep++;
  const same =
    before !== null && keep === beam.cells.length && keep === before.cells.length && before.dir === beam.dir;
  const kept: [number, number][] = same
    ? [from, ...beam.cells.map(centre), to]
    : keep > 0
      ? [from, ...beam.cells.slice(0, keep).map(centre)]
      : [];
  const fresh: [number, number][] = same
    ? []
    : [keep > 0 ? centre(beam.cells[keep - 1] ?? last) : from, ...beam.cells.slice(keep).map(centre), to];
  // The length along the new part to each of its points, to time the draw and each tower catching fire.
  const along: number[] = [0];
  for (let i = 1; i < fresh.length; i++) {
    const [ax, ay] = fresh[i - 1] ?? [0, 0];
    const [cx, cy] = fresh[i] ?? [0, 0];
    along.push((along[i - 1] ?? 0) + Math.abs(cx - ax) + Math.abs(cy - ay));
  }
  const span = along[along.length - 1] ?? 0;
  const drawMs = Math.min(BEAM_MAX_MS, span * BEAM_CELL_MS);
  /** When the drawing beam reaches tower cell `c` (ms), or 0 when it was lit already. */
  const reach = (c: number): number => {
    const k = beam.cells.indexOf(c);
    if (k < keep || span === 0) return 0;
    return Math.round(((along[k - keep + 1] ?? span) / span) * drawMs);
  };
  const turned = moves[moves.length - 1];
  const turn = (i: number): void => {
    if (left > 0) dispatch({ type: 'minigameMove', move: i });
  };
  const side =
    su.beacon.dir === 1 ? 'left' : su.beacon.dir === 3 ? 'right' : su.beacon.dir === 2 ? 'top' : 'bottom';
  const gold = beam.lit.length * cfg.gold;

  return (
    <div className="panel-play">
      <p className="panel-status" aria-live="polite">
        {left} turn{left === 1 ? '' : 's'} left ·{' '}
        <b key={beam.lit.length} className={`mir-count ${beam.lit.length > 0 ? 'mir-gain' : ''}`}>
          {beam.lit.length} of {all}
        </b>{' '}
        towers lit
        {playing && (
          <>
            {' '}
            · <span className={`mir-clock ${secs <= 10 ? 'loss' : ''}`}>{secs}s</span>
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
                  disabled={left <= 0 || !playing}
                  onClick={() => turn(m)}
                  aria-label={`Mirror leaning ${lean === '/' ? 'right' : 'left'}, turn it`}
                >
                  <span className="mir-glass" aria-hidden="true" />
                  {turned === m && <span key={moves.length} className="mir-ping" aria-hidden="true" />}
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
                  style={{ ['--mir-d' as string]: `${lit ? reach(c) : 0}ms` }}
                >
                  <Tower lit={lit} />
                </span>
              );
            }
            return <span key={c} className="mir-cell" aria-hidden="true" />;
          })}
        </div>
        <svg className="mir-beam" viewBox={`0 0 ${n} ${n}`} preserveAspectRatio="none" aria-hidden="true">
          {kept.length > 1 && <polyline points={pts(kept)} />}
          {fresh.length > 1 && (
            <polyline
              key={moves.length}
              className="mir-fresh"
              points={pts(fresh)}
              pathLength={1}
              style={{ ['--mir-draw' as string]: `${drawMs}ms` }}
            />
          )}
        </svg>
      </div>
      {playing && (
        <p className="place-note mir-hint">
          {!ready ? (
            <>
              Click a mirror to turn it. Light all {all} towers for {all * cfg.gold} gold.
            </>
          ) : beam.lit.length >= all ? (
            <>Every tower is lit. Light the beacon for {gold} gold.</>
          ) : (
            <>No turns left. Light the beacon{gold > 0 ? ` for ${gold} gold` : ''}.</>
          )}
        </p>
      )}
      <div className="minigame-actions">
        <button
          type="button"
          className={`btn primary ${ready ? 'mir-ready' : ''}`}
          disabled={!ready}
          title={ready ? undefined : 'Light every tower first'}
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
    'Turn the mirrors to bend the beacon’s beam through every tower. Walls block it, and not every mirror matters. Turns are few and the clock is short.',
  reward: (cfg) => `${cfg.mirrors.gold} gold for each tower lit.`,
  verdict: (ph, cfg) => {
    const lit = ph.state.score ?? 0;
    const all = ph.setup.game === 'mirrors' ? ph.setup.towers.length : cfg.mirrors.towers;
    if (lit >= all) return `Every tower lit: ${lit * cfg.mirrors.gold} gold.`;
    if (lit === 0) return 'No tower lit. No gold.';
    return `${lit} of ${all} towers lit: ${lit * cfg.mirrors.gold} gold.`;
  },
  Play: MirrorsPlay,
};
