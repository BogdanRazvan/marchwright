import type { MinigamePhase } from '../../core';
import { CHESTS_STOP, chestsPot } from '../../core/minigames/chests';
import { Gold } from '../components/Icon';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { useKeys } from './shared';
import './chests.css';

/** One chest: shut, or open with its gold showing. */
function ChestArt({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 64 52" width="64" height="52" aria-hidden="true">
      <rect className="chest-box" x="6" y="22" width="52" height="26" rx="3" />
      {open ? (
        <>
          <path className="chest-lid" d="M8 20 L14 4 L50 4 L56 20 Z" />
          <circle className="chest-coin" cx="24" cy="22" r="5" />
          <circle className="chest-coin" cx="34" cy="20" r="5" />
          <circle className="chest-coin" cx="42" cy="23" r="5" />
        </>
      ) : (
        <>
          <path className="chest-lid" d="M6 22 Q32 2 58 22 Z" />
          <rect className="chest-lock" x="28" y="24" width="8" height="10" rx="1" />
        </>
      )}
      <line className="chest-band" x1="6" y1="36" x2="58" y2="36" />
    </svg>
  );
}

function ChestsPlay({ ph }: { ph: MinigamePhase }) {
  const { ctx, dispatch } = useGame();
  const cfg = ctx.config.places.minigame.chests;
  const setup = ph.setup.game === 'chests' ? ph.setup : null;
  const opened = ph.state.moves ?? [];
  const pot = setup ? chestsPot(ctx, setup.mimic, opened) : 0;
  const open = (i: number): void => {
    if (!opened.includes(i)) dispatch({ type: 'minigameMove', move: i });
  };
  const stop = (): void => {
    if (opened.length > 0) dispatch({ type: 'minigameMove', move: CHESTS_STOP });
  };
  useKeys((k) => {
    const n = Number(k);
    if (Number.isInteger(n) && n >= 1 && n <= cfg.count) open(n - 1);
    else if (k === 's' || k === 'S') stop();
  });
  return (
    <div className="panel-play chests-play">
      <p className="panel-status">
        In the pot: <Gold amount={pot} size={18} /> · {opened.length} of {cfg.count} open
      </p>
      <div className="chests-row">
        {Array.from({ length: cfg.count }, (_, i) => {
          const isOpen = opened.includes(i);
          return (
            <button
              key={i}
              type="button"
              className={`chest${isOpen ? ' open' : ''}`}
              disabled={isOpen}
              onClick={() => open(i)}
              aria-label={isOpen ? `Chest ${i + 1}, open: ${cfg.gold} gold` : `Open chest ${i + 1}`}
            >
              <ChestArt open={isOpen} />
              <span className="chest-tag">
                {isOpen ? <span className="chest-gain">+{cfg.gold}</span> : i + 1}
              </span>
            </button>
          );
        })}
      </div>
      <div className="minigame-actions">
        <button type="button" className="btn primary" disabled={opened.length === 0} onClick={stop}>
          Stop with {pot} gold
        </button>
      </div>
    </div>
  );
}

/** Spec 0111: Six Chests. */
export const chestsUi: GameUi = {
  title: 'Six Chests',
  rules:
    'Open chests one at a time. One is a mimic: it eats the pot. Stop whenever you like and keep the gold.',
  reward: (cfg) => `Pays ${cfg.chests.gold} gold a chest, up to ${(cfg.chests.count - 1) * cfg.chests.gold}.`,
  risk: () => 'The mimic eats everything you found.',
  verdict: (ph, cfg) => {
    const n = ph.state.moves?.length ?? 0;
    if (ph.state.outcome === 'lost') return `The mimic bites on chest ${n}. The pot is gone.`;
    if (ph.state.outcome === 'won')
      return `${cfg.chests.count - 1} chests and no teeth. Only the mimic is left shut.`;
    return `${n} chest${n === 1 ? '' : 's'} open. You leave the rest shut.`;
  },
  Play: ChestsPlay,
};
