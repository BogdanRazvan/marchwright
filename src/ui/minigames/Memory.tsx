import { useRef, useState, type KeyboardEvent } from 'react';
import type { UnitId } from '../../core';
import { UnitPortrait } from '../components/info';
import { useGame } from '../store';
import { type GameProps, useLater } from './shared';
import './memory.css';

/** Columns of the card grid, and how long a wrong pair stays face up (ms). */
const COLS = 4;
const SHOW_MS = 900;

/** What the last try turned up: a pair, a miss, or nothing yet. */
type Last = { readonly kind: 'pair' | 'miss'; readonly cards: readonly [number, number] } | null;

/**
 * Memory of the fallen (spec 0059 step 6): 12 cards, 6 unit pairs (laid out in the phase); 10 tries of 2
 * flips. The score is the pairs found. Arrow keys move between cards, Space or Enter flips one. Cards turn
 * over in 3D; a pair pops green, a miss shakes red; when the game ends the pairs not found turn up, faded.
 */
export function Memory({ cards, finish }: GameProps & { readonly cards: readonly UnitId[] }) {
  const { ctx } = useGame();
  const later = useLater();
  const cfg = ctx.config.places.minigame.memory;
  const db = ctx.content.db;
  const [found, setFound] = useState<number[]>([]);
  const [up, setUp] = useState<number[]>([]);
  // Cards turned at least once keep their face drawn, so a card turning back shows its face to the end.
  const [seen, setSeen] = useState<ReadonlySet<number>>(new Set());
  const [tries, setTries] = useState(0);
  const [last, setLast] = useState<Last>(null);
  const [over, setOver] = useState(false);
  const grid = useRef<(HTMLButtonElement | null)[]>([]);
  // The pairs actually laid out: a small pool may hold fewer than the configured count.
  const pairs = cards.length / 2;

  const flip = (i: number): void => {
    if (over || up.length >= 2 || up.includes(i) || found.includes(i)) return;
    const next = [...up, i];
    setUp(next);
    setSeen((s) => new Set(s).add(i));
    if (next.length < 2) return;
    const [a = 0, b = 0] = next;
    const used = tries + 1;
    setTries(used);
    const match = cards[a] === cards[b];
    const nowFound = match ? [...found, a, b] : found;
    setLast({ kind: match ? 'pair' : 'miss', cards: [a, b] });
    if (match) setFound(nowFound);
    later(
      () => {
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

  const got = found.length / 2;
  const left = cfg.tries - tries;
  const name = (i: number): string => db.units[cards[i] ?? '']?.name ?? '';
  const status = over
    ? got >= pairs
      ? ''
      : 'Out of tries.'
    : last === null
      ? 'Flip two cards to find a pair.'
      : last.kind === 'pair'
        ? `A pair: ${name(last.cards[0])}. +${cfg.goldPerPair} gold`
        : 'No match.';
  return (
    <div className={`panel-play memory-play ${over ? 'is-over' : ''}`}>
      <div className="memory-grid" role="group" aria-label="Face down cards">
        {cards.map((def, i) => {
          const isFound = found.includes(i);
          const open = up.includes(i) || isFound || over;
          const missed = over && !isFound;
          const fresh = last?.cards.includes(i) ?? false;
          const cls = [
            'memory-card',
            open ? 'open' : '',
            isFound ? 'found' : '',
            missed ? 'missed' : '',
            fresh && last?.kind === 'pair' && isFound ? 'pair' : '',
            fresh && last?.kind === 'miss' && up.includes(i) ? 'miss' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={i}
              ref={(el) => {
                grid.current[i] = el;
              }}
              type="button"
              className={cls}
              aria-label={open ? (db.units[def]?.name ?? def) : `Card ${i + 1}, face down`}
              onClick={() => flip(i)}
              onKeyDown={(e) => move(i, e)}
              autoFocus={i === 0}
            >
              <span className="memory-inner" aria-hidden="true">
                <span className="memory-side memory-back-side">
                  <span className="memory-back" />
                </span>
                <span className="memory-side memory-front">
                  {(seen.has(i) || open) && <UnitPortrait def={def} size={64} animate={false} />}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {status && (
        <p className="panel-status memory-status" aria-live="polite">
          <span
            className={last?.kind === 'pair' && !over ? 'gain' : last?.kind === 'miss' && !over ? 'loss' : ''}
          >
            {status}
          </span>
        </p>
      )}
      <div className="memory-counts">
        <span>
          Pairs <b className={got > 0 ? 'gain' : ''}>{got}</b> of {pairs}
        </span>
        <span className="memory-tries" aria-label={`${left} of ${cfg.tries} tries left`}>
          Tries
          <span className="memory-pips" aria-hidden="true">
            {Array.from({ length: cfg.tries }, (_, k) => (
              <span key={k} className={`memory-pip ${k < tries ? 'used' : ''}`} />
            ))}
          </span>
          <b className={left <= 2 ? 'loss' : ''}>{left}</b> left
        </span>
      </div>
    </div>
  );
}
