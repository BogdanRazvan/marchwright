import { useEffect, useId, useRef } from 'react';
import { calmMotion } from '../../render3d/graphics';
import { fightWithClash } from '../fightHandoff';
import { BREEZE, FLAG, GUST, clothPath, linePath, mixWind, slope, type Wind } from '../flagWave';

/** Fold shading: stops along the cloth, lit where a fold rises and shaded where it falls. */
const FOLD_STOPS = 14;
const LIT = [192, 83, 58];
const BASE = [142, 46, 28];
const DARK = [92, 26, 14];
const fold = (s: number): string => {
  const to = s > 0 ? LIT : DARK;
  const k = Math.min(1, Math.abs(s)) * 0.85;
  const c = BASE.map((v, i) => Math.round(v + ((to[i] ?? v) - v) * k));
  return `rgb(${c.join(',')})`;
};
/** The wind while hovered: a little livelier than the breeze. */
const STIR: Wind = { amp: 4.6, speed: 3.6 };

/**
 * Fight (spec 0074, option P of the second design round): a red cloth flag on a wooden pole with "Fight"
 * sewn on, always waving in a breeze. Hovered it stirs; a click, or Enter, sends a gust through it
 * (`html.clashing`), then the fight starts. With reduced motion it hangs still in one fold.
 */
export function FightFlag() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const cloth = useRef<SVGPathElement>(null);
  const shadow = useRef<SVGPathElement>(null);
  const sheen = useRef<SVGPathElement>(null);
  const hemTop = useRef<SVGPathElement>(null);
  const hemBottom = useRef<SVGPathElement>(null);
  const mid = useRef<SVGPathElement>(null);
  const stops = useRef<(SVGStopElement | null)[]>([]);
  const hover = useRef(false);

  useEffect(() => {
    let phase = 1.2;
    let wind: Wind = BREEZE;
    let last = 0;
    let raf = 0;
    const draw = (): void => {
      const d = clothPath(phase, wind.amp);
      cloth.current?.setAttribute('d', d);
      shadow.current?.setAttribute('d', d);
      sheen.current?.setAttribute('d', d);
      hemTop.current?.setAttribute('d', linePath(phase, wind.amp, 4, 6));
      hemBottom.current?.setAttribute('d', linePath(phase, wind.amp, FLAG.height - 4, 6));
      mid.current?.setAttribute('d', linePath(phase, wind.amp, FLAG.height / 2 + 9, 4));
      stops.current.forEach((s, i) =>
        s?.setAttribute('stop-color', fold(slope(i / (FOLD_STOPS - 1), phase))),
      );
    };
    if (calmMotion()) {
      draw();
      return;
    }
    const frame = (now: number): void => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const gust = document.documentElement.classList.contains('clashing');
      const goal = gust ? GUST : hover.current ? STIR : BREEZE;
      // A gust comes in fast and dies down slowly; the hover's stir eases both ways.
      wind = mixWind(wind, goal, 1 - Math.exp(-dt * (gust ? 14 : 3)));
      phase += wind.speed * dt;
      draw();
      raf = requestAnimationFrame(frame);
    };
    draw();
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const right = FLAG.x0 + FLAG.length;
  return (
    <button
      type="button"
      className="fight-flag cloth-flag"
      onClick={fightWithClash}
      onPointerEnter={() => (hover.current = true)}
      onPointerLeave={() => (hover.current = false)}
      aria-keyshortcuts="Enter"
      aria-label="Fight"
    >
      <svg className="cf-art" viewBox="0 0 184 92" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}w`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#6e431f" />
            <stop offset="0.35" stopColor="#b9834c" />
            <stop offset="0.7" stopColor="#9c6634" />
            <stop offset="1" stopColor="#5e3a1a" />
          </linearGradient>
          <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1={FLAG.x0} y1="0" x2={right} y2="0">
            {Array.from({ length: FOLD_STOPS }, (_, i) => (
              <stop
                key={i}
                ref={(el) => {
                  stops.current[i] = el;
                }}
                offset={i / (FOLD_STOPS - 1)}
                stopColor="#8e2e1c"
              />
            ))}
          </linearGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.75" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        <path ref={shadow} className="cf-shadow" transform="translate(2.5 3.5)" />
        <rect className="cf-pole" x="10" y="5" width="6.5" height="86" rx="3" fill={`url(#${id}w)`} />
        <circle className="cf-knob" cx="13.25" cy="5.5" r="4.8" />
        <path ref={cloth} className="cf-cloth" fill={`url(#${id}f)`} />
        <path ref={sheen} fill={`url(#${id}s)`} />
        <path ref={hemTop} className="cf-hem" />
        <path ref={hemBottom} className="cf-hem" />
        <path ref={mid} id={`${id}m`} fill="none" />
        <text className="cf-word">
          <textPath href={`#${id}m`} startOffset="50%" textAnchor="middle">
            Fight
          </textPath>
        </text>
        <rect className="cf-tie" x="9" y="12" width="9" height="3.5" rx="1.5" />
        <rect className="cf-tie" x="9" y="54" width="9" height="3.5" rx="1.5" />
      </svg>
    </button>
  );
}

/**
 * Leave the shop (spec 0074): the same flag as Fight, in sepia ink, with a road arrow under it in
 * place of the swords.
 */
export function LeaveFlag({ onLeave }: { onLeave: () => void }) {
  return (
    <button type="button" className="fight-flag leave-flag" onClick={onLeave}>
      <span className="ff-banner">Leave</span>
      <svg className="ff-road" viewBox="0 0 64 28" aria-hidden="true">
        <path d="M6 20 C20 8 34 26 52 12" />
        <path d="M44 8 L53 11.5 L48 20" />
      </svg>
    </button>
  );
}
