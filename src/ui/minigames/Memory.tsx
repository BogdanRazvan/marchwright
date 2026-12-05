import { useRef, useState, type KeyboardEvent } from 'react';
import type { UnitId } from '../../core';
import { UnitPortrait } from '../components/info';
import { useGame } from '../store';
import { type GameProps, useLater } from './shared';

/** Columns of the card grid, and how long a wrong pair stays face up (ms). */
const COLS = 4;
const SHOW_MS = 900;

/**
 * Memory of the fallen (spec 0059 step 6): 12 cards, 6 unit pairs (laid out in the phase); 10 tries of 2
 * flips. The score is the pairs found. Arrow keys move between cards, Space or Enter flips one.
 */
export function Memory({ cards, finish }: GameProps & { readonly cards: readonly UnitId[] }) {
  const { ctx } = useGame();
  const later = useLater();
  const cfg = ctx.config.places.minigame.memory;
  const db = ctx.content.db;
  const [found, setFound] = useState<number[]>([]);
  const [up, setUp] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const [over, setOver] = useState(false);
  const grid = useRef<(HTMLButtonElement | null)[]>([]);
  // The pairs actually laid out: a small pool may hold fewer than the configured count.
  const pairs = cards.length / 2;

  const flip = (i: number): void => {
    if (over || up.length >= 2 || up.includes(i) || found.includes(i)) return;
    const next = [...up, i];
    setUp(next);
    if (next.length < 2) return;
    const [a = 0, b = 0] = next;
    const used = tries + 1;
    setTries(used);
    const match = cards[a] === cards[b];
    const nowFound = match ? [...found, a, b] : found;
    later(
      () => {
        setFound(nowFound);
        setUp([]);
        const got = nowFound.length / 2;
        if (got >= pairs || used >= cfg.tries) {
          setOver(true);
          later(() => finish(got), 500);
        }
      },
      match ? 300 : SHOW_MS,
    );
  };
  const move = (i: number, e: KeyboardEvent<HTMLButtonElement>): void => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS };
    const d = step[e.key];
    if (d === undefined) return;
    e.preventDefault();
    const j = (i + d + cards.length) % cards.length;
    grid.current[j]?.focus();
  };

  return (
    <div className="panel-play">
      <div className="memory-grid" role="group" aria-label="Face down cards">
        {cards.map((def, i) => {
          const open = up.includes(i) || found.includes(i);
          return (
            <button
              key={i}
              ref={(el) => {
                grid.current[i] = el;
              }}
              type="button"
              className={`memory-card ${open ? 'open' : ''} ${found.includes(i) ? 'found' : ''}`}
              aria-label={open ? (db.units[def]?.name ?? def) : `Card ${i + 1}, face down`}
              onClick={() => flip(i)}
              onKeyDown={(e) => move(i, e)}
              autoFocus={i === 0}
            >
              {open ? (
                <UnitPortrait def={def} size={64} animate={false} />
              ) : (
                <span className="memory-back" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
      <p className="panel-status" aria-live="polite">
        Pairs {found.length / 2} of {pairs} · tries left {cfg.tries - tries}
      </p>
    </div>
  );
}
