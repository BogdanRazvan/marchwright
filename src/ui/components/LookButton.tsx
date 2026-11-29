import { useGame } from '../store';

/** Switches the battlefield between the ink and the pixel look (spec 0025); P does the same. */
export function LookButton({ className = '' }: { className?: string }) {
  const look = useGame((s) => s.look);
  const toggleLook = useGame((s) => s.toggleLook);
  return (
    <button
      className={`btn look-btn ${look === 'pixel' ? 'on' : ''} ${className}`}
      onClick={toggleLook}
      title={look === 'pixel' ? 'Pixel look on: switch to ink (P)' : 'Ink look on: switch to pixel (P)'}
      aria-pressed={look === 'pixel'}
    >
      {look === 'pixel' ? 'Pixel' : 'Ink'} <kbd>P</kbd>
    </button>
  );
}
