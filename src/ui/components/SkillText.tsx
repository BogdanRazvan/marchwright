/**
 * A unit skill's text (spec 0051): a bold headline, then one short line whose keyword marks show an icon,
 * a colour and the word.
 */
import { parseMarks, type MarkKind } from '../../core/text';

const ICON: Record<MarkKind, string> = {
  dmg: '✖',
  magic: '✦',
  frost: '❄',
  burn: '🔥',
  poison: '☠',
  hex: '⛧',
  heal: '✚',
  shield: '⛨',
  stun: '⚡',
  buff: '▲',
  time: '⏱',
};

/** A line's keyword marks as inline spans, with no wrapper (safe inside a button). */
export function MarkedText({ line }: { line: string }) {
  return (
    <>
      {parseMarks(line).map((p, i) =>
        p.kind ? (
          <span key={i} className={`kw kw-${p.kind}`}>
            <span className="kw-i" aria-hidden="true">
              {ICON[p.kind]}
            </span>
            {p.text}
          </span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

export function SkillText({ headline, line }: { headline?: string | undefined; line: string }) {
  return (
    <>
      {headline && <div className="skill-head">{headline}</div>}
      <div className="skill-line">
        {parseMarks(line).map((p, i) =>
          p.kind ? (
            <span key={i} className={`kw kw-${p.kind}`}>
              <span className="kw-i" aria-hidden="true">
                {ICON[p.kind]}
              </span>
              {p.text}
            </span>
          ) : (
            <span key={i}>{p.text}</span>
          ),
        )}
      </div>
    </>
  );
}
