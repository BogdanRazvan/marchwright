import { useState } from 'react';
import { useGame } from '../store';
import type { GameUi } from './registry';
import { type GameProps, motionScale, sweep, useKeys, useLater, useLoop } from './shared';
import './tower.css';

const W = 300;
const H = 260;
/** The tower's width on the svg, its left edge, a stone's height and the rows kept in view. */
const SPAN = 240;
const LEFT = 30;
const ROW = 20;
const ROWS = 10;
type Seg = readonly [number, number];

/** The part of a stone dropped at `x` (width `w`) that rests on `top`; null when it misses or is too thin. */
export function settle(x: number, w: number, top: Seg, min: number): Seg | null {
  const a = Math.max(x, top[0]);
  const b = Math.min(x + w, top[1]);
  return b - a < min ? null : [a, b];
}

/**
 * The Tower Stack (spec 0111): a stone slides across above the tower; drop it and what hangs over is cut
 * away. The view keeps a fixed height and scrolls the tower down as it grows, so the Drop button never
 * moves. Each stone slides faster (the periods come from the phase).
 */
function Tower({ periods, finish }: GameProps & { readonly periods: readonly number[] }) {
  const { ctx } = useGame();
  const cfg = ctx.config.places.minigame.tower;
  const later = useLater();
  const [scale] = useState(motionScale);
  // The foundation every stack starts on, centred, as a share of the span.
  const BASE: Seg = [(1 - cfg.baseWidth) / 2, (1 + cfg.baseWidth) / 2];
  const [stack, setStack] = useState<Seg[]>([BASE]);
  const [u, setU] = useState(0);
  const [fell, setFell] = useState<Seg | null>(null);
  const set = stack.length - 1;
  const over = fell !== null || set >= cfg.stones;
  const top = stack[stack.length - 1] ?? BASE;
  const w = top[1] - top[0];
  const x = sweep(u) * (1 - w);
  const period = periods[Math.min(set, periods.length - 1)] ?? cfg.periodMs;

  useLoop(!over, (dt) => setU((v) => v + (dt * 1000 * scale) / period));

  const drop = (): void => {
    if (over) return;
    const seg = settle(x, w, top, cfg.minWidth);
    if (!seg) {
      setFell([x, x + w]);
      later(() => finish(set), 1100);
      return;
    }
    const next = [...stack, seg];
    setStack(next);
    setU(0);
    if (next.length - 1 >= cfg.stones) later(() => finish(next.length - 1), 1100);
  };
  useKeys((k) => {
    if (k === ' ' || k === 'Enter') drop();
  });

  // The view follows the top: rows below `first` scroll out of sight.
  const first = Math.max(0, stack.length + 1 - ROWS);
  const y = (row: number): number => H - 10 - (row - first + 1) * ROW;
  const px = (v: number): number => LEFT + v * SPAN;
  const done = set >= cfg.stones;
  return (
    <div className="panel-play tower-play">
      <p className="panel-status tower-status" aria-live="polite">
        {fell
          ? `The stone fell. ${set} set.`
          : done
            ? `All ${cfg.stones} stones set!`
            : `Stone ${set + 1} of ${cfg.stones}: ${set} set.`}
      </p>
      <svg
        className="panel-field tower-field"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`A tower of ${set} stones`}
        onPointerDown={drop}
      >
        <rect className="field-ground" x="2" y="2" width={W - 4} height={H - 4} rx="6" />
        {first === 0 && <line className="field-line faint" x1="10" y1={H - 10} x2={W - 10} y2={H - 10} />}
        {stack.map((s, i) =>
          i < first ? null : (
            <rect
              key={i}
              className={i === 0 ? 'tower-base' : 'tower-stone'}
              x={px(s[0])}
              y={y(i)}
              width={(s[1] - s[0]) * SPAN}
              height={ROW - 2}
            />
          ),
        )}
        {fell ? (
          <rect
            className="tower-fell"
            x={px(fell[0])}
            y={y(stack.length) + ROW}
            width={(fell[1] - fell[0]) * SPAN}
            height={ROW - 2}
            transform={`rotate(14 ${px(fell[0] + (fell[1] - fell[0]) / 2)} ${y(stack.length)})`}
          />
        ) : (
          !done && (
            <rect
              className="tower-stone moving"
              x={px(x)}
              y={y(stack.length)}
              width={w * SPAN}
              height={ROW - 2}
            />
          )
        )}
        {first > 0 && (
          <text className="field-text tower-depth" x="14" y={H - 16}>
            ↓ {first} more
          </text>
        )}
      </svg>
      <button className="btn primary tower-drop" onClick={drop} disabled={over}>
        Drop (Space)
      </button>
    </div>
  );
}

export const towerUi: GameUi = {
  title: 'The Tower Stack',
  rules:
    'A stone slides back and forth over the tower. Drop it: whatever hangs over the stone below is cut away, so the next stone is narrower. Miss and the stack ends. Each stone slides faster.',
  reward: (cfg) => `${cfg.tower.gold} gold for each stone set, up to ${cfg.tower.stones}`,
  verdict: (ph, cfg) => {
    const score = ph.state.score ?? 0;
    const gold = ph.state.net ?? 0;
    if (score >= cfg.tower.stones) return `All ${score} stones set: +${gold} gold.`;
    if (score === 0) return 'The first stone fell. No gold.';
    return `${score} stone${score === 1 ? '' : 's'} set before one fell: +${gold} gold.`;
  },
  forfeit: 0,
  Play: ({ ph, finish }) =>
    ph.setup.game === 'tower' ? <Tower periods={ph.setup.periods} finish={finish} /> : null,
};
