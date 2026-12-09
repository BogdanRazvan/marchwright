import { useRef, useState, type CSSProperties } from 'react';
import type { MinigamePhase } from '../../core';
import { PIG_TRACK, pigAt, pigFinish } from '../../core/minigames/pigs';
import { Gold } from '../components/Icon';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { motionScale, useLater, useLoop } from './shared';
import './pigs.css';

/** A pig in profile, facing the finish; its legs stride while it runs. */
function PigArt() {
  return (
    <svg viewBox="0 0 40 26" width="40" height="26" aria-hidden="true">
      <rect className="pig-body pig-leg back" x="9" y="19" width="3" height="6" />
      <rect className="pig-body pig-leg front" x="23" y="19" width="3" height="6" />
      <ellipse className="pig-body" cx="18" cy="14" rx="14" ry="9" />
      <circle className="pig-body" cx="32" cy="12" r="6" />
      <ellipse className="pig-snout" cx="37" cy="13" rx="2.5" ry="2" />
      <circle className="pig-eye" cx="33" cy="10" r="0.9" />
      <path className="pig-body" d="M29 6 L31 2 L33 6 Z" />
      <path className="pig-tail" d="M4 12 q-4 -3 0 -5" />
    </svg>
  );
}

/** 1st, 2nd, 3rd, 4th. */
const ordinal = (n: number): string => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

/** The order the pigs cross the line in: pig indexes, first to last. */
function finishOrder(paces: readonly (readonly number[])[]): number[] {
  return paces.map((_, i) => i).sort((a, b) => pigFinish(paces[a] ?? []) - pigFinish(paces[b] ?? []));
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
          'Pick a pig, then a stake.'
        ) : (
          <>
            <span className="loss">−{stake} gold now</span>
            <span className="pigs-gain">
              +{pay} gold if {setup.pigs[pig]?.name} wins
            </span>
          </>
        )}
      </p>
      <div className="minigame-actions">
        <button type="button" className="btn primary" disabled={pig === null || stake > gold} onClick={bet}>
          {pig === null ? 'Pick a pig' : `Bet ${stake} gold`}
        </button>
      </div>
    </div>
  );
}

type PigsSetup = Extract<MinigamePhase['setup'], { game: 'pigs' }>;

/**
 * The four lanes, each pig where `at(i)` puts it (0 to the track's length). While `running`, the pigs not yet
 * home bob and stride; `place` marks each pig that has crossed with its finishing place.
 */
function Lanes({
  setup,
  pick,
  at,
  running = false,
  place = () => null,
  won = null,
}: {
  setup: PigsSetup;
  pick: number | null;
  at: (i: number) => number;
  running?: boolean;
  place?: (i: number) => number | null;
  won?: number | null;
}) {
  return (
    <ol className="pigs-lanes">
      {setup.pigs.map((p, i) => {
        const pl = place(i);
        const cls = [
          'pigs-lane',
          pick === i && 'mine',
          running && pl === null && 'running',
          pl !== null && 'home',
          won === i && 'won',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <li key={i} className={cls} style={{ '--lane': i } as CSSProperties}>
            <span className="pigs-name">
              {p.name} <i>{p.odds}×</i>
              {pick === i && <b>yours</b>}
            </span>
            <span className="pigs-track">
              <span className="pigs-pig" style={{ left: `calc(${(at(i) / PIG_TRACK) * 100}% * 0.88)` }}>
                <PigArt />
              </span>
              <span className="pigs-flag" aria-hidden="true" />
              {pl !== null && <span className={`pigs-place p${pl}`}>{ordinal(pl)}</span>}
            </span>
          </li>
        );
      })}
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
      later(() => finish(0), 700);
    }
  });
  if (!setup) return null;
  const pick = ph.state.pick ?? null;
  const order = finishOrder(setup.paces);
  const placeOf = (i: number): number => order.indexOf(i) + 1;
  const crossed = (i: number): boolean => pigFinish(setup.paces[i] ?? []) <= now;
  // While running, places count by distance; a pig that has crossed keeps its finishing place.
  const byNow = setup.paces
    .map((_, i) => i)
    .sort((a, b) =>
      crossed(a) || crossed(b)
        ? placeOf(a) - placeOf(b)
        : pigAt(setup.paces[b] ?? [], now) - pigAt(setup.paces[a] ?? [], now),
    );
  const lead = byNow[0] ?? 0;
  const name = (i: number): string => setup.pigs[i]?.name ?? '';
  const over = ph.state.stage === 'done';
  const mine = pick === null ? '' : name(pick);
  const status = over
    ? order.map((i, n) => `${ordinal(n + 1)} ${name(i)}`).join(' · ')
    : crossed(setup.winner)
      ? `${name(setup.winner)} wins${setup.winner === pick ? ': your pig!' : '!'}`
      : now < 0.6
        ? 'And they are off!'
        : lead === pick
          ? `${mine} leads!`
          : `${name(lead)} leads. ${mine} runs ${ordinal(byNow.indexOf(pick ?? 0) + 1)}.`;
  return (
    <div className="panel-play pigs-play">
      <p className="panel-status">
        Your bet: <Gold amount={ph.state.stake ?? 0} size={18} /> on <b>{mine}</b>
      </p>
      <Lanes
        setup={setup}
        pick={pick}
        at={(i) => pigAt(setup.paces[i] ?? [], now)}
        running={!over}
        place={(i) => (crossed(i) ? placeOf(i) : null)}
        won={crossed(setup.winner) ? setup.winner : null}
      />
      <p
        className={`panel-status pigs-status${crossed(setup.winner) && !over ? ' is-finish' : ''}`}
        aria-live="polite"
      >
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
  rules:
    'Back one of four pigs with a stake; long shots pay more. Then watch the race: once you bet, it runs by itself.',
  reward: (cfg) => `Your stake times your pig's odds, up to ${cfg.maxGold} gold.`,
  risk: (cfg) => `Your stake (${cfg.pigs.stakes.join(', ')} gold) if your pig loses.`,
  verdict: (ph, cfg) => {
    if (ph.setup.game !== 'pigs') return '';
    const setup = ph.setup;
    const won = setup.pigs[setup.winner]?.name ?? '';
    const pick = ph.state.pick ?? 0;
    const mine = setup.pigs[pick]?.name ?? '';
    if (ph.state.outcome === 'won') {
      const pay = Math.min(cfg.maxGold, (ph.state.stake ?? 0) * (setup.pigs[pick]?.odds ?? 0));
      return `${won} wins! Your bet pays ${pay} gold.`;
    }
    return `${won} wins. ${mine} comes ${ordinal(finishOrder(setup.paces).indexOf(pick) + 1)}.`;
  },
  Play: PigsPlay,
};
