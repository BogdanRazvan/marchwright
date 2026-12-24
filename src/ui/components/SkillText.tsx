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

/** A line's keyword marks as inline spans, with no wrapper (safe inside a button). */
export function MarkedText({ line }: { line: string }) {
  return (
    <>
      {parseMarks(line).map((p, i) =>
        p.kind ? (
          <span key={i} className={`kw kw-${p.kind}`} title={p.kind === 'shield' ? SHIELD_HINT : undefined}>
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

export function SkillText({ line }: { line: string }) {
  return (
    <div className="skill-line">
      <MarkedText line={line} />
    </div>
  );
}
