import { useState, type CSSProperties } from 'react';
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

/** What of a stone at `x` (width `w`) hangs past `seg` and is cut away: the bits on its left and right. */
function trimmed(x: number, w: number, seg: Seg): Seg[] {
  const out: Seg[] = [];
  if (seg[0] - x > 1e-6) out.push([x, seg[0]]);
  if (x + w - seg[1] > 1e-6) out.push([seg[1], x + w]);
  return out;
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
  // The bits cut off the last stone set, falling away.
  const [cut, setCut] = useState<Seg[]>([]);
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
      setCut([]);
      later(() => finish(set), 1100);
      return;
    }
    const next = [...stack, seg];
    setStack(next);
    setCut(trimmed(x, w, seg));
    setU(0);
    if (next.length - 1 >= cfg.stones) later(() => finish(next.length - 1), 1100);
  };
  useKeys((k) => {
    if (k === ' ' || k === 'Enter') drop();
  });

  // The view follows the top: the tower slides down a row at a time, the lower rows out of sight.
  const first = Math.max(0, stack.length + 1 - ROWS);
  const y = (row: number): number => H - 10 - (row + 1) * ROW;
  const px = (v: number): number => LEFT + v * SPAN;
  const done = set >= cfg.stones;
  const gold = set * cfg.gold;
  return (
    <div className="panel-play tower-play">
      <p className="panel-status tower-status" aria-live="polite">
        {fell ? (
          <>
            The stone missed. <b>{set}</b> set.
          </>
        ) : done ? (
          <span className="tower-gain">All {cfg.stones} stones set!</span>
        ) : (
          <>
            Stone <b>{set + 1}</b> of {cfg.stones}
            {set > 0 && (
              <>
                {' · '}
                <span key={set} className="tower-gain tower-tick">
                  +{gold} gold
                </span>
              </>
            )}
          </>
        )}
      </p>
      <svg
        className="panel-field tower-field"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`A tower of ${set} stones`}
        onPointerDown={drop}
      >
        <defs>
          <clipPath id="tower-clip">
            <rect x="3" y="3" width={W - 6} height={H - 6} rx="5" />
          </clipPath>
        </defs>
        <rect className="field-ground" x="2" y="2" width={W - 4} height={H - 4} rx="6" />
        <g clipPath="url(#tower-clip)">
          <g className="tower-scroll" style={{ transform: `translateY(${first * ROW}px)` }}>
            <line className="field-line faint" x1="10" y1={H - 10} x2={W - 10} y2={H - 10} />
            {stack.map((s, i) => (
              <rect
                key={i}
                className={i === 0 ? 'tower-base' : `tower-stone${i === set ? ' landed' : ''}`}
                x={px(s[0])}
                y={y(i)}
                width={(s[1] - s[0]) * SPAN}
                height={ROW - 2}
              />
            ))}
            {cut.map((c, n) => (
              <rect
                key={`${set}-${n}`}
                className={`tower-cut ${c[0] < top[0] ? 'left' : 'right'}`}
                x={px(c[0])}
                y={y(set)}
                width={(c[1] - c[0]) * SPAN}
                height={ROW - 2}
              />
            ))}
            {fell ? (
              <rect
                className={`tower-fell ${fell[0] + (fell[1] - fell[0]) / 2 < (top[0] + top[1]) / 2 ? 'left' : 'right'}`}
                x={px(fell[0])}
                y={y(stack.length)}
                width={(fell[1] - fell[0]) * SPAN}
                height={ROW - 2}
                // It drops to the floor of the view, beside the tower.
                style={
                  { '--fall': `${H - 12 - first * ROW - (y(stack.length) + ROW - 2)}px` } as CSSProperties
                }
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
          </g>
        </g>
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
    'Drop each sliding stone onto the tower. Whatever hangs over is cut off, so the next stone is narrower. A miss ends the stack, and each stone slides faster.',
  reward: (cfg) => `${cfg.tower.gold} gold for each stone set, up to ${cfg.tower.stones} stones.`,
  verdict: (ph, cfg) => {
    const score = ph.state.score ?? 0;
    const gold = ph.state.net ?? 0;
    if (score >= cfg.tower.stones) return `All ${score} stones set: +${gold} gold.`;
    if (score === 0) return 'The first stone missed. No gold.';
    return `${score} stone${score === 1 ? '' : 's'} set, then one missed: +${gold} gold.`;
  },
  forfeit: 0,
  Play: ({ ph, finish }) =>
    ph.setup.game === 'tower' ? <Tower periods={ph.setup.periods} finish={finish} /> : null,
};
