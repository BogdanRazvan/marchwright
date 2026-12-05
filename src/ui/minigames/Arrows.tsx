import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useGame } from '../store';
import { type GameProps, motionScale, useKeys, useLater, useLoop } from './shared';

const W = 640;
const H = 340;
/** Seconds an arrow is in the air, at full motion. */
const FALL = 1.1;
/** Half the shield's width, and how fast the arrow keys move it (field widths a second). */
const SHIELD = 0.09;
const KEY_SPEED = 1.3;

interface Storm {
  readonly t: number;
  readonly shield: number;
  /** Arrows resolved so far, and how many of them got through. */
  readonly resolved: number;
  readonly through: number;
}

/**
 * Arrow storm (spec 0059 step 6): move a shield for 15 s against 20 arrows. Each arrow's landing time and
 * place come from the phase; the score is the arrows that got through.
 */
export function Arrows({
  arrows,
  finish,
}: GameProps & { readonly arrows: readonly { readonly t: number; readonly x: number }[] }) {
  const { ctx } = useGame();
  const later = useLater();
  const cfg = ctx.config.places.minigame.arrows;
  const [scale] = useState(motionScale);
  const fall = FALL / scale;
  const [running, setRunning] = useState(false);
  const [st, setSt] = useState<Storm>({ t: 0, shield: 0.5, resolved: 0, through: 0 });
  const held = useRef({ left: false, right: false });
  const aim = useRef<number | null>(null);
  const sent = useRef(false);

  useLoop(running, (dt) => {
    setSt((s) => {
      const t = s.t + dt;
      let shield = s.shield;
      const dir = (held.current.right ? 1 : 0) - (held.current.left ? 1 : 0);
      if (dir) {
        aim.current = null;
        shield += dir * KEY_SPEED * dt;
      } else if (aim.current !== null) {
        const d = aim.current - shield;
        shield += Math.sign(d) * Math.min(Math.abs(d), KEY_SPEED * 2 * dt);
      }
      shield = Math.max(SHIELD, Math.min(1 - SHIELD, shield));
      let { resolved, through } = s;
      while (resolved < arrows.length && (arrows[resolved]?.t ?? Infinity) <= t) {
        const a = arrows[resolved];
        if (a && Math.abs(a.x - shield) > SHIELD + 0.02) through++;
        resolved++;
      }
      return { t, shield, resolved, through };
    });
  });

  const ended = st.t >= cfg.seconds;
  useEffect(() => {
    if (!ended || sent.current) return;
    sent.current = true;
    setRunning(false);
    // Sent once; not cleared on a redraw, or the score would never reach the core.
    later(() => finish(st.through), 500);
  }, [ended, finish, st.through, later]);

  useKeys(
    (k) => {
      if (!running && !ended && (k === ' ' || k === 'Enter')) setRunning(true);
      if (k === 'ArrowLeft' || k === 'a') held.current.left = true;
      if (k === 'ArrowRight' || k === 'd') held.current.right = true;
    },
    (k) => {
      if (k === 'ArrowLeft' || k === 'a') held.current.left = false;
      if (k === 'ArrowRight' || k === 'd') held.current.right = false;
    },
  );
  const onMove = (e: PointerEvent<SVGSVGElement>): void => {
    const r = e.currentTarget.getBoundingClientRect();
    aim.current = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  };

  const fx = (x: number): number => 20 + x * (W - 40);
  const groundY = H - 50;
  const flying = arrows.filter((a) => a.t > st.t && a.t - fall <= st.t);
  return (
    <div className="panel-play">
      <svg
        className="panel-field"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="The arrow storm"
        onPointerMove={onMove}
        onPointerDown={onMove}
      >
        <rect className="field-ground" x="20" y="20" width={W - 40} height={H - 40} rx="6" />
        <line className="field-line faint" x1="20" y1={groundY + 14} x2={W - 20} y2={groundY + 14} />
        {flying.map((a, i) => {
          const u = 1 - (a.t - st.t) / fall;
          const y = 24 + u * (groundY - 24);
          return (
            <g key={i} transform={`translate(${fx(a.x)} ${y})`}>
              <line className="arrow-shaft" x1="0" y1="-26" x2="0" y2="0" />
              <path className="arrow-head" d="M-5 -6 L0 4 L5 -6 Z" />
            </g>
          );
        })}
        <g transform={`translate(${fx(st.shield)} ${groundY})`}>
          <path
            className="shield-body"
            d={`M${-SHIELD * (W - 40)} -8 Q0 -22 ${SHIELD * (W - 40)} -8 L${SHIELD * (W - 40)} 4 L${-SHIELD * (W - 40)} 4 Z`}
          />
        </g>
      </svg>
      <p className="panel-status" aria-live="polite">
        {running
          ? `${Math.max(0, Math.ceil(cfg.seconds - st.t))} s left · ${st.through} through`
          : ended
            ? `${st.through} of ${arrows.length} got through.`
            : 'Move the shield with the mouse or the arrow keys.'}
      </p>
      {!running && !ended && (
        <button className="btn primary" onClick={() => setRunning(true)} autoFocus>
          Raise the shield (Space)
        </button>
      )}
    </div>
  );
}
