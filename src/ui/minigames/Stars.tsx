import { useEffect, useState } from 'react';
import type { MinigamePhase } from '../../core';
import type { GameUi } from './registry';
import { useLater } from './shared';
import './stars.css';

type Stage = 'look' | 'draw' | 'over';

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
  const shown = stage === 'look' ? lines : done - 1;
  const first = su.path[0];

  return (
    <div className="panel-play">
      <p className="panel-status" aria-live="polite">
        {stage === 'look'
          ? 'Watch the sign…'
          : stage === 'draw'
            ? `Lines ${done - 1} of ${lines}: click the next star`
            : wrong !== null
              ? `Wrong star after ${done - 1} line${done - 1 === 1 ? '' : 's'}.`
              : 'The whole sign!'}
      </p>
      <div className={`star-sky ${stage}`}>
        <svg className="star-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {Array.from({ length: shown }, (_, k) => {
            const a = at(k);
            const b = at(k + 1);
            return (
              <line
                key={k}
                className={stage === 'look' ? 'star-hint' : 'star-drawn'}
                x1={a.x * 100}
                y1={a.y * 100}
                x2={b.x * 100}
                y2={b.y * 100}
                style={{ ['--k' as string]: k }}
              />
            );
          })}
        </svg>
        {su.stars.map((p, i) => {
          const used = su.path.slice(0, done).includes(i);
          const cls = [
            'star',
            i === first ? 'is-first' : '',
            used && stage !== 'look' ? 'is-on' : '',
            i === wrong ? 'is-wrong' : '',
          ].join(' ');
          return (
            <button
              key={i}
              type="button"
              className={cls}
              style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
              disabled={stage !== 'draw'}
              onClick={() => pick(i)}
              aria-label={
                i === first ? 'The first star' : i === wrong ? 'Wrong star' : used ? 'Star, drawn' : 'Star'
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
      <p className="place-note">
        The ringed star is the first. Redraw the lines in order; one wrong star ends it.
      </p>
    </div>
  );
}

/** Spec 0111: The Star Map. */
export const starsUi: GameUi = {
  title: 'The Star Map',
  rules: `A sign of stars is drawn for two seconds, then hidden among false stars. Redraw it in order from the ringed star; one wrong star ends it.`,
  reward: (cfg) =>
    `${cfg.stars.gold} gold a line, and ${cfg.stars.allGold} more for the whole sign (${(cfg.stars.count - 1) * cfg.stars.gold + cfg.stars.allGold} gold).`,
  verdict: (ph, cfg) => {
    const lines = ph.state.score ?? 0;
    const all = ph.setup.game === 'stars' ? ph.setup.path.length - 1 : cfg.stars.count - 1;
    const gold = ph.state.paid?.gold ?? 0;
    if (lines >= all) return `You redraw the whole sign: ${gold} gold.`;
    if (lines === 0) return 'The first line goes astray. No gold.';
    return `You redraw ${lines} of ${all} lines: ${gold} gold.`;
  },
  forfeit: 0,
  Play: StarsPlay,
};
