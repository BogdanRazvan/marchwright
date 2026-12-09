import type { MinigamePhase } from '../../core';
import { nimReplay } from '../../core/minigames/nim';
import { Gold } from '../components/Icon';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { useKeys } from './shared';
import './nim.css';

function NimPlay({ ph }: { ph: MinigamePhase }) {
  const { ctx, dispatch } = useGame();
  const cfg = ctx.config.places.minigame.nim;
  const setup = ph.setup.game === 'nim' ? ph.setup : null;
  const st = setup ? nimReplay(ctx, setup, ph.state.moves ?? []) : null;
  const most = st ? Math.min(cfg.take, st.pile) : 0;
  const take = (n: number): void => {
    if (n >= 1 && n <= most) dispatch({ type: 'minigameMove', move: n });
  };
  useKeys((k) => take(Number(k)));
  if (!st) return null;
  const lastTurns = st.turns.slice(-2);
  return (
    <div className="panel-play nim-play">
      <p className="panel-status">
        {st.pile} coin{st.pile === 1 ? '' : 's'} left
      </p>
      <div className="nim-pile" aria-hidden="true">
        {Array.from({ length: st.pile }, (_, i) => (
          <span key={i} className="nim-coin" />
        ))}
      </div>
      <div className="nim-hauls">
        <span>
          Your take: <Gold amount={st.you} size={18} />
        </span>
        <span>
          The dragon's: <Gold amount={st.dragon} size={18} />
        </span>
      </div>
      {lastTurns.length > 0 && (
        <p className="nim-log">
          {lastTurns
            .map((t) =>
              t.who === 'you'
                ? `You take ${t.took}.`
                : `The dragon takes ${t.took}${t.slip ? ', and its claw slips' : ''}.`,
            )
            .join(' ')}
        </p>
      )}
      <p className="place-note">Take 1 to {cfg.take}. The last coin doubles the take of whoever grabs it.</p>
      <div className="minigame-actions">
        {Array.from({ length: cfg.take }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" className="btn primary" disabled={n > most} onClick={() => take(n)}>
            Take {n}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Spec 0111: The Dragon's Pile. */
export const nimUi: GameUi = {
  title: "The Dragon's Pile",
  rules: `Take turns with the dragon to take coins from the pile; you keep what you take. The last coin doubles the take of whoever grabs it. The dragon is clever, but its claw slips now and then.`,
  reward: (cfg) => `Pays your take, up to ${cfg.maxGold} gold.`,
  verdict: (ph) => {
    const st = ph.state;
    const n = st.paid?.gold ?? 0;
    if (st.outcome === 'won') return `You take the last coin and double your take: ${n} gold.`;
    return `The dragon takes the last coin. You keep ${n} gold.`;
  },
  Play: NimPlay,
};
