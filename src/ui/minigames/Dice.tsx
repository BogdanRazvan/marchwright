import type { MinigamePhase } from '../../core';
import { DICE_KEEP, diceRound, diceRounds } from '../../core/minigames/dice';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { useKeys } from './shared';
import './dice.css';

const PIPS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2],
  ],
  5: [
    [0, 0],
    [2, 0],
    [1, 1],
    [0, 2],
    [2, 2],
  ],
  6: [
    [0, 0],
    [2, 0],
    [0, 1],
    [2, 1],
    [0, 2],
    [2, 2],
  ],
};

/** One die, its pips drawn. */
function Die({ value, size = 48 }: { value: number; size?: number }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} role="img" aria-label={`${value}`}>
      <rect className="die-body" x="4" y="4" width="52" height="52" rx="9" />
      {(PIPS[value] ?? []).map(([x, y], i) => (
        <circle key={i} className="die-bone" cx={16 + x * 14} cy={16 + y * 14} r="5" />
      ))}
    </svg>
  );
}

function DicePlay({ ph }: { ph: MinigamePhase }) {
  const { ctx, dispatch } = useGame();
  const cfg = ctx.config.places.minigame.dice;
  const setup = ph.setup.game === 'dice' ? ph.setup : null;
  const moves = ph.state.moves ?? [];
  const done = setup ? diceRounds(setup, moves) : [];
  const now = setup?.rounds[moves.length];
  const last = done[done.length - 1];
  const wins = done.filter((r) => r.won).length;
  const choose = (move: number): void => {
    dispatch({ type: 'minigameMove', move });
  };
  useKeys((k) => {
    if (!now) return;
    if (k === '1') choose(0);
    else if (k === '2') choose(1);
    else if (k === 'k' || k === 'K') choose(DICE_KEEP);
  });
  if (!setup) return null;
  // Once the last round is played the board keeps showing it.
  const over = !now;
  const round = now ?? setup.rounds[done.length - 1];
  if (!round) return null;
  const preview = now ? diceRound(setup, moves.length, DICE_KEEP) : last;
  const yourDice = now ? now.you : (last?.you ?? round.you);
  return (
    <div className="panel-play dice-play">
      <p className="panel-status">
        {over
          ? `${wins} of ${setup.rounds.length} rounds won, ${cfg.gold} gold each`
          : `Round ${moves.length + 1} of ${setup.rounds.length} · won ${wins}, ${cfg.gold} gold each`}
      </p>
      <div className="dice-sides">
        <div className="dice-side">
          <span className="dice-who">You</span>
          <span className="die-roll" key={`y${moves.length}`}>
            {yourDice.map((d, i) => (
              <Die key={i} value={d} />
            ))}
          </span>
          <span className="dice-total">{preview?.yours}</span>
        </div>
        <div className="dice-side">
          <span className="dice-who">The keeper</span>
          <span className="die-roll" key={`k${moves.length}`}>
            {round.keeper.map((d, i) => (
              <Die key={i} value={d} />
            ))}
          </span>
          <span className="dice-total">{preview?.theirs}</span>
        </div>
      </div>
      {now && (
        <>
          <p className="place-note">The keeper wins ties. You may reroll one die, once.</p>
          <div className="minigame-actions">
            <button type="button" className="btn" onClick={() => choose(0)}>
              Reroll the {now.you[0]}
            </button>
            <button type="button" className="btn" onClick={() => choose(1)}>
              Reroll the {now.you[1]}
            </button>
            <button type="button" className="btn primary" onClick={() => choose(DICE_KEEP)}>
              Keep {preview?.yours}
            </button>
          </div>
        </>
      )}
      {last && (
        <p className="dice-last">
          Round {done.length}: you {last.you.join(' + ')} = {last.yours}
          {last.rerolled !== null ? ' (rerolled)' : ''}, the keeper {last.theirs}.{' '}
          {last.won ? (
            <span className="dice-win">Yours, +{cfg.gold} gold.</span>
          ) : (
            <span className="loss">
              {last.yours === last.theirs ? 'A tie: the keeper takes it.' : "The keeper's."}
            </span>
          )}
        </p>
      )}
      <ol className="dice-tally" aria-label="Rounds">
        {setup.rounds.map((_, i) => {
          const r = done[i];
          return (
            <li key={i} className={r ? (r.won ? 'won' : 'lost') : ''}>
              {r ? (r.won ? '✓' : '✗') : i + 1}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Spec 0111: Knucklebones Duel. */
export const diceUi: GameUi = {
  title: 'Knucklebones Duel',
  rules:
    'You and the innkeeper each roll two dice a round; the higher total takes the round and the keeper wins ties. Once a round you may reroll one of your dice.',
  reward: (cfg) => `Pays ${cfg.dice.gold} gold a round won, over ${cfg.dice.rounds} rounds.`,
  verdict: (ph, cfg) => {
    const won =
      ph.setup.game === 'dice' ? diceRounds(ph.setup, ph.state.moves ?? []).filter((r) => r.won).length : 0;
    return `${won} of ${cfg.dice.rounds} rounds won.`;
  },
  Play: DicePlay,
};
