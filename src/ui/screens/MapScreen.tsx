import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  availableNodes,
  givesUp,
  tollBlocked,
  tollTo,
  type MapNode,
  type RunState,
  type Scouted,
  type Toll,
} from '../../core';
import { ItemIcon, UnitPortrait } from '../components/info';
import { assetUrl } from '../../assets/manifest';
import { givesUpLine, nodeBlurb, nodeLabel, stars, tollLabel } from '../format';
import { WarbandNotes } from '../components/WarbandNotes';
import '../places.css';
import { useGame } from '../store';

/** The map's drawing box before it is measured (the stage below the top bar, less the dock). */
const W0 = 1872;
const H0 = 800;
const PAD_X = 80;
const PAD_Y = 92;

/**
 * The act map (spec 0058): the act runs left to right and fills the screen. Clicking an open place
 * selects it; the bottom dock says what it holds, and March (or Enter) moves there. Spec 0059 adds the
 * ravine band, plank bridges, toll marks on roads, and the places a pick gives up, faded.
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

  const blockedWhy = (id: string): string | null => (run ? tollBlocked(run, id) : null);
  const march = (id: string): void => {
    if (blockedWhy(id)) return;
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
    ctx.config.run.loss.boss === 'endRun' ? 'Losing ends the run.' : 'Losing costs health; you can retry.';
  const blurb = (type: string): string =>
    type === 'boss' ? `${nodeBlurb.boss?.split('.')[0]}. ${bossLoss}` : (nodeBlurb[type] ?? '');
  const leadsTo = (n: MapNode): string => {
    const names = [...new Set(n.next.map((c) => nodeLabel[map.nodes[c]?.type ?? ''] ?? ''))].filter(Boolean);
    return names.length ? names.join(' or ') : 'The end of the act';
  };
  const pickedNode = picked ? map.nodes[picked] : undefined;
  const nextFloor = Math.min(first + floorNow, first + map.floors - 1);
  // What the pick gives up within the next 6 floors (spec 0059): faded on the map, listed in the dock.
  const lost = picked ? givesUp(map, current ?? null, picked) : null;
  const faded = new Set(lost?.nodes ?? []);
  const toll = picked ? tollTo(run, picked) : null;
  const why = picked ? blockedWhy(picked) : null;
  const loseLine = lost ? givesUpLine(lost) : null;
  const ravine = map.ravine;
  const midY = PAD_Y + ((map.columns - 1) / 2) * rowH;

  return (
    <div className="map-screen">
      <svg ref={road} className="map-road" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Act map">
        {ravine && (
          <rect
            className="map-ravine"
            x={PAD_X + (ravine.from - first - 0.5) * colW}
            y={midY - rowH * 0.62}
            width={(ravine.to - ravine.from + 1) * colW}
            height={rowH * 1.24}
            rx={rowH * 0.5}
          >
            <title>A ravine: its two sides meet only beyond it</title>
          </rect>
        )}
        {nodes.flatMap((n) =>
          n.next.map((c) => {
            const child = map.nodes[c];
            if (!child) return null;
            const a = pos(n);
            const b = pos(child);
            const walked = visited.has(n.id) && visited.has(c);
            const live = n.id === current && open.has(c);
            const bridge = n.bridges?.includes(c) ?? false;
            const gone = faded.has(c);
            return (
              <line
                key={`${n.id}-${c}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={`map-edge ${walked ? 'walked' : live ? 'open' : ''} ${bridge ? 'bridge' : ''} ${gone ? 'lost' : ''}`}
              />
            );
          }),
        )}
        {nodes.flatMap((n) =>
          Object.entries(n.tolls ?? {}).map(([c, t]) => {
            const child = map.nodes[c];
            if (!child) return null;
            const a = pos(n);
            const b = pos(child);
            return <TollMark key={`toll-${n.id}-${c}`} x={(a.x + b.x) / 2} y={(a.y + b.y) / 2} toll={t} />;
          }),
        )}
        {nodes.map((n) => {
          const p = pos(n);
          const r = n.type === 'boss' ? 46 : 30;
          const canGo = open.has(n.id);
          const done = visited.has(n.id);
          const past = !canGo && !done && n.floor - first + 1 <= floorNow;
          const isSel = picked === n.id;
          const gone = faded.has(n.id);
          return (
            <g
              key={n.id}
              transform={`translate(${p.x},${p.y})`}
              className={`map-node ${n.type} ${canGo ? 'open' : ''} ${done ? 'done' : ''} ${past ? 'past' : ''} ${isSel ? 'sel' : ''} ${gone ? 'lost' : ''}`}
            >
              {canGo && <circle r={r + 6} className="node-ring" />}
              <image href={assetUrl('node', n.type)} x={-r} y={-r} width={r * 2} height={r * 2} />
              {n.mark?.kind === 'camp' && <CampMark r={r} />}
              {n.mark?.kind === 'bounty' && <SealMark r={r} held={run.bounty?.target === n.id} />}
              {n.mark?.kind === 'caravan' && <CartMark r={r} held={run.caravan?.shop === n.id} />}
              {run.scouted[n.id] && <SeenMark r={r} />}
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
                    aria-label={`${nodeLabel[n.type]}, floor ${n.floor}: ${blurb(n.type)}${
                      tollTo(run, n.id) ? ` Toll: ${tollLabel(tollTo(run, n.id) as Toll)}.` : ''
                    } Then: ${leadsTo(n)}.`}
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
              {toll && (
                <span className={`map-dock-toll ${toll.kind}`}>
                  Toll: <b>{tollLabel(toll)}</b>
                </span>
              )}
              {run.scouted[pickedNode.id] && (
                <ScoutedLine seen={run.scouted[pickedNode.id] as Scouted} run={run} />
              )}
              {loseLine && (
                <span className="map-dock-lose">
                  Gives up: <span>{loseLine}</span>
                </span>
              )}
            </div>
            <button
              type="button"
              className="btn primary"
              disabled={why !== null}
              title={why ?? undefined}
              onClick={() => march(pickedNode.id)}
            >
              March <kbd>Enter</kbd>
            </button>
            {why && <span className="choice-why">{why}</span>}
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
        {!pickedNode && <WarbandNotes />}
      </div>
    </div>
  );
}

/** A quest camp (spec 0059 step 3): a small tent on the place's shoulder, where the unit away comes back. */
function CampMark({ r }: { r: number }) {
  return (
    <g className="map-mark camp" transform={`translate(${-r * 0.75},${-r * 0.8})`}>
      <title>Your quest camp: the unit away comes back here</title>
      <path d="M-13 9L0 -11L13 9Z" />
      <path d="M-3 9L0 1L3 9Z" />
    </g>
  );
}

/** A bounty's target (spec 0059 step 4): a red wax seal; it glows while the bounty is yours. */
function SealMark({ r, held }: { r: number; held: boolean }) {
  return (
    <g className={`map-mark bounty ${held ? 'held' : ''}`} transform={`translate(${r * 0.75},${-r * 0.8})`}>
      <title>{held ? 'Your bounty: beat this elite' : 'A bounty notice names this elite'}</title>
      <circle r={10} />
      <path d="M-4 -3L0 4L4 -3" />
    </g>
  );
}

/** The caravan's shop (spec 0059 step 4): a small cart; it glows while you carry the cart. */
function CartMark({ r, held }: { r: number; held: boolean }) {
  return (
    <g className={`map-mark caravan ${held ? 'held' : ''}`} transform={`translate(${r * 0.75},${-r * 0.8})`}>
      <title>{held ? 'Your cart is bound for this shop' : 'A caravan’s cart is bound for this shop'}</title>
      <rect x={-12} y={-9} width={24} height={11} rx={2} />
      <circle cx={-6} cy={5} r={4} />
      <circle cx={6} cy={5} r={4} />
    </g>
  );
}

/** A place a watchtower saw (spec 0059 step 4): a small eye under it. */
function SeenMark({ r }: { r: number }) {
  return (
    <g className="map-mark seen" transform={`translate(0,${r + 2})`}>
      <title>Seen from a watchtower: pick it to see what waits there</title>
      <path d="M-11 0Q0 -9 11 0Q0 9 -11 0Z" />
      <circle r={3} />
    </g>
  );
}

/** What a watchtower saw at the picked place (spec 0059 step 4): the line up, or the offer. */
function ScoutedLine({ seen, run }: { seen: Scouted; run: RunState }) {
  const { ctx } = useGame();
  const db = ctx.content.db;
  const portrait = (def: string, items: readonly string[], key: number, note?: string) => (
    <span key={key} className="seen-unit" title={db.units[def]?.name}>
      <UnitPortrait def={def} size={40} animate={false} />
      <span>
        {stars(db.units[def]?.stars ?? 1)}
        {note ? ` ${note}` : ''}
      </span>
      {items.length > 0 && (
        <span className="seen-items">
          {items.map((it, i) => (
            <ItemIcon key={i} id={it} size={16} />
          ))}
        </span>
      )}
    </span>
  );
  if (seen.kind === 'enemy')
    return (
      <span className="map-dock-seen">Seen: {seen.team.map((u, i) => portrait(u.def, u.items, i))}</span>
    );
  const r = seen.rolled;
  if (r.kind === 'prisoner')
    return (
      <span className="map-dock-seen">
        Seen: caged {portrait(r.unit, [], 0)} guarded by {db.traits[r.guards]?.name ?? r.guards}
      </span>
    );
  if (r.kind === 'band')
    return (
      <span className="map-dock-seen">
        Seen: {db.bands[r.band]?.name}{' '}
        {r.members.map((m, i) => portrait(m.def, m.items, i, i === r.champion ? 'Champion' : undefined))}
        offers {portrait(r.offer, [], r.members.length)}
      </span>
    );
  if (r.kind === 'quests')
    return (
      <span className="map-dock-seen">
        Seen:{' '}
        {r.quests.length
          ? r.quests.map((q) => db.quests[q]?.name ?? q).join(', ')
          : run.away
            ? 'no errands while your unit is away'
            : 'no errands posted'}
      </span>
    );
  return null;
}

/** A toll on a road (spec 0059): a coin with its price, or a heart for a health toll. */
function TollMark({ x, y, toll }: { x: number; y: number; toll: Toll }) {
  return (
    <g className={`map-toll ${toll.kind}`} transform={`translate(${x},${y})`}>
      <title>{`Toll: ${tollLabel(toll)}`}</title>
      {toll.kind === 'gold' ? (
        <circle r={10} className="toll-coin" />
      ) : (
        <path d="M0 9L-9 0A5 5 0 0 1 0 -6A5 5 0 0 1 9 0Z" className="toll-heart" />
      )}
      <text y={toll.kind === 'gold' ? 4 : 2} textAnchor="middle" className="toll-num">
        {toll.amount}
      </text>
    </g>
  );
}
