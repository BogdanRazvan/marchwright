import { NODE_ICON_SIZE, nodeIcons, scoutIcon } from '../nodeIcons';
import '../campaign.css';

/**
 * The act map's marks (spec 0062, round 4, option J): where you stand is a flag, broad red arrows sweep
 * from it to every place you can march to, and the rest of the act shrinks to small dots.
 */

/** Radius of the mark of a place you can march to, of one ahead, and of your flag. */
export const targetR = (type: string): number => (type === 'boss' ? 46 : 34);
export const aheadR = (type: string): number => (type === 'boss' ? 34 : type === 'detour' ? 14 : 16);
export const HERE_R = 20;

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

/** A place you can march to: a white target ringed in the war red, with a big ink icon. */
export function TargetPlace({ type }: { type: string }) {
  const r = targetR(type);
  return (
    <g className="seal cm-target">
      <ellipse className="cm-shade" cx={5} cy={r * 0.85} rx={r * 0.9} ry={r * 0.32} />
      <circle className="cm-disc" r={r} />
      <circle className="cm-ring" r={r - 6.5} />
      <PlaceIcon type={type} s={r * 0.5} className="cm-icon" />
    </g>
  );
}

/** A place's name on a red plate: under it, or to its left when another choice stands close below. */
export function TargetName({ type, text, side }: { type: string; text: string; side: boolean }) {
  const w = text.length * 8.6 + 20;
  const r = targetR(type);
  return (
    <g className="cm-name" transform={`translate(${side ? -r - 12 - w / 2 : 0} ${side ? -8 : r + 20})`}>
      <rect x={-w / 2} y={-13} width={w} height={26} rx={4} />
      <text y={5.5}>{text}</text>
    </g>
  );
}

/** A place you can't march to yet (a small dot with its icon), or one you walked (a red dot). */
export function DotPlace({ type, walked }: { type: string; walked: boolean }) {
  const r = aheadR(type);
  return (
    <>
      <circle className="cm-hit" r={Math.max(24, r)} />
      <g className={`seal ${walked ? 'cm-walked' : 'cm-ahead'}`}>
        <circle r={walked ? 7 : r} />
        {!walked && <PlaceIcon type={type} s={r * 0.6} className="cm-icon" />}
      </g>
    </>
  );
}

/** Where you stand. */
export function HereFlag() {
  return (
    <g className="cm-here">
      <ellipse className="cm-shade" cx={4} cy={18} rx={21} ry={8} />
      <circle r={HERE_R} />
      <path className="cm-pole" d="M-5 12V-12" />
      <path className="cm-cloth" d="M-5 -12H11L6 -6.5L11 -1H-5Z" />
      <g className="cm-name cm-you" transform={`translate(0 ${HERE_R + 16})`}>
        <rect x={-21} y={-12} width={42} height={24} rx={4} />
        <text y={5.5}>You</text>
      </g>
    </g>
  );
}

/** One road you can take. `from` is where it grows from as it appears. */
export function CampaignArrow({
  d,
  from,
  state,
}: {
  d: string;
  from: { x: number; y: number };
  state: 'picked' | 'other' | '';
}) {
  return (
    <g className={`cm-arrow ${state}`} style={{ transformOrigin: `${from.x}px ${from.y}px` }}>
      <path className="cm-arrow-edge" d={d} />
      <path className="cm-arrow-body" d={d} />
    </g>
  );
}
