/**
 * A unit skill's text (spec 0051): one short line whose keyword marks show an icon, a colour and the word.
 */
import { config } from '../../content/config';
import { parseMarks, type MarkKind } from '../../core/text';

const ICON: Record<MarkKind, string> = {
  dmg: '✖',
  magic: '✦',
  frost: '❄',
  burn: '🔥',
  poison: '☠',
  bleed: '🩸',
  hex: '⛧',
  heal: '✚',
  shield: '⛨',
  stun: '⚡',
  buff: '▲',
  weak: '▼',
  time: '⏱',
};

/** Shown on hover (spec 0134). */
export const SHIELD_HINT = `A new shield on a unit that still has one adds only ${config.battle.shieldOnShieldMult * 100}% of its amount.`;

/** A marked phrase longer than this may wrap; a shorter one ("45 damage") stays in one piece. */
const LONG_MARK = 24;

/** A line's keyword marks as inline spans, with no wrapper (safe inside a button). */
export function MarkedText({ line }: { line: string }) {
  return (
    <>
      {parseMarks(line).map((p, i) =>
        p.kind ? (
          <span
            key={i}
            className={`kw kw-${p.kind}${p.text.length > LONG_MARK ? ' kw-long' : ''}`}
            title={p.kind === 'shield' ? SHIELD_HINT : undefined}
          >
            {/* the icon never parts from the first word */}
            <span className="kw-head">
              <span className="kw-i" aria-hidden="true">
                {ICON[p.kind]}
              </span>
              {p.text.split(' ', 1)[0]}
            </span>
            {p.text.slice(p.text.split(' ', 1)[0]!.length)}
          </span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

export function SkillText({ line }: { line: string }) {
  return (
    <div className="skill-line">
      <MarkedText line={line} />
    </div>
  );
}
