import { fightWithClash } from '../fightHandoff';

/** One sword, point up, hilt at the bottom; the pivot is near the guard (`.ff-sw` transform-origin). */
function Sword({ side }: { side: 'l' | 'r' }) {
  return (
    <svg className={`ff-sw ${side}`} viewBox="0 0 24 124" aria-hidden="true">
      <path className="ff-blade" d="M8.6 8 L12 0.8 L15.4 8 L15.8 96 L8.2 96 Z" />
      <path className="ff-fuller" d="M12 10 V90" />
      <rect className="ff-guard" x="0.8" y="95.5" width="22.4" height="6" rx="3" />
      <rect className="ff-grip" x="9.5" y="101" width="5" height="15" rx="1.5" />
      <circle className="ff-pom" cx="12" cy="119" r="4" />
    </svg>
  );
}

/**
 * Fight (spec 0074, option S of the prepare corner design round): a red swallowtail flag over two
 * swords held apart. A click, or Enter, swings the swords in to strike (`html.clashing`), then the
 * fight starts.
 */
export function FightFlag() {
  return (
    <button type="button" className="fight-flag" onClick={fightWithClash} aria-keyshortcuts="Enter">
      <span className="ff-banner">Fight</span>
      <span className="ff-swords" aria-hidden="true">
        <Sword side="l" />
        <Sword side="r" />
        <i className="ff-spark" />
      </span>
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
