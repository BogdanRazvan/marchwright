import type { TerrainGrid } from '../../core';
import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { BattleView3D } from '../../render3d/BattleView3D';
import type { LineupSpot, LineupUnit } from '../../render3d/types';
import { landKey, type LandSpot } from '../../render3d/landSpot';
import { useStage } from '../Stage';
import { useGame } from '../store';
import { holdWipe } from './ScreenWipe';

/** A unit on the 3D board plus the DOM hit target (drag, click, tooltip) kept over its figure. */
export interface Board3DUnit extends LineupUnit {
  readonly handle: ReactNode;
}

const spotKey = (s: LineupSpot): string => (s.kind === 'board' ? `b:${s.x},${s.y}` : `n:${s.index}`);
function parseSpot(key: string): LineupSpot | null {
  const [kind, rest = ''] = key.split(':');
  const [a, b] = rest.split(',').map(Number);
  if (kind === 'n' && a !== undefined && Number.isFinite(a)) return { kind: 'bench', index: a };
  if (kind === 'b' && a !== undefined && b !== undefined && Number.isFinite(a) && Number.isFinite(b))
    return { kind: 'board', x: a, y: b };
  return null;
}
/** A press that moves farther than this (px) was a camera drag, not a click. */
const CLICK_SLOP = 5;

/**
 * The battle's 3D scene (arena, board, bench, lighting, detailed models) for arranging units. Drag
 * the board or floor to rotate, wheel to zoom, double-click to reset; drag a unit to move it. The
 * scene only displays; every action goes through the callbacks, as board squares or bench slots.
 */
export function Board3D({
  units,
  width,
  height,
  frame,
  focus,
  benchSize,
  selected,
  targets,
  armed,
  canTarget,
  onCellClick,
  onCellDrop,
  onLooseDrop,
  insetTop = 0,
  insetBottom = 0,
  fitInsetBottom = 0,
  zoomOut = 0,
  rail,
  railProps,
  benchEnd,
  benchEndLit = 0,
  benchEndSplash = 0,
  glow,
  lineMarks,
  lifted = null,
  theme,
  land,
  ladders,
  terrain,
}: {
  units: readonly Board3DUnit[];
  /** The battlefield's terrain (spec 0036); absent is open ground. */
  terrain?: TerrainGrid | undefined;
  /** Fixed size in stage px; leave both out to fill the container (it follows its size). */
  width?: number;
  height?: number;
  /** How much of the view the board may fill (room for a HUD over the edges). */
  frame?: { x: number; y: number };
  focus: 'board' | 'player';
  benchSize: number;
  selected: number | null;
  targets: readonly number[];
  /** Something is picked up: show the spot under the pointer. */
  armed: boolean;
  /** Spots that accept a click or a drop (the rest are not highlighted). */
  canTarget: (spot: LineupSpot) => boolean;
  onCellClick: (spot: LineupSpot) => void;
  onCellDrop: (spot: LineupSpot, e: DragEvent) => void;
  /** A drop that missed every spot (between squares, on the floor around the board). */
  onLooseDrop?: (e: DragEvent) => void;
  /** Layout pixels covered by a panel at the top: the board is framed below them. */
  insetTop?: number;
  /** Layout pixels covered by a dock at the bottom: the board is framed above them. */
  insetBottom?: number;
  /** Bottom cover the zoom is fitted to (at least `insetBottom`): a shrinking dock recentres only. */
  fitInsetBottom?: number;
  /** Zoom levels further out than the view's opening zoom (room for things beside the board). */
  zoomOut?: number;
  /**
   * Nodes kept in a row along the board edge opposite the bench (spec 0057), from the lowest
   * corner up; the view moves them every frame. Clicks and drops on them never reach the board.
   */
  rail?: readonly ReactNode[];
  /** Props for the rail's wrapper (its class, drop handlers). */
  railProps?: HTMLAttributes<HTMLDivElement>;
  /**
   * A node kept just past the bench's lower end on screen (the sell barrel); the view moves it every
   * frame. Clicks and drops on it never reach the board.
   */
  benchEnd?: ReactNode;
  /** The sell barrel's light: 1 while a unit is carried, 2 while one is over it (spec 0094). */
  benchEndLit?: 0 | 1 | 2;
  /** Bumped on each sale into the barrel: plays its splash. */
  benchEndSplash?: number;
  /** Spots lit while something is dragged: where it may go. */
  glow?: readonly LineupSpot[];
  /** Units (keys) ringed in gold: your units of the line under a hovered recruit. */
  lineMarks?: readonly number[];
  /** The unit (key) carried in a drag: gone from its spot until it is let go (spec 0066). */
  lifted?: number | null;
  /** The board theme (the act's, 2026-12-03); default the dungeon. */
  theme?: string | undefined;
  /** The place's map land, for a land theme (spec 0072). */
  land?: LandSpot | undefined;
  /** A siege wall's ladder columns (spec 0104). */
  ladders?: readonly number[] | undefined;
}) {
  const { ctx } = useGame();
  const { scale } = useStage();
  const fill = width === undefined || height === undefined;
  const frameX = frame?.x;
  const frameY = frame?.y;
  const host = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<BattleView3D | null>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const railEls = useRef<(HTMLDivElement | null)[]>([]);
  // The view is made again only when the land itself changes, not a new object for the same land.
  const landK = land ? landKey(land) : '';
  // The ladders by value, so a new array for the same columns makes no new view.
  const ladderKey = ladders?.join(',') ?? '';
  const landRef = useRef(land);
  // Kept current before the view effect below reads it.
  useEffect(() => {
    landRef.current = land;
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let alive = true;
    let v: BattleView3D | null = null;
    // A screen opening onto this board keeps its ink shut until the board has drawn its units.
    const release = holdWipe();
    // Filling its container: the view follows the container's layout size (stage units).
    const fit = (): void => v?.resize(el.clientWidth, el.clientHeight);
    const obs = new ResizeObserver(fit);
    const frameOpt = frameX !== undefined && frameY !== undefined ? { x: frameX, y: frameY } : undefined;
    void BattleView3D.create(el, {
      ctx,
      width: width ?? el.clientWidth,
      height: height ?? el.clientHeight,
      mode: 'lineup',
      focus,
      benchSize,
      ...(theme ? { theme } : {}),
      ...(landRef.current ? { land: landRef.current } : {}),
      ...(ladderKey ? { ladders: ladderKey.split(',').map(Number) } : {}),
      ...(frameOpt ? { frame: frameOpt } : {}),
      ...(zoomOut ? { zoomOut } : {}),
    }).then((bv) => {
      if (!alive) return bv.destroy();
      v = bv;
      setView(bv);
      if (fill) obs.observe(el);
      // The lineup goes up on the next render; two frames later its models and shaders are in.
      requestAnimationFrame(() => requestAnimationFrame(release));
    }, release);
    return () => {
      release();
      alive = false;
      obs.disconnect();
      v?.destroy();
      setView(null);
    };
  }, [ctx, width, height, fill, frameX, frameY, focus, benchSize, theme, landK, ladderKey, zoomOut]);

  // A new stage scale changes the view's size on screen, not its layout size: refit its resolution.
  useEffect(() => {
    const el = host.current;
    if (fill && el) view?.resize(el.clientWidth, el.clientHeight);
  }, [scale, fill, view]);

  useEffect(() => view?.setInsetTop(insetTop), [view, insetTop]);
  useEffect(() => view?.setInsetBottom(insetBottom), [view, insetBottom]);
  useEffect(() => view?.setFitInsetBottom(fitInsetBottom), [view, fitInsetBottom]);
  useEffect(() => view?.setGlow(glow ?? []), [view, glow]);
  useEffect(() => view?.setLineMarks(lineMarks ?? []), [view, lineMarks]);
  useEffect(() => view?.setLifted(lifted), [view, lifted]);
  const railCount = rail?.length ?? 0;
  useEffect(() => {
    view?.setRail(railEls.current.slice(0, railCount).filter((el): el is HTMLDivElement => el !== null));
  }, [view, railCount]);
  useEffect(() => view?.setTerrain(terrain), [view, terrain]);
  useEffect(() => view?.setBarrelLit(benchEndLit), [view, benchEndLit]);
  useEffect(() => {
    if (benchEndSplash > 0) view?.splashBarrel();
  }, [view, benchEndSplash]);

  // showLineup only diffs (unchanged units stay as they are), so syncing every render is cheap.
  useEffect(() => view?.showLineup(units));
  useEffect(() => view?.setMarks(selected, targets), [view, selected, targets]);
  useEffect(() => {
    if (!armed) view?.setHover(null);
  }, [view, armed]);

  /**
   * The spot under the pointer. Over a figure it is that unit's own spot (figures stand up over
   * the squares behind them); elsewhere the square or slot hit by a ray from the camera.
   */
  const spotAt = (e: { clientX: number; clientY: number; target: EventTarget }): LineupSpot | null => {
    const tagged = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-spot]') : null;
    const s = tagged ? parseSpot(tagged.dataset.spot ?? '') : (view?.spotAt(e.clientX, e.clientY) ?? null);
    return s && canTarget(s) ? s : null;
  };

  return (
    <div
      className={`board3d ${fill ? 'fill' : ''}`}
      style={fill ? undefined : { width, height }}
      onPointerDown={(e) => {
        press.current = { x: e.clientX, y: e.clientY };
      }}
      onClick={(e: MouseEvent) => {
        // The end of a camera drag is not a click on a square.
        const p = press.current;
        press.current = null;
        if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > CLICK_SLOP) return;
        if (e.target instanceof Element && e.target.closest('.board3d-rail, .board3d-bench-end')) return;
        const c = spotAt(e);
        if (c) onCellClick(c);
      }}
      onMouseMove={(e) => {
        if (armed) view?.setHover(spotAt(e));
      }}
      onMouseLeave={() => view?.setHover(null)}
      onDragOver={(e) => {
        e.preventDefault();
        view?.setHover(spotAt(e));
      }}
      onDragLeave={() => view?.setHover(null)}
      onDrop={(e) => {
        e.preventDefault();
        view?.setHover(null);
        const c = spotAt(e);
        if (c) onCellDrop(c, e);
        else onLooseDrop?.(e);
      }}
    >
      <div ref={host} className="board3d-canvas" style={fill ? undefined : { width, height }} />
      <div className="board3d-handles">
        {units.map((u) => (
          <div
            key={u.key}
            className="board3d-handle"
            data-spot={spotKey(u.spot)}
            ref={(el) => view?.setHandle(u.key, el)}
          >
            {u.handle}
          </div>
        ))}
      </div>
      {benchEnd && (
        <div
          className="board3d-bench-end"
          ref={(el) => view?.setBenchEnd(el)}
          onDragOver={(e) => e.stopPropagation()}
          onDrop={(e) => e.stopPropagation()}
        >
          {benchEnd}
        </div>
      )}
      {rail && (
        <div
          {...railProps}
          className={`board3d-rail ${railProps?.className ?? ''}`}
          onDragOver={(e) => {
            e.stopPropagation();
            railProps?.onDragOver?.(e);
          }}
          onDrop={(e) => {
            e.stopPropagation();
            railProps?.onDrop?.(e);
          }}
        >
          {rail.map((node, i) => (
            <div
              key={i}
              className="b3-rail-slot"
              ref={(el) => {
                railEls.current[i] = el;
              }}
            >
              {node}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
