import { useGame } from '../store';

/** The menu button beside the speaker (Esc opens the same menu). */
export function MenuButton() {
  const setOverlay = useGame((s) => s.setOverlay);
  return (
    <button
      className="menu-open-btn"
      aria-label="Game menu (Esc)"
      title="Menu (Esc)"
      onClick={() => setOverlay('menu')}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </button>
  );
}
