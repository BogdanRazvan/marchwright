import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { availableNodes, type MapNode } from '../../core';
import { assetUrl } from '../../assets/manifest';
import { nodeBlurb, nodeLabel } from '../format';
import { useGame } from '../store';

/** The map's drawing box before it is measured (the stage below the top bar, less the dock). */
const W0 = 1872;
const H0 = 800;
const PAD_X = 80;
const PAD_Y = 92;

/**
 * The act map (spec 0058): the act runs left to right and fills the screen. Clicking an open place
 * selects it; the bottom dock says what it holds, and March (or Enter) moves there.
 */
export function MapScreen() {
  const { ctx, run, dispatch, overlay } = useGame();
  const [sel, setSel] = useState<string | null>(null);
  // The map fills the window (App): draw in the box's own units so nothing letterboxes or stretches.
  const road = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState({ w: W0, h: H0 });
  useLayoutEffect(() => {
    const el = road.current;
    if (!el) return;
    const measure = (): void => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      if (w > 0 && h > 0) setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const W = box.w;
  const H = box.h;
  const reachable = run ? availableNodes(run.map, run.path) : [];
  const picked = sel && reachable.includes(sel) ? sel : null;

  const march = (id: string): void => {
    setSel(null);
    dispatch({ type: 'chooseNode', node: id });
  };

  // Esc clears the pick before the game's Esc (menu) sees it; Enter marches to the pick.
  useEffect(() => {
    if (!picked || overlay) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setSel(null);
      else if (e.key === 'Enter') march(picked);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  if (!run) return null;
  const map = run.map;
  const first = map.firstFloor ?? 1;
  const floorNow = run.path.length;
  const colW = (W - PAD_X * 2) / Math.max(1, map.floors - 1);
  const rowH = (H - PAD_Y * 2) / Math.max(1, map.columns - 1);
  const pos = (n: MapNode) => ({
    x: PAD_X + (n.floor - first) * colW,
    y: n.type === 'boss' ? H / 2 : PAD_Y + n.col * rowH + (((n.floor * 7 + n.col * 3) % 5) - 2) * 6,
  });
  const open = new Set(reachable);
  const visited = new Set(run.path);
  const current = run.path[run.path.length - 1];
  const nodes = Object.values(map.nodes);
  const bossLoss =
    ctx.config.run.loss.boss === 'endRun' ? 'Losing ends the run.' : 'Losing costs a life; you can retry.';
  const blurb = (type: string): string =>
    type === 'boss' ? `${nodeBlurb.boss?.split('.')[0]}. ${bossLoss}` : (nodeBlurb[type] ?? '');
  const leadsTo = (n: MapNode): string => {
    const names = [...new Set(n.next.map((c) => nodeLabel[map.nodes[c]?.type ?? ''] ?? ''))].filter(Boolean);
    return names.length ? names.join(' or ') : 'The end of the act';
  };
  const pickedNode = picked ? map.nodes[picked] : undefined;
  const nextFloor = Math.min(first + floorNow, first + map.floors - 1);

  return (
    <div className="map-screen">
      <svg ref={road} className="map-road" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Act map">
        {nodes.flatMap((n) =>
          n.next.map((c) => {
            const child = map.nodes[c];
            if (!child) return null;
            const a = pos(n);
            const b = pos(child);
            const walked = visited.has(n.id) && visited.has(c);
            const live = n.id === current && open.has(c);
            return (
              <line
                key={`${n.id}-${c}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={`map-edge ${walked ? 'walked' : live ? 'open' : ''}`}
              />
            );
          }),
        )}
        {nodes.map((n) => {
          const p = pos(n);
          const r = n.type === 'boss' ? 46 : 30;
          const canGo = open.has(n.id);
          const done = visited.has(n.id);
          const past = !canGo && !done && n.floor - first + 1 <= floorNow;
          const isSel = picked === n.id;
          return (
            <g
              key={n.id}
              transform={`translate(${p.x},${p.y})`}
              className={`map-node ${n.type} ${canGo ? 'open' : ''} ${done ? 'done' : ''} ${past ? 'past' : ''} ${isSel ? 'sel' : ''}`}
            >
              {canGo && <circle r={r + 6} className="node-ring" />}
              <image href={assetUrl('node', n.type)} x={-r} y={-r} width={r * 2} height={r * 2} />
              {done && <circle r={r + 5} className="node-visited" />}
              {n.id === current && (
                <g className="here-flag" transform={`translate(${r * 0.35},${-r - 4})`}>
                  <path d="M0 0V-38" className="flag-pole" />
                  <path d="M0 -38H24L18 -30L24 -22H0Z" className="flag-cloth" />
                </g>
              )}
              {canGo && (
                <foreignObject x={-r - 8} y={-r - 8} width={(r + 8) * 2} height={(r + 8) * 2}>
                  <button
                    type="button"
                    className="node-hit"
                    aria-pressed={isSel}
                    aria-label={`${nodeLabel[n.type]}, floor ${n.floor}: ${blurb(n.type)} Then: ${leadsTo(n)}.`}
                    onClick={() => (isSel ? march(n.id) : setSel(n.id))}
                  />
                </foreignObject>
              )}
            </g>
          );
        })}
      </svg>
      <div className="plate map-dock" aria-live="polite">
        {pickedNode ? (
          <>
            <img src={assetUrl('node', pickedNode.type)} width={72} height={72} alt="" />
            <div className="map-dock-text">
              <span className="dim small">Floor {pickedNode.floor}</span>
              <b className="map-dock-name">{nodeLabel[pickedNode.type]}</b>
              <span>{blurb(pickedNode.type)}</span>
              <span className="dim small">
                Then: <span className="map-dock-then">{leadsTo(pickedNode)}</span>
              </span>
            </div>
            <button type="button" className="btn primary" onClick={() => march(pickedNode.id)}>
              March <kbd>Enter</kbd>
            </button>
            <button type="button" className="btn" onClick={() => setSel(null)}>
              Cancel <kbd>Esc</kbd>
            </button>
          </>
        ) : (
          <p className="map-dock-hint">
            {reachable.length === 1 ? 'Pick the ' : 'Pick one of the '}
            <b>
              {reachable.length === 1 ? 'gold-ringed place' : `${reachable.length} gold-ringed places`}
            </b>{' '}
            on floor {nextFloor} to see what it holds.
          </p>
        )}
      </div>
    </div>
  );
}
