import { useRef, useState } from 'react';
import type { MinigamePhase } from '../../core';
import { PIG_TRACK, pigAt, pigFinish } from '../../core/minigames/pigs';
import { Gold } from '../components/Icon';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { motionScale, useLater, useLoop } from './shared';
import './pigs.css';

/** A pig in profile, facing the finish. */
function PigArt() {
  return (
    <svg viewBox="0 0 40 26" width="40" height="26" aria-hidden="true">
      <ellipse className="pig-body" cx="18" cy="14" rx="14" ry="9" />
      <circle className="pig-body" cx="32" cy="12" r="6" />
      <ellipse className="pig-snout" cx="37" cy="13" rx="2.5" ry="2" />
      <path className="pig-body" d="M29 6 L31 2 L33 6 Z" />
      <rect className="pig-body" x="9" y="20" width="3" height="5" />
      <rect className="pig-body" x="23" y="20" width="3" height="5" />
      <path className="pig-tail" d="M4 12 q-4 -3 0 -5" />
    </svg>
  );
}

/** Before the bet: a pig and a stake, and what it costs and pays. */
function PigsBet({ ph }: { ph: MinigamePhase }) {
  const { ctx, run, dispatch } = useGame();
  const cfg = ctx.config.places.minigame;
  const setup = ph.setup.game === 'pigs' ? ph.setup : null;
  const gold = run?.gold ?? 0;
  const [pig, setPig] = useState<number | null>(null);
  const [stake, setStake] = useState(Math.min(...cfg.pigs.stakes));
  if (!setup) return null;
  const pay = pig === null ? 0 : Math.min(cfg.maxGold, stake * (setup.pigs[pig]?.odds ?? 0));
  const bet = (): void => {
    if (pig !== null && stake <= gold) dispatch({ type: 'minigameMove', move: pig, amount: stake });
  };
  return (
    <div className="panel-play pigs-play">
      <Lanes setup={setup} pick={pig} at={() => 0} />
      <div className="pigs-choice" role="group" aria-label="Your pig">
        <span className="pigs-label">Pig</span>
        {setup.pigs.map((p, i) => (
          <button
            key={i}
            type="button"
            className="btn pigs-pick"
            aria-pressed={pig === i}
            onClick={() => setPig(i)}
          >
            {p.name} <i>{p.odds}×</i>
          </button>
        ))}
      </div>
      <div className="pigs-choice" role="group" aria-label="Your stake">
        <span className="pigs-label">Stake</span>
        {cfg.pigs.stakes.map((v) => (
          <button
            key={v}
            type="button"
            className="btn pigs-pick"
            aria-pressed={stake === v}
            disabled={v > gold}
            onClick={() => setStake(v)}
          >
            <Gold amount={v} size={16} />
          </button>
        ))}
      </div>
      <p className="pigs-terms" aria-live="polite">
        {pig === null ? (
          'Choose a pig and a stake.'
        ) : (
          <>
            <span className="loss">It costs −{stake} gold</span>
            <span className="pigs-gain">A win pays +{pay} gold</span>
          </>
        )}
      </p>
      <div className="minigame-actions">
        <button type="button" className="btn primary" disabled={pig === null || stake > gold} onClick={bet}>
          Place the bet
        </button>
      </div>
    </div>
  );
}

type PigsSetup = Extract<MinigamePhase['setup'], { game: 'pigs' }>;

/** The four lanes, each pig where `at(i)` puts it (0 to the track's length). */
function Lanes({ setup, pick, at }: { setup: PigsSetup; pick: number | null; at: (i: number) => number }) {
  return (
    <ol className="pigs-lanes">
      {setup.pigs.map((p, i) => (
        <li key={i} className={`pigs-lane${pick === i ? ' mine' : ''}`}>
          <span className="pigs-name">
            {p.name} <i>{p.odds}×</i>
            {pick === i && <b>yours</b>}
          </span>
          <span className="pigs-track">
            <span className="pigs-pig" style={{ left: `calc(${(at(i) / PIG_TRACK) * 100}% * 0.88)` }}>
              <PigArt />
            </span>
            <span className="pigs-flag" aria-hidden="true" />
          </span>
        </li>
      ))}
    </ol>
  );
}

/** After the bet: the race runs by itself from the rolled paces, then reports. */
function PigsRace({ ph, finish }: { ph: MinigamePhase; finish: (score: number) => void }) {
  const setup = ph.setup.game === 'pigs' ? ph.setup : null;
  const reported = useRef(false);
  const [now, setNow] = useState(0);
  const later = useLater();
  const end = setup ? Math.max(...setup.paces.map(pigFinish)) : 0;
  // Wall clock time, so a slow frame rate does not slow the race down.
  const start = useRef<number | null>(null);
  useLoop(now < end && !!setup, () => {
    const at = performance.now();
    start.current ??= at;
    const next = Math.min(end, ((at - start.current) / 1000) * motionScale());
    setNow(next);
    if (next >= end && !reported.current) {
      reported.current = true;
      later(() => finish(0), 900);
    }
  });
  if (!setup) return null;
  const pick = ph.state.pick ?? null;
  const crossed = setup.paces.map((p) => pigFinish(p) <= now);
  const lead = setup.paces.reduce((b, p, i) => (pigAt(p, now) > pigAt(setup.paces[b] ?? [], now) ? i : b), 0);
  const name = (i: number): string => setup.pigs[i]?.name ?? '';
  const status = crossed[setup.winner]
    ? `${name(setup.winner)} wins by a snout${setup.winner === pick ? '. Your pig!' : '.'}`
    : now < 0.5
      ? 'They are off!'
      : `${name(lead)} leads.`;
  return (
    <div className="panel-play pigs-play">
      <p className="panel-status">
        At stake: <Gold amount={ph.state.stake ?? 0} size={18} /> on {name(pick ?? 0)}
      </p>
      <Lanes setup={setup} pick={pick} at={(i) => pigAt(setup.paces[i] ?? [], now)} />
      <p className="panel-status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}

function PigsPlay({ ph, finish }: { ph: MinigamePhase; finish: (score: number) => void }) {
  return ph.state.pick === undefined ? <PigsBet ph={ph} /> : <PigsRace ph={ph} finish={finish} />;
}

/** Spec 0111: the Pig Race. */
export const pigsUi: GameUi = {
  title: 'The Pig Race',
  rules: 'Back one of four pigs with a stake. The long shots pay more. Then the race runs: just watch.',
  reward: (cfg) => `Your stake times your pig's odds, up to ${cfg.maxGold} gold.`,
  risk: (cfg) => `Your stake, ${cfg.pigs.stakes.join(', ')} gold, if your pig loses.`,
  verdict: (ph) => {
    if (ph.setup.game !== 'pigs') return '';
    const won = ph.setup.pigs[ph.setup.winner]?.name ?? '';
    const mine = ph.setup.pigs[ph.state.pick ?? 0]?.name ?? '';
    return ph.state.outcome === 'won'
      ? `${won} wins by a snout. Your bet pays.`
      : `${won} wins. ${mine} trots in after.`;
  },
  Play: PigsPlay,
};
