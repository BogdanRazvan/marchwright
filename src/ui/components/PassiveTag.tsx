import type { PassiveDef } from '../../core';
import { passiveMoments, type PassiveKind } from '../passiveKind';

/** One mark per family, on a 16-unit grid, drawn in paper on the tag's inked square. */
const MARK: Readonly<Record<PassiveKind, string>> = {
  always: 'M8 8c-1.6-2.6-5.5-2.6-5.5 0s3.9 2.6 5.5 0 5.5-2.6 5.5 0-3.9 2.6-5.5 0z',
  start: 'M4 14V2.5M4 3h8.5l-2 2.8 2 2.8H4',
  time: 'M4 2.5h8M4 13.5h8M5 2.5c0 3.5 6 7.5 6 11M11 2.5c0 3.5-6 7.5-6 11',
  strike: 'M13 3L6 10M13 3l-3.4.6M13 3l-.6 3.4M3.8 8l4.2 4.2M5.4 10.6L3 13',
  guard: 'M8 2.2l5 1.8v3.8c0 3-2.2 5-5 6-2.8-1-5-3-5-6V4z',
  wounded:
    'M8 13.5C5 11.4 2.5 9 2.5 6.3c0-3.3 4-4.1 5.5-1.3 1.5-2.8 5.5-2 5.5 1.3 0 2.7-2.5 5.1-5.5 7.2zM8.6 5L6.8 7.8h2.4L7.6 10.6',
  death: 'M5.5 11.2C3.6 10.4 3 9 3 7.2a5 5 0 0 1 10 0c0 1.8-.6 3.2-2.5 4v2.3h-5zM6 7.4v.6M10 7.4v.6',
  cast: 'M8 2l1.5 4.5L14 8l-4.5 1.5L8 14l-1.5-4.5L2 8l4.5-1.5z',
  nearby:
    'M8 7.5v1M4.8 4.8a4.5 4.5 0 0 0 0 6.4M11.2 4.8a4.5 4.5 0 0 1 0 6.4M2.6 2.8a7.4 7.4 0 0 0 0 10.4M13.4 2.8a7.4 7.4 0 0 1 0 10.4',
  moon: 'M10.5 2.6a5.7 5.7 0 1 0 2.9 8A4.8 4.8 0 0 1 10.5 2.6z',
  fire: 'M8 2c.4 2.8 4 4 4 7.6A4 4 0 0 1 8 14a4 4 0 0 1-4-4.4C4 7.8 5 7 5.6 5.8 6.6 6.4 7 7 7 7.8 8 6.4 8.2 4 8 2z',
};

/**
 * Says a skill is a passive and what sets it off ("Passive · on hit"). Square with an inked mark, where the
 * active skill's SpellTag is round with a glowing dot, so the two read apart at a glance.
 */
export function PassiveTag({ passive }: { passive: PassiveDef }) {
  const moments = passiveMoments(passive);
  const kind = moments[0]?.kind ?? 'always';
  return (
    <span className={`passive-tag pk-${kind}`}>
      <svg width={18} height={18} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d={MARK[kind]} />
      </svg>
      <span>Passive · {moments.map((m) => m.label).join(', ')}</span>
    </span>
  );
}
