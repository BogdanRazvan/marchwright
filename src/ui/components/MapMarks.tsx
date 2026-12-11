import type { CSSProperties, ReactNode } from 'react';
import { NODE_ICON_SIZE, nodeIcons, scoutIcon } from '../nodeIcons';
import { flamePath, frames, inkDrops, inkPath, seedOf, type MarkStyle } from '../mapMarks';
import { alongRoad, roadPath, type Pt } from '../mapRoads';
import { markColors } from '../theme';
import '../mapMarks.css';

/**
 * The act map's marks (spec 0062, round 4): the places you can march to are flowers on a vine, blots of
 * ink, beacon fires or lanterns at dusk, one look for the whole run (`markStyle`). Where you stand is a
 * flag, and every other place is a small dot.
 */

/** Whether the player asked for less motion: shapes then hold still. (CSS motion has its own check.) */
export const stillMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** Radius of a dot ahead, and of the ring room around a place you can march to. */
export const dotR = (type: string): number => (type === 'boss' ? 34 : type === 'detour' ? 14 : 16);
export const MARK_R = 44;
/** How far under a place its name stands. */
const NAME_Y: Record<MarkStyle, number> = { bloom: 68, ink: 68, flame: 60, lantern: 64 };
/** How far over it, when it stands above. */
const NAME_TOP: Record<MarkStyle, number> = { bloom: 70, ink: 70, flame: 102, lantern: 80 };
/** What the map's hint calls the places you can march to. */
export const MARK_HINT: Record<MarkStyle, string> = {
  bloom: 'flower',
  ink: 'splash of ink',
  flame: 'fire',
  lantern: 'lantern',
};

/** A place's icon (spec 0063), centred, s px from the middle to each edge. */
export function PlaceIcon({ type, s, className }: { type: string; s: number; className: string }) {
  const d = type === 'scout' ? scoutIcon : nodeIcons[type]?.[1];
  if (!d) return null;
  return (
    <path
      className={className}
      d={d}
      // The detour's sign post (spec 0096) has its "?" cut out of the board.
      {...(type === 'detour' ? { fillRule: 'evenodd' as const } : {})}
      transform={`translate(${-s} ${-s}) scale(${(2 * s) / NODE_ICON_SIZE})`}
    />
  );
}

/** A shape that keeps changing: `shape` drawn round one turn every `dur` seconds, or still. */
function Morph({
  shape,
  dur,
  begin,
  className,
}: {
  shape: (phase: number) => string;
  dur: number;
  begin: number;
  className: string;
}) {
  return (
    <path className={className} d={shape(0)}>
      {!stillMotion() && (
        <animate
          attributeName="d"
          dur={`${dur}s`}
          begin={`${begin}s`}
          repeatCount="indefinite"
          values={frames(shape)}
        />
      )}
    </path>
  );
}

/** The paint the marks share; put once in the map's `<defs>`. */
export function MarkDefs() {
  return (
    <>
      <radialGradient id="mm-fire-glow">
        <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" />
        <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="mm-lantern-glow">
        <stop offset="0" stopColor="#ffd98a" stopOpacity="0.95" />
        <stop offset="0.5" stopColor="#ffb84d" stopOpacity="0.4" />
        <stop offset="1" stopColor="#ffb84d" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="mm-lantern-paper" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffe9ad" />
        <stop offset="1" stopColor="#ffb24a" />
      </linearGradient>
    </>
  );
}

function Bloom({ type }: { type: string }) {
  return (
    <>
      <g className="mm-petals">
        {Array.from({ length: 10 }, (_, i) => (
          <ellipse
            key={i}
            className={i % 2 ? 'mm-petal' : 'mm-petal light'}
            cy={-34}
            rx={13}
            ry={18}
            transform={`rotate(${i * 36})`}
          />
        ))}
      </g>
      <circle className="mm-heart" r={28} />
      <PlaceIcon type={type} s={18} className="mm-ink-icon" />
    </>
  );
}

function Ink({ id, type }: { id: string; type: string }) {
  const begin = -(seedOf(id) % 60) / 10;
  return (
    <>
      <g className="mm-drops">
        {inkDrops(id, 41).map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} />
        ))}
      </g>
      <Morph className="mm-blot" shape={(f) => inkPath(id, 41, f)} dur={6} begin={begin} />
      <path className="mm-shine" d="M-24 -20Q-14 -30 2 -30" />
      <PlaceIcon type={type} s={22} className="mm-white-icon" />
    </>
  );
}

function Flame({ id, type }: { id: string; type: string }) {
  const begin = -(seedOf(id) % 20) / 10;
  const layer = (name: 'outer' | 'middle' | 'inner', className: string) => (
    <Morph className={className} shape={(f) => flamePath(name, f)} dur={1.7} begin={begin} />
  );
  return (
    <g transform="translate(0 4) scale(0.8)">
      <ellipse className="mm-fire-glow" cy={-16} rx={84} ry={76} />
      {layer('outer', 'mm-fire-edge')}
      {layer('outer', 'mm-fire-outer')}
      {layer('middle', 'mm-fire-middle')}
      {layer('inner', 'mm-fire-inner')}
      {[-18, 4, 20, -6].map((x, i) => (
        <circle
          key={i}
          className="mm-spark"
          cx={x}
          cy={-46}
          r={2.6}
          style={{ animationDelay: `${begin - i * 0.6}s` }}
        />
      ))}
      <PlaceIcon type={type} s={20} className="mm-ink-icon" />
      <path className="mm-brazier" d="M-36 22H36L25 45H-25Z" />
      <path className="mm-brazier-line" d="M-31 30H31" />
    </g>
  );
}

function Lantern({ type }: { type: string }) {
  return (
    <>
      <circle className="mm-glow" r={112} />
      <path className="mm-cord" d="M0 -60V-42" />
      <path className="mm-paper" d={LANTERN} />
      <path className="mm-lit" d={LANTERN} />
      <path className="mm-ribs" d="M-12 -40Q-22 0 -12 38M12 -40Q22 0 12 38" />
      <path className="mm-cap" d="M-19 -46H19V-38H-19ZM-19 36H19V44H-19Z" />
      <PlaceIcon type={type} s={20} className="mm-ink-icon" />
    </>
  );
}
const LANTERN = 'M-16 -42H16Q40 -24 38 0Q40 24 16 40H-16Q-40 24 -38 0Q-40 -24 -16 -42Z';

/** A place you can march to, in the run's look, with its name (and toll) on a plate. */
export function MarkPlace({
  look,
  id,
  type,
  name,
  at,
}: {
  look: MarkStyle;
  id: string;
  type: string;
  name: string;
  /** Where its name stands: under it, or out of the way when another choice is close below. */
  at: 'below' | 'left' | 'above';
}) {
  const w = name.length * 7.3 + 18;
  const body: Record<MarkStyle, ReactNode> = {
    bloom: <Bloom type={type} />,
    ink: <Ink id={id} type={type} />,
    flame: <Flame id={id} type={type} />,
    lantern: <Lantern type={type} />,
  };
  const style = {
    '--mc': markColors[type] ?? '#586071',
    '--md': `${-(seedOf(id) % 40) / 10}s`,
  } as CSSProperties;
  return (
    <g className={`mm mm-${look}`} style={style}>
      {look !== 'lantern' && (
        <ellipse className="mm-shade" cx={5} cy={look === 'flame' ? 38 : 32} rx={38} ry={12} />
      )}
      <g className="mm-body">{body[look]}</g>
      <g
        className="mm-name"
        transform={`translate(${at === 'left' ? -MARK_R - 14 - w / 2 : 0} ${at === 'left' ? -8 : at === 'above' ? -NAME_TOP[look] : NAME_Y[look]})`}
      >
        <rect x={-w / 2} y={-13} width={w} height={26} rx={4} />
        <text y={5.5}>{name}</text>
      </g>
    </g>
  );
}

/** The road to a place you can march to, in the run's look. */
export function MarkRoad({ look, a, b }: { look: MarkStyle; a: Pt; b: Pt }) {
  const d = roadPath(a, b);
  return (
    <g className={`mm-road ${look}`}>
      <path className="mm-road-edge" d={d} />
      <path className="mm-road-bed" d={d} />
      {look === 'bloom' &&
        alongRoad(a, b, 17, 32, 46).map((p, i) => (
          <path
            key={i}
            className="mm-leaf"
            d="M0 0Q9 -9 21 0Q9 9 0 0Z"
            transform={`translate(${p.x} ${p.y}) rotate(${p.angle + (i % 2 ? 58 : -58)})`}
          />
        ))}
    </g>
  );
}

/** A place you can't march to yet (a small dot with its icon), or one you walked (a red dot). */
export function DotPlace({ type, walked }: { type: string; walked: boolean }) {
  const r = dotR(type);
  return (
    <>
      <circle className="mm-hit" r={Math.max(24, r)} />
      <g className={`seal ${walked ? 'mm-walked' : 'mm-dot'}`}>
        <circle r={walked ? 7 : r} />
        {!walked && <PlaceIcon type={type} s={r * 0.6} className="mm-dot-icon" />}
      </g>
    </>
  );
}

/** Where you stand. */
export function HereFlag() {
  return (
    <g className="mm-here">
      <ellipse className="mm-shade" cx={4} cy={18} rx={21} ry={8} />
      <circle r={20} />
      <path className="mm-pole" d="M-5 12V-12" />
      <path className="mm-cloth" d="M-5 -12H11L6 -6.5L11 -1H-5Z" />
      <g className="mm-name mm-you" transform="translate(0 36)">
        <rect x={-21} y={-12} width={42} height={24} rx={4} />
        <text y={5.5}>You</text>
      </g>
    </g>
  );
}
