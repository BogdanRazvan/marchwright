import { useState } from 'react';
import { soldierLook, type SoldierLook } from '../../core/minigames/soldiers';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { type GameProps, useLater, useLoop } from './shared';
import './soldiers.css';

/** One soldier, drawn on a 60 × 80 card: plume, shield mark and the hand that holds the spear. */
function Soldier({ look, ring }: { readonly look: SoldierLook; readonly ring?: string }) {
  // Where the odd detail sits, ringed once the round is shown.
  const spot =
    ring === 'plume'
      ? { cx: 30, cy: 9, r: 9 }
      : ring === 'mark'
        ? { cx: 17, cy: 45, r: 13 }
        : ring === 'spear'
          ? { cx: look.spear === 'left' ? 14 : 46, cy: 8, r: 8 }
          : null;
  return (
    <svg className="soldier" viewBox="0 0 60 80" aria-hidden="true">
      <g
        className="soldier-spear"
        transform={look.spear === 'left' ? 'translate(60 0) scale(-1 1)' : undefined}
      >
        <line x1="46" y1="8" x2="46" y2="76" />
        <path d="M43 12 L46 3 L49 12 Z" />
      </g>
      <rect className="soldier-leg" x="22" y="56" width="6" height="20" />
      <rect className="soldier-leg" x="32" y="56" width="6" height="20" />
      <rect className="soldier-body" x="19" y="31" width="22" height="28" rx="3" />
      <circle className="soldier-face" cx="30" cy="22" r="8" />
      <path className="soldier-helm" d="M21 21 Q30 8 39 21 Z" />
      {look.plume === 'tall' ? (
        <path
          className="soldier-plume"
          d="M30 13 C28 6 30 0 35 -1 C33 4 33 9 30 13 Z"
          transform="translate(0 4)"
        />
      ) : (
        <circle className="soldier-plume" cx="30" cy="12" r="3.2" />
      )}
      <g transform="translate(17 44)">
        <path className="soldier-shield" d="M-9 -10 H9 V2 Q9 10 0 14 Q-9 10 -9 2 Z" />
        {look.mark === 'cross' ? (
          <path className="soldier-mark" d="M-5 0 H5 M0 -6 V6" />
        ) : (
          <circle className="soldier-mark" cx="0" cy="0" r="4" />
        )}
      </g>
      {spot && <circle className="soldier-ring" {...spot} />}
    </svg>
  );
}

type Stage = 'look' | 'pick' | 'shown';
interface Round {
  readonly odd: number;
  readonly detail: string;
  readonly look: number;
}

/** What set the odd soldier apart, in a few words. */
function oddText(look: SoldierLook, detail: string): string {
  if (detail === 'plume') return look.plume === 'tall' ? 'the only tall plume' : 'the only short plume';
  if (detail === 'mark')
    return look.mark === 'cross' ? 'the only cross on a shield' : 'the only ring on a shield';
  return 'the only spear on the left';
}

/**
 * Spot the Odd Soldier (spec 0111): each round the muster shows for `seconds`, then every soldier hides
 * behind its number and you pick the odd one's. The score is the rounds named right.
 */
function Soldiers({ rounds, finish }: GameProps & { readonly rounds: readonly Round[] }) {
  const { ctx } = useGame();
  const cfg = ctx.config.places.minigame.soldiers;
  const later = useLater();
  const [round, setRound] = useState(0);
  const [stage, setStage] = useState<Stage>('look');
  const [left, setLeft] = useState(cfg.seconds);
  // The look ends on the clock, not on frames counted, so a slow frame rate gives no extra time.
  const [until, setUntil] = useState(() => performance.now() + cfg.seconds * 1000);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [sent, setSent] = useState(false);
  const r = rounds[round];

  useLoop(stage === 'look', () => {
    const n = Math.max(0, (until - performance.now()) / 1000);
    setLeft(n);
    if (n <= 0) setStage('pick');
  });

  if (!r) return null;
  const pick = (i: number): void => {
    if (stage !== 'pick') return;
    setPicked(i);
    setStage('shown');
    setResults((rs) => [...rs, i === r.odd]);
  };
  const last = round >= rounds.length - 1;
  const next = (): void => {
    if (last) {
      if (sent) return;
      setSent(true);
      const right = results.filter(Boolean).length;
      later(() => finish(right), 0);
      return;
    }
    setRound(round + 1);
    setStage('look');
    setLeft(cfg.seconds);
    setUntil(performance.now() + cfg.seconds * 1000);
    setPicked(null);
  };

  const odd = soldierLook(r.look, true, r.detail);
  const right = picked === r.odd;
  const head = `Round ${round + 1} of ${rounds.length}`;
  const status =
    stage === 'look' ? (
      `${head}: one soldier is different. Remember the numbers.`
    ) : stage === 'pick' ? (
      `${head}: which number was the odd one?`
    ) : (
      <>
        <span className={right ? 'soldier-right' : 'soldier-wrong'}>{right ? 'Right!' : 'Wrong.'}</span>{' '}
        Soldier {r.odd + 1} had {oddText(odd, r.detail)}.
      </>
    );
  // The look's clock drains as a bar; its length is the share of the look still left.
  const share = Math.max(0, Math.min(1, left / cfg.seconds));
  return (
    <div className="panel-play soldiers-play">
      <div
        className="panel-tally soldier-tally"
        aria-label={`${results.filter(Boolean).length} of ${rounds.length} right`}
      >
        {rounds.map((_, i) => (
          <span
            key={i}
            className={`tally ${results[i] === true ? 'hit' : results[i] === false ? 'bust' : i === round ? 'now' : ''}`}
          >
            {results[i] === true ? '✓' : results[i] === false ? '×' : ''}
          </span>
        ))}
      </div>
      <p className="panel-status" aria-live="polite">
        {status}
      </p>
      <div className={`soldier-grid ${stage}`} key={round}>
        {Array.from({ length: cfg.count }, (_, i) => {
          const look = soldierLook(r.look, i === r.odd, r.detail);
          const mark = stage === 'shown' ? (i === r.odd ? 'odd' : i === picked ? 'wrong' : '') : '';
          // Each card turns over when the muster hides and again when it shows, a little after its neighbour.
          const turn = { animationDelay: `${i * 18}ms` };
          return (
            <button
              key={i}
              className={`soldier-card ${mark} ${i === picked ? 'picked' : ''}`}
              onClick={() => pick(i)}
              disabled={stage !== 'pick'}
              aria-label={`Soldier ${i + 1}`}
            >
              {stage === 'pick' ? (
                <span className="soldier-face-down" key="cover" style={turn}>
                  <span className="soldier-cover">{i + 1}</span>
                </span>
              ) : (
                <span className={`soldier-face-up ${stage}`} key="face" style={turn}>
                  <Soldier look={look} {...(mark === 'odd' ? { ring: r.detail } : {})} />
                  <span className="soldier-num">
                    {i + 1}
                    {mark === 'odd' ? ' · odd' : ''}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="soldier-foot">
        {stage === 'look' ? (
          <div className="soldier-clock" role="timer" aria-label={`${Math.ceil(left)} seconds left`}>
            <span className="soldier-clock-bar" style={{ transform: `scaleX(${share})` }} />
            <span className="soldier-clock-text">{Math.ceil(left)}s</span>
          </div>
        ) : stage === 'pick' ? (
          <p className="place-note">Pick a number.</p>
        ) : (
          <button className="btn primary" onClick={next} disabled={sent}>
            {last ? 'Finish' : 'Next round'}
          </button>
        )}
      </div>
    </div>
  );
}

export const soldiersUi: GameUi = {
  title: 'Spot the Odd Soldier',
  rules:
    'Numbered soldiers line up for a few seconds; one differs in a single detail. Then they hide behind their numbers: pick the odd one’s number.',
  reward: (cfg) =>
    `${cfg.soldiers.gold} gold a round right, ${cfg.soldiers.rounds} rounds, ${cfg.soldiers.seconds} seconds to look.`,
  verdict: (ph, cfg) => {
    const score = ph.state.score ?? 0;
    if (score === 0) return 'No odd soldier found. No gold.';
    return `${score} of ${cfg.soldiers.rounds} odd soldiers found.`;
  },
  forfeit: 0,
  Play: ({ ph, finish }) =>
    ph.setup.game === 'soldiers' ? <Soldiers rounds={ph.setup.rounds} finish={finish} /> : null,
};
