import { useLayoutEffect, useRef, useState } from 'react';
import {
  availableNodes,
  givesUp,
  hoardGold,
  tollBlocked,
  tollTo,
  type MapNode,
  type RunState,
  type Scouted,
  type Toll,
} from '../../core';
import { ItemIcon, UnitPortrait } from '../components/info';
import { assetUrl, nodeGlyphUrl } from '../../assets/manifest';
import { nodeColors } from '../theme';
import { givesUpLine, nodeBlurb, nodeLabel, prizeLabel, stars, tollLabel } from '../format';
import { WarbandNotes } from '../components/WarbandNotes';
import '../places.css';
import { useGame } from '../store';

/** The map's drawing box before it is measured (the window below the top bar). */
const W0 = 1920;
const H0 = 1020;
const PAD_X = 80;
const PAD_Y = 92;

/**
 * The act map (spec 0058): the act runs left to right and fills the whole window under the top bar.
 * Pointing at an open place shows a card beside it with what it holds; clicking it (or Enter) marches
 * there at once (2026-12-05). Spec 0059 adds toll marks on roads and the places a pick gives up, faded.
 * Spec 0060 lays the act out as three themed lanes with side branches; the card names both.
 * Spec 0061 draws it as a war table: places are wax seals pinned to the map, roads are strings.
 */
export function MapScreen() {
  const { ctx, run, dispatch } = useGame();
  // The open place under the pointer (or keyboard focus): its card shows what it holds.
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
  // Every place still reachable from where you stand: its strings are drawn darker (spec 0061).
  const reach = new Set<string>();
  for (const stack = [...reachable]; stack.length > 0; ) {
    const id = stack.pop() as string;
    if (reach.has(id)) continue;
    reach.add(id);
    stack.push(...(map.nodes[id]?.next ?? []));
  }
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
  const pickedAt = pickedNode ? pos(pickedNode) : null;
  const nextFloor = Math.min(first + floorNow, first + map.floors - 1);
  // What the pick gives up within the next 6 floors (spec 0059): faded on the map, listed in the dock.
  const lost = picked ? givesUp(map, current ?? null, picked) : null;
  const faded = new Set(lost?.nodes ?? []);
  const toll = picked ? tollTo(run, picked) : null;
  const why = picked ? blockedWhy(picked) : null;
  const loseLine = lost ? givesUpLine(lost) : null;
  // Spec 0060: the picked place's lane theme, its branch flavour, and a hoard's prize.
  const lanesDef = ctx.content.db.acts[run.act]?.map.lanes;
  const laneTheme =
    pickedNode?.lane !== undefined
      ? lanesDef?.themes.find((t) => t.id === map.lanes[pickedNode.lane as number])
      : undefined;
  const flavour = pickedNode?.branch ? lanesDef?.flavours[pickedNode.branch.flavour] : undefined;
  const prize = pickedNode?.prize
    ? prizeLabel(pickedNode.prize, hoardGold(ctx, run, pickedNode.floor))
    : null;

  return (
    <div className="map-screen">
      <svg ref={road} className="map-road" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Act map">
        <SurveyGrid w={W} h={H} />
        {nodes.flatMap((n) =>
          n.next.map((c) => {
            const child = map.nodes[c];
            if (!child) return null;
            const a = pos(n);
            const b = pos(child);
            const walked = visited.has(n.id) && visited.has(c);
            const live = n.id === current && open.has(c);
            const gone = faded.has(c);
            const ahead = !walked && !live && (n.id === current || reach.has(n.id)) && reach.has(c);
            return (
              <MapString
                key={`${n.id}-${c}`}
                a={a}
                b={b}
                className={`map-edge ${walked ? 'walked' : live ? 'open' : ahead ? 'ahead' : ''} ${gone ? 'lost' : ''}`}
                taut={walked}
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
              <WaxSeal id={n.id} type={n.type} r={r} />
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
                    aria-label={`${nodeLabel[n.type]}, floor ${n.floor}: ${blurb(n.type)}${
                      tollTo(run, n.id) ? ` Toll: ${tollLabel(tollTo(run, n.id) as Toll)}.` : ''
                    } Then: ${leadsTo(n)}.`}
                    aria-disabled={blockedWhy(n.id) !== null}
                    onPointerEnter={() => setSel(n.id)}
                    onPointerLeave={() => setSel((was) => (was === n.id ? null : was))}
                    onFocus={() => setSel(n.id)}
                    onBlur={() => setSel((was) => (was === n.id ? null : was))}
                    onClick={() => march(n.id)}
                  />
                </foreignObject>
              )}
            </g>
          );
        })}
      </svg>
      {pickedNode && pickedAt && (
        <div
          className="plate map-card"
          role="status"
          style={{
            top: Math.min(Math.max(pickedAt.y, 150), H - 150),
            ...(pickedAt.x > W * 0.6 ? { right: W - pickedAt.x + 56 } : { left: pickedAt.x + 56 }),
          }}
        >
          <div className="map-card-head">
            <img src={assetUrl('node', pickedNode.type)} width={56} height={56} alt="" />
            <div>
              <span className="dim small">Floor {pickedNode.floor}</span>
              <b className="map-dock-name">{nodeLabel[pickedNode.type]}</b>
            </div>
          </div>
          <div className="map-dock-text">
            <span>{blurb(pickedNode.type)}</span>
            {prize && (
              <span>
                Prize: <b>{prize}</b>
              </span>
            )}
            {laneTheme && (
              <span className="map-card-lane dim small">
                <b>{laneTheme.name}</b>: {laneTheme.blurb}
                {flavour ? (
                  <>
                    {' · '}
                    <b>{flavour.name}</b>: {flavour.blurb}
                  </>
                ) : null}
              </span>
            )}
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
            {why ? (
              <span className="choice-why">{why}</span>
            ) : (
              <span className="map-card-go">Click to march</span>
            )}
          </div>
        </div>
      )}
      <div className="map-hint">
        {!pickedNode && (
          <p className="map-dock-hint">
            Click one of the <b>gold-ringed places</b> on floor {nextFloor} to march there.
          </p>
        )}
        <WarbandNotes />
      </div>
    </div>
  );
}

/** Faint survey lines under the map, like a war table's chart (spec 0061). */
function SurveyGrid({ w, h }: { w: number; h: number }) {
  const step = 80;
  const xs = Array.from({ length: Math.floor(w / step) }, (_, i) => step / 2 + i * step);
  const ys = Array.from({ length: Math.floor(h / step) }, (_, i) => step / 2 + i * step);
  return (
    <path
      className="map-grid"
      d={[...xs.map((x) => `M${x} 0V${h}`), ...ys.map((y) => `M0 ${y}H${w}`)].join('')}
    />
  );
}

/** A road as a string between two pins: it sags a little, unless walked (pulled taut). */
function MapString({
  a,
  b,
  className,
  taut,
}: {
  a: { x: number; y: number };
  b: { x: number; y: number };
  className: string;
  taut: boolean;
}) {
  const sag = taut ? 2 : 12;
  const d = (dx: number, dy: number): string =>
    `M${a.x + dx} ${a.y + dy}Q${(a.x + b.x) / 2 + dx} ${(a.y + b.y) / 2 + sag + dy} ${b.x + dx} ${b.y + dy}`;
  return (
    <g className={className}>
      <path className="string-shadow" d={d(3, 5)} />
      <path className="string" d={d(0, 0)} />
    </g>
  );
}

/** The seal's rim: a circle with a gentle wobble, the same for a place on every load. */
function sealPath(id: string, r: number): string {
  const seed = [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 997, 7);
  const pts = Array.from({ length: 25 }, (_, i) => {
    const t = (i / 24) * Math.PI * 2;
    const k = r * (1 + 0.07 * Math.sin(t * 5 + seed) + 0.042 * Math.sin(t * 3 - seed * 2));
    return `${i ? 'L' : 'M'}${(k * Math.cos(t)).toFixed(1)} ${(k * Math.sin(t)).toFixed(1)}`;
  });
  return `${pts.join('')}Z`;
}

/** A place as a wax seal in its kind's colour, the glyph pressed in, a brass pin on top (spec 0061). */
function WaxSeal({ id, type, r }: { id: string; type: string; r: number }) {
  const g = r * 0.62;
  return (
    <g className="seal">
      <path className="seal-wax" d={sealPath(id, r)} style={{ fill: nodeColors[type] ?? '#b3a688' }} />
      <circle className="seal-press" r={r * 0.72} />
      <image href={nodeGlyphUrl(type)} x={-g} y={-g} width={g * 2} height={g * 2} />
      <circle className="seal-pin" cy={-r + 4} r={r * 0.15} />
    </g>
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
