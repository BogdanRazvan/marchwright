import type { MinigamePhase } from '../../core';
import { useState } from 'react';
import { DICE_KEEP, type DiceRound, diceRound, diceRounds } from '../../core/minigames/dice';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { motionScale, useKeys, useLater } from './shared';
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

/** How long a played round stays on the board before the next one is dealt, in ms (any key or click skips it). */
const SETTLE_MS = 900;

function DicePlay({ ph }: { ph: MinigamePhase }) {
  const { ctx, dispatch } = useGame();
  const cfg = ctx.config.places.minigame.dice;
  const later = useLater();
  const setup = ph.setup.game === 'dice' ? ph.setup : null;
  const moves = ph.state.moves ?? [];
  const done = setup ? diceRounds(setup, moves) : [];
  const now = setup?.rounds[moves.length];
  const last = done[done.length - 1];
  const wins = done.filter((r) => r.won).length;
  // The rounds the board has caught up with: a round just played stays up a beat to show how it went.
  const [seen, setSeen] = useState(moves.length);
  const settling = now !== undefined && seen < moves.length;
  const skip = (): void => {
    if (settling) setSeen(moves.length);
  };
  const choose = (move: number): void => {
    if (!now || settling) return;
    const n = moves.length + 1;
    dispatch({ type: 'minigameMove', move });
    later(() => setSeen((s) => Math.max(s, n)), SETTLE_MS / motionScale());
  };
  useKeys((k) => {
    if (settling) return skip();
    if (!now) return;
    if (k === '1') choose(0);
    else if (k === '2') choose(1);
    else if (k === 'k' || k === 'K') choose(DICE_KEEP);
  });
  if (!setup) return null;
  // A round just played (or the last one, once the game is over) shows settled; otherwise the round to play.
  const shown: DiceRound | null =
    settling || !now ? (last ?? null) : diceRound(setup, moves.length, DICE_KEEP);
  if (!shown) return null;
  const index = settling || !now ? done.length - 1 : moves.length;
  const resolved = settling || !now;
  const tie = shown.yours === shown.theirs;
  const outcome = !resolved ? '' : shown.won ? 'win' : 'loss';
  return (
    <div className="panel-play dice-play" onPointerDown={skip}>
      <p className="panel-status" aria-live="polite">
        Round {index + 1} of {setup.rounds.length}
        {resolved && (
          <>
            {': '}
            <span className={shown.won ? 'dice-gain' : 'dice-lost'}>
              {shown.won ? `yours, +${cfg.gold} gold` : tie ? 'a tie goes to the keeper' : "the keeper's"}
            </span>
          </>
        )}
      </p>
      <div className={`dice-sides ${outcome}`}>
        <div className={`dice-side you ${outcome}`}>
          <span className="dice-who">You</span>
          <span className="dice-pair">
            {shown.you.map((d, i) => (
              <span
                key={`${index}-${i}-${shown.rerolled === i ? 'r' : ''}`}
                className={`dice-die ${shown.rerolled === i ? 'rerolled' : ''}`}
                style={{ animationDelay: shown.rerolled === i ? '0ms' : `${i * 60}ms` }}
              >
                <Die value={d} />
              </span>
            ))}
          </span>
          <span className="dice-total" key={`${index}-${shown.yours}`}>
            {shown.yours}
          </span>
        </div>
        <span className="dice-vs" aria-hidden="true">
          {resolved ? (shown.won ? '>' : tie ? '=' : '<') : 'vs'}
        </span>
        <div className={`dice-side keeper ${outcome}`}>
          <span className="dice-who">The keeper</span>
          <span className="dice-pair">
            {shown.keeper.map((d, i) => (
              <span
                key={`${index}-${i}`}
                className="dice-die"
                style={{ animationDelay: `${120 + i * 60}ms` }}
              >
                <Die value={d} />
              </span>
            ))}
          </span>
          <span className="dice-total" key={`k${index}`}>
            {shown.theirs}
          </span>
        </div>
      </div>
      {now && (
        <div className={`dice-choice ${settling ? 'waiting' : ''}`}>
          <p className="place-note">
            Beat the keeper&apos;s total; a tie is the keeper&apos;s. Reroll one die, or keep.
          </p>
          <div className="minigame-actions">
            {shown.you.map((d, i) => (
              <button
                key={i}
                type="button"
                className="btn"
                onClick={() => choose(i)}
                disabled={settling}
                title={`Key ${i + 1}`}
              >
                Reroll the {d}
              </button>
            ))}
            <button
              type="button"
              className="btn primary"
              onClick={() => choose(DICE_KEEP)}
              disabled={settling}
              title="Key K"
            >
              Keep {shown.yours}
            </button>
          </div>
        </div>
      )}
      <ol className="dice-tally" aria-label={`${wins} of ${setup.rounds.length} rounds won`}>
        {setup.rounds.map((_, i) => {
          const r = done[i];
          return (
            <li
              key={`${i}-${r ? 'p' : ''}`}
              className={`${r ? (r.won ? 'won' : 'lost') : ''} ${i === index ? 'current' : ''}`}
              title={r ? `Round ${i + 1}: ${r.yours} to ${r.theirs}, ${r.won ? 'won' : 'lost'}` : undefined}
            >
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
    'You and the innkeeper each roll two dice a round. The higher total wins; the keeper wins ties. Each round you may reroll one of your dice.',
  reward: (cfg) => `${cfg.dice.gold} gold a round won, ${cfg.dice.rounds} rounds.`,
  verdict: (ph, cfg) => {
    const won =
      ph.setup.game === 'dice' ? diceRounds(ph.setup, ph.state.moves ?? []).filter((r) => r.won).length : 0;
    return won === 0
      ? `No round won of ${cfg.dice.rounds}. No gold.`
      : `${won} of ${cfg.dice.rounds} rounds won.`;
  },
  Play: DicePlay,
};
