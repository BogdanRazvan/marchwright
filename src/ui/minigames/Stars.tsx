import { useEffect, useState } from 'react';
import type { MinigamePhase } from '../../core';
import type { GameUi } from './registry';
import { useLater } from './shared';
import './stars.css';

type Stage = 'look' | 'draw' | 'over';

/** The share of the look the sign takes to trace on, and the cap per line (ms). */
const TRACE_SHARE = 0.3;
const TRACE_MAX_MS = 140;

function StarsPlay({ ph, finish }: { readonly ph: MinigamePhase; readonly finish: (score: number) => void }) {
  const later = useLater();
  const su = ph.setup.game === 'stars' ? ph.setup : null;
  const [stage, setStage] = useState<Stage>('look');
  // How many stars of the sign are drawn so far (the first counts from the start).
  const [done, setDone] = useState(1);
  const [wrong, setWrong] = useState<number | null>(null);
  const showMs = su?.showMs ?? 0;
  // The sign shows for `showMs`, then hides; the timer is cleared if the panel goes first.
  useEffect(() => {
    const id = window.setTimeout(() => setStage('draw'), showMs);
    return () => window.clearTimeout(id);
  }, [showMs]);
  if (!su) return null;
  const lines = su.path.length - 1;

  const pick = (i: number): void => {
    if (stage !== 'draw') return;
    if (i === su.path[done - 1]) return;
    if (i === su.path[done]) {
      const next = done + 1;
      setDone(next);
      if (next > lines) {
        setStage('over');
        later(() => finish(lines), 700);
      }
      return;
    }
    setWrong(i);
    setStage('over');
    later(() => finish(done - 1), 1100);
  };

  const at = (k: number) => su.stars[su.path[k] ?? 0] ?? { x: 0, y: 0 };
  const drawn = stage === 'look' ? lines : done - 1;
  const first = su.path[0];
  // While the sign shows, its lines trace on one after another in the first part of the look.
  const traceMs = Math.round(Math.min(TRACE_MAX_MS, (showMs * TRACE_SHARE) / Math.max(1, lines)));
  const won = stage === 'over' && wrong === null;
  const next = su.path[done];
  const line = (k: number, cls: string) => {
    const a = at(k);
    const b = at(k + 1);
    return (
      <line
        key={`${cls}-${k}`}
        className={cls}
        x1={a.x * 100}
        y1={a.y * 100}
        x2={b.x * 100}
        y2={b.y * 100}
        pathLength={1}
        style={{ ['--k' as string]: k }}
      />
    );
  };

  return (
    <div className="panel-play">
      <p className={`panel-status ${wrong !== null ? 'loss' : won ? 'star-gain' : ''}`} aria-live="polite">
        {stage === 'look'
          ? 'Watch the sign…'
          : stage === 'draw'
            ? `${done - 1} of ${lines} lines · click the next star`
            : wrong !== null
              ? `Wrong star · ${done - 1} of ${lines} lines`
              : `The whole sign · ${lines} of ${lines} lines`}
      </p>
      <div
        className={`star-sky ${stage} ${won ? 'won' : ''}`}
        style={{ ['--star-trace' as string]: `${traceMs}ms` }}
      >
        <svg className="star-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {Array.from({ length: drawn }, (_, k) => line(k, stage === 'look' ? 'star-hint' : 'star-drawn'))}
          {/* After a wrong star, the rest of the sign shows faintly: what was missed. */}
          {wrong !== null && Array.from({ length: lines - drawn }, (_, j) => line(drawn + j, 'star-missed'))}
        </svg>
        {su.stars.map((p, i) => {
          const used = su.path.slice(0, done).includes(i);
          const k = su.path.indexOf(i);
          const cls = [
            'star',
            i === first ? 'is-first' : '',
            stage === 'look' && k >= 0 ? 'is-sign' : '',
            used && stage !== 'look' ? 'is-on' : '',
            i === wrong ? 'is-wrong' : '',
            wrong !== null && i === next ? 'is-next' : '',
          ].join(' ');
          return (
            <button
              key={i}
              type="button"
              className={cls}
              style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, ['--k' as string]: Math.max(0, k) }}
              disabled={stage !== 'draw'}
              onClick={() => pick(i)}
              aria-label={
                i === first
                  ? 'The first star'
                  : i === wrong
                    ? 'Wrong star'
                    : wrong !== null && i === next
                      ? 'The right star'
                      : used
                        ? 'Star, drawn'
                        : 'Star'
              }
            >
              <span aria-hidden="true">{i === wrong ? '✕' : '✦'}</span>
            </button>
          );
        })}
        {stage === 'look' && (
          <span className="star-timer" style={{ animationDuration: `${showMs}ms` }} aria-hidden="true" />
        )}
      </div>
      {stage !== 'over' && (
        <p className="place-note star-hint-note">
          {stage === 'look'
            ? 'Mind the order of the lines.'
            : 'Start at the ringed star. One wrong star ends it.'}
        </p>
      )}
    </div>
  );
}

/** Spec 0111: The Star Map. */
export const starsUi: GameUi = {
  title: 'The Star Map',
  rules:
    'A sign of stars traces on for a moment, then hides among false stars. Redraw it line by line from the ringed star; one wrong star ends it.',
  reward: (cfg) =>
    `${cfg.stars.gold} gold a line, ${cfg.stars.allGold} more for the whole sign (${(cfg.stars.count - 1) * cfg.stars.gold + cfg.stars.allGold} in all).`,
  verdict: (ph, cfg) => {
    const lines = ph.state.score ?? 0;
    const all = ph.setup.game === 'stars' ? ph.setup.path.length - 1 : cfg.stars.count - 1;
    const gold = ph.state.paid?.gold ?? 0;
    if (lines >= all) return `The whole sign: ${gold} gold.`;
    if (lines === 0) return 'Wrong from the first line. No gold.';
    return `${lines} of ${all} lines: ${gold} gold.`;
  },
  forfeit: 0,
  Play: StarsPlay,
};
