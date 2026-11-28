import { create } from 'zustand';
import { useEffect, type ReactNode } from 'react';
import { STAGE_H, STAGE_W, useStage } from '../Stage';

interface TipState {
  content: ReactNode;
  x: number;
  y: number;
  /** A drag is in progress: tooltips stay hidden until it ends. */
  dragging: boolean;
  show: (content: ReactNode, x: number, y: number) => void;
  hide: () => void;
}

const useTip = create<TipState>((set, get) => ({
  content: null,
  x: 0,
  y: 0,
  dragging: false,
  show: (content, x, y) => {
    if (!get().dragging) set({ content, x, y });
  },
  hide: () => set({ content: null }),
}));

/** Mouse moves an inner tooltip already answered, so the tooltips around it stay quiet. */
const shown = new WeakSet<Event>();

/** Wrap anything to give it a hover tooltip. Tooltips render in one layer on top of the stage. */
export function Tip({
  content,
  children,
  className,
}: {
  content: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const { toStage } = useStage();
  const show = useTip((s) => s.show);
  const hide = useTip((s) => s.hide);
  // A tooltip must never outlive the element it describes (screen changes, sold units...).
  useEffect(() => hide, [hide]);
  return (
    <span
      className={`tip-anchor ${className ?? ''}`}
      onMouseMove={(e) => {
        // The innermost tooltip wins (a style tag on a unit card shows its own hint, not the unit's).
        // The event still bubbles on for everything else, such as the 3D board's hover.
        if (shown.has(e.nativeEvent)) return;
        shown.add(e.nativeEvent);
        const p = toStage(e.clientX, e.clientY);
        show(content, p.x, p.y);
      }}
      onMouseLeave={hide}
      onMouseDown={hide}
    >
      {children}
    </span>
  );
}

export function TipLayer() {
  const { content, x, y } = useTip();
  // No unit or item info while something is being dragged around.
  useEffect(() => {
    const start = (): void => useTip.setState({ dragging: true, content: null });
    const end = (): void => useTip.setState({ dragging: false });
    document.addEventListener('dragstart', start, true);
    document.addEventListener('dragend', end, true);
    document.addEventListener('drop', end, true);
    return () => {
      document.removeEventListener('dragstart', start, true);
      document.removeEventListener('dragend', end, true);
      document.removeEventListener('drop', end, true);
    };
  }, []);
  if (!content) return null;
  // Flip near the right/bottom edges; the panel is at most ~460×560.
  const left = x > STAGE_W - 500 ? x - 480 : x + 20;
  const top = y > STAGE_H - 580 ? Math.max(10, y - 540) : y + 20;
  return (
    <div className="tip" style={{ left, top }}>
      {content}
    </div>
  );
}

export const hideTip = (): void => useTip.getState().hide();
