import type { KeyboardEvent } from 'react';
import { useRef } from 'react';
import type { MinigamePhase } from '../../core';
import { digGold, digSteps } from '../../core/minigames/dig';
import { Gold } from '../components/Icon';
import { useGame } from '../store';
import type { GameUi } from './registry';
import './dig.css';

function DigPlay({ ph }: { ph: MinigamePhase }) {
  const { ctx, dispatch } = useGame();
  const cfg = ctx.config.places.minigame.dig;
  const setup = ph.setup.game === 'dig' ? ph.setup : null;
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  if (!setup) return null;
  const size = cfg.size;
  const dug = ph.state.moves ?? [];
  const net = ph.state.net ?? 0;
  const last = dug[dug.length - 1];
  const steps = (i: number): number => digSteps(size, i, setup.chest);
  const where = (i: number): string => `row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}`;
  const what = (i: number): string => {
    const g = digGold(ctx, setup, i);
    const found = g > 0 ? `a coin, +${g} gold` : g < 0 ? `a trap, −${-g} gold` : 'nothing';
    return `${found}; ${steps(i)} steps from the chest`;
  };
  // Arrow keys walk the field.
  const walk = (i: number, e: KeyboardEvent): void => {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size, ArrowDown: size }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    const n = i + d;
    if (n < 0 || n >= size * size || (Math.abs(d) === 1 && Math.floor(n / size) !== Math.floor(i / size)))
      return;
    cells.current[n]?.focus();
  };
  return (
    <div className="panel-play dig-play">
      <p className="panel-status">
        Spades left: <b>{cfg.digs - dug.length}</b> of {cfg.digs} · gold so far:{' '}
        <span className={net > 0 ? 'dig-gain' : net < 0 ? 'loss' : ''}>
          {net > 0 ? '+' : net < 0 ? '−' : ''}
          <Gold amount={Math.abs(net)} size={18} />
        </span>
      </p>
      <div
        className="dig-field"
        role="group"
        aria-label="The field"
        style={{ gridTemplateColumns: `repeat(${size}, var(--dig-cell))` }}
      >
        {Array.from({ length: size * size }, (_, i) => {
          if (!dug.includes(i))
            return (
              <button
                key={i}
                ref={(el) => {
                  cells.current[i] = el;
                }}
                type="button"
                className="dig-cell dig-turf"
                aria-label={`Dig ${where(i)}`}
                onClick={() => dispatch({ type: 'minigameMove', move: i })}
                onKeyDown={(e) => walk(i, e)}
              />
            );
          const g = digGold(ctx, setup, i);
          return (
            <span
              key={i}
              ref={() => {
                cells.current[i] = null;
              }}
              className={`dig-cell ${g > 0 ? 'coin' : g < 0 ? 'trap' : 'dug'}`}
              role="img"
              aria-label={`${where(i)}: ${what(i)}`}
            >
              {g > 0 && <span className="dig-gain">+{g}</span>}
              {g < 0 && <span className="loss">−{-g}</span>}
              <span className="dig-steps">{steps(i)}</span>
            </span>
          );
        })}
      </div>
      <p className="panel-status" aria-live="polite">
        {last === undefined
          ? 'Pick a patch of turf to dig. Numbers count the steps to the chest along rows and columns.'
          : `${digGold(ctx, setup, last) > 0 ? 'A coin! ' : digGold(ctx, setup, last) < 0 ? 'A trap! ' : ''}${steps(last)} steps from the chest.`}
      </p>
    </div>
  );
}

/** Spec 0111: the Treasure Dig. */
export const digUi: GameUi = {
  title: 'The Treasure Dig',
  rules:
    'Dig six holes in the field. Each miss shows its steps to the chest, along rows and columns. Coins pay as you dig; traps bite.',
  reward: (cfg) =>
    `${cfg.dig.chestGold} gold for the chest (it ends the dig), ${cfg.dig.coinGold} for each coin you turn up.`,
  risk: (cfg) => `Traps cost ${cfg.dig.trapGold.join(' or ')} gold each.`,
  verdict: (ph) =>
    ph.state.outcome === 'won'
      ? 'The spade rings on iron. The chest is yours.'
      : 'Out of spades. The chest stays buried.',
  Play: DigPlay,
};
