import type { KeyboardEvent } from 'react';
import { useRef } from 'react';
import type { MinigamePhase } from '../../core';
import { digGold, digSteps } from '../../core/minigames/dig';
import { Gold } from '../components/Icon';
import { useGame } from '../store';
import type { GameUi } from './registry';
import './dig.css';

/** A small iron bound chest for the chest's cell. */
function ChestGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path d="M3 10c0-3.3 2.7-5 9-5s9 1.7 9 5v9H3z" fill="#b98a4e" stroke="#16140f" strokeWidth="1.4" />
      <path d="M3 10.5h18M7 5.8V19M17 5.8V19" stroke="#16140f" strokeWidth="1.2" fill="none" />
      <rect x="10.2" y="9" width="3.6" height="4" rx="0.6" fill="#e2b13c" stroke="#16140f" strokeWidth="1" />
    </svg>
  );
}

/** "1 step", "3 steps". */
const stepsText = (n: number): string => `${n} step${n === 1 ? '' : 's'}`;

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
  const over = ph.state.stage === 'done';
  const left = cfg.digs - dug.length;
  const steps = (i: number): number => digSteps(size, i, setup.chest);
  const where = (i: number): string => `row ${Math.floor(i / size) + 1}, column ${(i % size) + 1}`;
  const what = (i: number): string => {
    const g = digGold(ctx, setup, i);
    const found = g > 0 ? `a coin, +${g} gold` : g < 0 ? `a trap, −${-g} gold` : 'nothing';
    return `${found}; ${stepsText(steps(i))} from the chest`;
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
  const lastGold = last === undefined ? 0 : digGold(ctx, setup, last);
  const hint =
    last === undefined ? (
      'Pick a patch to dig. Each hole shows its steps to the chest, along rows and columns.'
    ) : (
      <>
        {lastGold > 0 && <span className="dig-gain">A coin! +{lastGold} gold. </span>}
        {lastGold < 0 && <span className="loss">A trap! −{-lastGold} gold. </span>}
        {lastGold === 0 && 'Nothing here. '}
        The chest is <b>{stepsText(steps(last))}</b> away.
      </>
    );
  return (
    <div className="panel-play dig-play">
      <p className="panel-status dig-tally">
        <span>
          Spades left:{' '}
          <b key={left} className="dig-count">
            {left}
          </b>{' '}
          of {cfg.digs}
        </span>
        <span>
          Found:{' '}
          <span key={net} className={`dig-net ${net > 0 ? 'dig-gain' : net < 0 ? 'loss' : ''}`}>
            {net > 0 ? '+' : net < 0 ? '−' : ''}
            <Gold amount={Math.abs(net)} size={18} />
          </span>
        </span>
      </p>
      <div
        className="dig-field"
        role="group"
        aria-label="The field"
        style={{ gridTemplateColumns: `repeat(${size}, var(--dig-cell))` }}
      >
        {Array.from({ length: size * size }, (_, i) => {
          if (over && i === setup.chest)
            return (
              <span
                key={i}
                className={`dig-cell dig-chest ${dug.includes(i) ? 'found' : 'buried'}`}
                role="img"
                aria-label={`${where(i)}: the chest${dug.includes(i) ? `, +${cfg.chestGold} gold` : ', never dug'}`}
              >
                <ChestGlyph />
                {dug.includes(i) && <span className="dig-gain">+{cfg.chestGold}</span>}
              </span>
            );
          if (!dug.includes(i) && over)
            return <span key={i} className="dig-cell dig-turf is-over" aria-hidden="true" />;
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
              className={`dig-cell ${g > 0 ? 'coin' : g < 0 ? 'trap' : 'dug'}${i === last && !over ? ' fresh' : ''}`}
              role="img"
              aria-label={`${where(i)}: ${what(i)}`}
            >
              {g !== 0 && (
                <span className={`dig-badge ${g > 0 ? 'dig-gain' : 'loss'}`}>
                  {g > 0 ? `+${g}` : `−${-g}`}
                </span>
              )}
              <span className="dig-steps">{steps(i)}</span>
            </span>
          );
        })}
      </div>
      <p
        className={`panel-status dig-hint${over ? ` is-end ${ph.state.outcome === 'won' ? 'dig-gain' : ''}` : ''}`}
        aria-live="polite"
      >
        {over ? digUi.verdict(ph, ctx.config.places.minigame) : hint}
      </p>
    </div>
  );
}

/** Spec 0111: the Treasure Dig. */
export const digUi: GameUi = {
  title: 'The Treasure Dig',
  rules:
    'Find the buried chest before your spades run out. Each hole shows its steps to the chest, along rows and columns. Coins pay as you dig; traps cost gold.',
  reward: (cfg) =>
    `${cfg.dig.chestGold} gold for the chest (it ends the dig), ${cfg.dig.coinGold} for each coin.`,
  risk: (cfg) => `${cfg.dig.trapGold.join(' or ')} gold for each trap.`,
  verdict: (ph) =>
    ph.state.outcome === 'won'
      ? 'Your spade hits iron: the chest is yours!'
      : 'Out of spades. The chest stays buried.',
  endLabel: (ph) =>
    ph.state.outcome === 'won' ? 'Take the chest' : (ph.state.net ?? 0) > 0 ? 'Take your coins' : 'Leave',
  Play: DigPlay,
};
