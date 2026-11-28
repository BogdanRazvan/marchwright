import { useEffect, useRef } from 'react';
import { availableNodes, boardTraits, type MapNode } from '../../core';
import { assetUrl } from '../../assets/manifest';
import { TraitPanel, UnitPortrait, UnitTooltip } from '../components/info';
import { Tip } from '../components/Tip';
import { nodeBlurb, nodeLabel } from '../format';
import { useGame } from '../store';

const COL_W = 140;
const ROW_H = 124;
const PAD_X = 130;
const PAD_Y = 100;

/** The act map: SVG, scrollable, whole map visible; only connected nodes are selectable. */
export function MapScreen() {
  const { ctx, run, dispatch, setOverlay } = useGame();
  const scroller = useRef<HTMLDivElement>(null);
  const floorNow = run ? run.path.length : 0;

  useEffect(() => {
    const el = scroller.current;
    if (!el || !run) return;
    // Keep the next floor in view; floor 1 is at the bottom.
    const y = PAD_Y + (run.map.floors - (floorNow + 1)) * ROW_H;
    el.scrollTo({ top: Math.max(0, y - el.clientHeight / 2), behavior: 'smooth' });
  }, [floorNow, run]);

  if (!run) return null;
  const map = run.map;
  // Rows are laid out by the act's own floor; labels show the run floor (act 2 starts at 16).
  const first = map.firstFloor ?? 1;
  const width = PAD_X * 2 + (map.columns - 1) * COL_W;
  const height = PAD_Y * 2 + (map.floors - 1) * ROW_H;
  const pos = (n: MapNode) => ({
    x: n.type === 'boss' ? width / 2 : PAD_X + n.col * COL_W + (((n.floor * 7 + n.col * 3) % 5) - 2) * 6,
    y: PAD_Y + (map.floors - (n.floor - first + 1)) * ROW_H,
  });
  const reachable = new Set(availableNodes(map, run.path));
  const visited = new Set(run.path);
  const current = run.path[run.path.length - 1];
  const nodes = Object.values(map.nodes);
  const bossLoss =
    ctx.config.run.loss.boss === 'endRun' ? 'Losing ends the run.' : 'Losing costs a life; you can retry.';

  const boardUnits = run.units.filter((u) => u.slot.kind === 'board');
  const traits = boardTraits(ctx, run);

  return (
    <div className="map-screen">
      <aside className="map-side left">
        <div className="plate map-key">
          <div className="panel-title">The road ahead</div>
          <p className="dim small">Pick one of the glowing nodes. Scroll to see the whole act.</p>
          <ul className="legend">
            {Object.keys(nodeLabel).map((t) => (
              <li key={t} className="legend-item">
                <img src={assetUrl('node', t)} width={36} height={36} alt="" />
                <span>
                  <b>{nodeLabel[t]}</b>
                  <span className="legend-blurb">
                    {t === 'boss' ? `The act boss. ${bossLoss}` : nodeBlurb[t]}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="map-frame">
        <div className="map-scroll" ref={scroller}>
          <svg width={width} height={height} className="map-svg">
            {Array.from({ length: map.floors }, (_, i) => {
              const y = PAD_Y + (map.floors - 1 - i) * ROW_H;
              return (
                <g key={i} className={`floor-row ${i + 1 === floorNow + 1 ? 'next' : ''}`}>
                  <line x1={70} x2={width - 30} y1={y} y2={y} className="floor-rule" />
                  <text x={44} y={y + 7} className="floor-label" textAnchor="middle">
                    {first + i}
                  </text>
                </g>
              );
            })}
            {nodes.flatMap((n) =>
              n.next.map((c) => {
                const child = map.nodes[c];
                if (!child) return null;
                const a = pos(n);
                const b = pos(child);
                const walked = visited.has(n.id) && visited.has(c);
                const open = n.id === current && reachable.has(c);
                return (
                  <line
                    key={`${n.id}-${c}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    className={`map-edge ${walked ? 'walked' : open ? 'open' : ''}`}
                  />
                );
              }),
            )}
            {nodes.map((n) => {
              const p = pos(n);
              const r = n.type === 'boss' ? 50 : 32;
              const canGo = reachable.has(n.id);
              const done = visited.has(n.id);
              const past = !canGo && !done && n.floor - first + 1 <= floorNow;
              return (
                <g
                  key={n.id}
                  transform={`translate(${p.x},${p.y})`}
                  className={`map-node ${n.type} ${canGo ? 'open' : ''} ${done ? 'done' : ''} ${past ? 'past' : ''}`}
                  onClick={() => canGo && dispatch({ type: 'chooseNode', node: n.id })}
                >
                  {canGo && <circle r={r + 10} className="node-halo" pointerEvents="none" />}
                  <g className="node-body">
                    <image
                      href={assetUrl('node', n.type)}
                      x={-r}
                      y={-r}
                      width={r * 2}
                      height={r * 2}
                      pointerEvents="none"
                    />
                    {canGo && <circle r={r + 3} className="node-ring" pointerEvents="none" />}
                  </g>
                  {done && <circle r={r + 5} className="node-visited" pointerEvents="none" />}
                  {n.id === current && (
                    <g
                      className="here-flag"
                      transform={`translate(${r * 0.35},${-r - 4})`}
                      pointerEvents="none"
                    >
                      <path d="M0 0V-38" className="flag-pole" />
                      <path d="M0 -38H24L18 -30L24 -22H0Z" className="flag-cloth" />
                    </g>
                  )}
                  <foreignObject x={-r - 6} y={-r - 6} width={(r + 6) * 2} height={(r + 6) * 2}>
                    <Tip
                      content={
                        <div className="tt">
                          <div className="tt-title">{nodeLabel[n.type]}</div>
                          <div>
                            {n.type === 'boss'
                              ? `${nodeBlurb.boss?.split('.')[0]}. ${bossLoss}`
                              : nodeBlurb[n.type]}
                          </div>
                          <div className="dim small">Floor {n.floor}</div>
                        </div>
                      }
                    >
                      <div className="node-hit" style={{ width: (r + 6) * 2, height: (r + 6) * 2 }} />
                    </Tip>
                  </foreignObject>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
      <aside className="map-side right">
        <div className="plate map-warband">
          <div className="panel-title">Your line</div>
          <div className="mw-units">
            {boardUnits.length === 0 && <span className="dim small">No units on the board.</span>}
            {boardUnits.map((u) => (
              <Tip
                key={u.uid}
                content={<UnitTooltip def={u.def} items={u.items} bonus={u.bonus} traits={traits} />}
              >
                <UnitPortrait def={u.def} size={76} />
              </Tip>
            ))}
          </div>
          <button className="btn" onClick={() => setOverlay('warband')}>
            Manage warband <kbd>W</kbd>
          </button>
        </div>
        <TraitPanel traits={traits} title="Synergies" side="player" />
      </aside>
    </div>
  );
}
