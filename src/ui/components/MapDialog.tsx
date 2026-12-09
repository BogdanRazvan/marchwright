import { useId, type ReactNode } from 'react';
import { useFitScreen } from '../fit';

/**
 * A place's dialog over the dimmed act map (2026-12-08): the event's see-through paper card (spec 0090)
 * for the inn, the rest site, a treasure and an act's end, so every place opens the same way. App puts
 * the map behind it.
 */
export function MapDialog({
  banner,
  title,
  lede,
  className = '',
  children,
}: {
  /** A band across the dialog's top edge, above the title (the treasure chest's rarity). */
  banner?: ReactNode;
  title: ReactNode;
  lede: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const fitRef = useFitScreen<HTMLDivElement>();
  const id = useId();
  return (
    <div className="screen center event-screen event-overlay">
      <div
        ref={fitRef}
        className={`event-card event-hand map-dialog ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
      >
        {banner}
        <header className="event-top">
          <h1 id={id}>{title}</h1>
          <p className="event-text">{lede}</p>
        </header>
        {children}
      </div>
    </div>
  );
}
