import { useEffect, useRef, useState } from 'react';
import { useGame } from '../store';
import { type GameProps, motionScale, useKeys, useLater, useLoop } from './shared';

const W = 640;
const H = 220;
/** The centre band (sway either way), the push of holding or letting go, how a lean grows, the drag. */
const BAND = 0.55;
const PUSH = 0.6;
const LEAN = 0.6;
const DRAG = 0.9;
/** How hard a gust shoves, per point of its push. */
const GUST = 0.35;

interface Sway {
  readonly t: number;
  readonly x: number;
  readonly v: number;
  readonly gust: number;
  readonly fell: boolean;
}

/**
 * Rope bridge (spec 0059 step 6): hold to lean right, let go to lean left, and keep the sway marker in
 * the centre band for 12 s. The gusts come from the phase. The score is 1 for crossing, 0 for a fall.
 */
export function Bridge({
  gusts,
  finish,
}: GameProps & { readonly gusts: readonly { readonly t: number; readonly push: number }[] }) {
  const { ctx } = useGame();
  const later = useLater();
  const seconds = ctx.config.places.minigame.bridge.seconds;
  const [scale] = useState(motionScale);
  const [running, setRunning] = useState(false);
  const [st, setSt] = useState<Sway>({ t: 0, x: 0, v: 0, gust: 0, fell: false });
  const hold = useRef(false);
  const sent = useRef(false);

  useLoop(running, (dt) =>
    setSt((s) => {
      if (s.fell || s.t >= seconds) return s;
      const t = s.t + dt;
      // Motion runs at `scale` speed; the crossing keeps its length.
      const m = dt * scale;
      let v = s.v + ((hold.current ? PUSH : -PUSH) + LEAN * s.x) * m;
      v *= 1 - DRAG * m;
      let gust = s.gust;
      while (gust < gusts.length && (gusts[gust]?.t ?? Infinity) <= t) {
        v += (gusts[gust]?.push ?? 0) * GUST;
        gust++;
      }
      const x = s.x + v * m;
      return { t, x, v, gust, fell: Math.abs(x) > BAND };
    }),
  );

  const over = st.fell || st.t >= seconds;
  useEffect(() => {
    if (!over || sent.current) return;
    sent.current = true;
    setRunning(false);
    later(() => finish(st.fell ? 0 : 1), 700);
  }, [over, st.fell, finish, later]);

  useKeys(
    (k) => {
      if (k !== ' ') return;
      if (!running && !over) setRunning(true);
      hold.current = true;
    },
    (k) => {
      if (k === ' ') hold.current = false;
    },
  );
  const press = (): void => {
    if (!running && !over) setRunning(true);
    hold.current = true;
  };
  const letGo = (): void => {
    hold.current = false;
  };

  const mid = W / 2;
  const half = (W - 120) / 2;
  const across = Math.min(1, st.t / seconds);
  return (
    <div className="panel-play">
      <svg
        className="panel-field bridge-field"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="The rope bridge"
        onPointerDown={press}
        onPointerUp={letGo}
        onPointerLeave={letGo}
      >
        <rect className="field-ground" x="20" y="20" width={W - 40} height={H - 40} rx="6" />
        <path className="bridge-rope" d={`M40 70 Q${mid} ${110 + st.x * 30} ${W - 40} 70`} />
        <circle
          className="bridge-walker"
          cx={40 + across * (W - 80)}
          cy={70 + Math.sin(across * Math.PI) * 38}
          r="7"
        />
        <rect className="field-band" x={mid - BAND * half} y="140" width={BAND * half * 2} height="40" />
        <line className="field-line" x1={mid} y1="136" x2={mid} y2="184" />
        <path
          className="sway-marker"
          transform={`translate(${mid + Math.max(-1, Math.min(1, st.x)) * half} 160)`}
          d="M0 -18 L10 0 L0 18 L-10 0 Z"
        />
      </svg>
      <p className="panel-status" aria-live="polite">
        {st.fell
          ? 'The bridge throws you. You fall short.'
          : st.t >= seconds
            ? 'Across!'
            : running
              ? `${Math.max(0, Math.ceil(seconds - st.t))} s to the far side`
              : 'Hold Space (or press the field) to lean right, let go to lean left.'}
      </p>
      {!running && !over && (
        <button className="btn primary" onClick={() => setRunning(true)} autoFocus>
          Step onto the bridge
        </button>
      )}
    </div>
  );
}
