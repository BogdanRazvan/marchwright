import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { frameIn } from '../render3d/graphics';
import { getSettings, useSettings } from './settings';

export const STAGE_W = 1920;
export const STAGE_H = 1080;

interface StageInfo {
  scale: number;
  /** Convert client (viewport) coordinates into stage coordinates. */
  toStage: (clientX: number, clientY: number) => { x: number; y: number };
}

const StageContext = createContext<StageInfo>({ scale: 1, toStage: (x, y) => ({ x, y }) });

export const useStage = (): StageInfo => useContext(StageContext);

/**
 * The whole browser window, in stage units, placed over the stage. The stage is letterboxed to
 * 16:9; the fight is not, so it reaches past the stage edges to fill the window.
 */
export function useWindowFrame(): React.CSSProperties {
  const { scale } = useStage();
  const win = useGameFrame();
  const width = win.w / scale;
  const height = win.h / scale;
  return { left: (STAGE_W - width) / 2, top: (STAGE_H - height) / 2, width, height };
}

/** The game's frame in the window now (spec 0082): the whole window, or the chosen resolution's shape. */
export function gameFrame(): { left: number; top: number; w: number; h: number } {
  return frameIn(window.innerWidth, window.innerHeight, getSettings().resolution);
}

/** The game's frame, following window resizes and the resolution setting. */
export function useGameFrame(): { left: number; top: number; w: number; h: number } {
  const { resolution } = useSettings();
  const [win, setWin] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useLayoutEffect(() => {
    const onResize = (): void => setWin({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return frameIn(win.w, win.h, resolution);
}

/** Fixed 1920×1080 design surface scaled uniformly into the game's frame (letterboxed). */
export function Stage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useGameFrame();
  const scale = Math.min(frame.w / STAGE_W, frame.h / STAGE_H);

  const info: StageInfo = {
    scale,
    toStage(clientX, clientY) {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return { x: clientX, y: clientY };
      return { x: (clientX - r.left) / scale, y: (clientY - r.top) / scale };
    },
  };

  return (
    <div
      className="viewport"
      style={{
        left: frame.left,
        top: frame.top,
        width: frame.w,
        height: frame.h,
        right: 'auto',
        bottom: 'auto',
      }}
    >
      <div
        ref={ref}
        className="stage"
        style={
          {
            width: STAGE_W,
            height: STAGE_H,
            transform: `scale(${scale})`,
            // How far the window reaches past the stage on each side, for dialog backdrops.
            '--bleed-x': `${(frame.w / scale - STAGE_W) / 2}px`,
            '--bleed-y': `${(frame.h / scale - STAGE_H) / 2}px`,
          } as React.CSSProperties
        }
      >
        <StageContext.Provider value={info}>{children}</StageContext.Provider>
      </div>
    </div>
  );
}
