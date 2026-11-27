import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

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
  const [win, setWin] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const onResize = (): void => setWin({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const width = win.w / scale;
  const height = win.h / scale;
  return { left: (STAGE_W - width) / 2, top: (STAGE_H - height) / 2, width, height };
}

/** Fixed 1920×1080 design surface scaled uniformly to the window (letterboxed). */
export function Stage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const fit = (): void => setScale(Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const info: StageInfo = {
    scale,
    toStage(clientX, clientY) {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return { x: clientX, y: clientY };
      return { x: (clientX - r.left) / scale, y: (clientY - r.top) / scale };
    },
  };

  return (
    <div className="viewport">
      <div
        ref={ref}
        className="stage"
        style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}
      >
        <StageContext.Provider value={info}>{children}</StageContext.Provider>
      </div>
    </div>
  );
}
