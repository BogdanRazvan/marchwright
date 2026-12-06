import type { CSSProperties } from 'react';
import { choices, scoutBlocked, scoutsLeft, siteDepth, siteFog, SITE_ROWS, type MapNode } from '../../core';
import { nodeLabel, scoutLine, sitePrize } from '../format';
import { roadPath, type Pt } from '../mapRoads';
import { useGame } from '../store';
import { HerePennant, MapRoad, PaperPlace, PlaceChips } from './MapScreen';
import '../site.css';

const COL_W = 150;
const ROW_H = 110;
/** Room above the top row for the pennant that marks where you stand. */
const TOP = 88;
const PAD = 56;
const R = 28;

/**
 * Inside an excursion site (spec 0071, option H "Fog and scouts"): the site's small map in the act map's
 * ink style, the way in on the left and the lord on the right. Only one depth past where you stand shows
 * its kinds, one more per scout; deeper places are `?` seals with their roads still drawn. Beside the map:
 * the scouts, the places you can march to with what they give and where they lead, and Turn back.
 */
export function SiteView() {
  const { ctx, run, dispatch } = useGame();
  const site = run?.site;
  const def = site ? run.map.sites?.[site.gate] : undefined;
  if (!run || !site || !def) return null;
  const sites = ctx.content.db.acts[run.act]?.map.sites;
  const theme = sites?.themes.find((t) => t.id === def.theme);
  const places = Object.values(run.map.nodes).filter((n) => n.site?.gate === site.gate);
  const fog = siteFog(run);
  const depth = siteDepth(run);
  const open = new Set(choices(run));
  const walked = new Set(site.path);
  const current = site.path[site.path.length - 1];
  const shows = (n: MapNode): boolean => (n.site?.depth ?? 0) <= fog;
  const kind = (n: MapNode): string => (shows(n) ? (nodeLabel[n.type] ?? n.type) : 'Unscouted');
  const lord = (n: MapNode): boolean => n.id === def.last;

  const w = PAD * 2 + COL_W * def.depth;
  const h = TOP + PAD + ROW_H * (SITE_ROWS - 1);
  const at = (n: MapNode | 'in'): Pt =>
    n === 'in'
      ? { x: PAD, y: TOP + ROW_H * ((SITE_ROWS - 1) / 2) }
      : {
          x: PAD + COL_W * (n.site?.depth ?? 0),
          y: TOP + ROW_H * n.col + (((n.col * 5 + (n.site?.depth ?? 0) * 3) % 3) - 1) * 5,
        };
  const roads = [
    ...def.first.map((id) => ({ from: 'in', to: id })),
    ...places.flatMap((n) => n.next.map((c) => ({ from: n.id, to: c }))),
  ];
  const roadClass = (from: string, to: string): string => {
    const fromWalked = from === 'in' || walked.has(from);
    if (fromWalked && walked.has(to)) return 'walked';
    if (from === (current ?? 'in') && open.has(to)) return 'open';
    return 'ahead';
  };
  const scoutWhy = scoutBlocked(ctx, run);
  const left = scoutsLeft(ctx, run);
  const done = open.size === 0;
  const march = (id: string): void => {
    dispatch({ type: 'chooseNode', node: id });
  };

  return (
    <section className="site-view" aria-label={`${def.name}, a ${theme?.name ?? def.theme}`}>
      <header className="site-head">
        <h2>{def.name}</h2>
        <span className="site-sub">
          {theme?.name} · {depth === 0 ? 'At the way in' : `Depth ${depth} of ${def.depth}`}
        </span>
      </header>
      <svg
        className="site-map map-road"
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        role="group"
        aria-label={`${def.name}: ${def.depth} depths, the lord at the end`}
      >
        {roads.map((r) => {
          const a = r.from === 'in' ? at('in') : at(run.map.nodes[r.from] as MapNode);
          const b = at(run.map.nodes[r.to] as MapNode);
          return (
            <MapRoad
              key={`${r.from}>${r.to}`}
              d={roadPath(a, b)}
              className={`map-edge ${roadClass(r.from, r.to)}`}
            />
          );
        })}
        <g transform={`translate(${at('in').x},${at('in').y})`} className={`map-node excursion done`}>
          <PaperPlace id={`in-${site.gate}`} type="excursion" r={R} raised />
          <text className="site-tag" y={R + 22}>
            Way in
          </text>
          {current === undefined && <Here />}
        </g>
        {places.map((n) => {
          const p = at(n);
          const canGo = open.has(n.id);
          const seen = shows(n);
          return (
            <g
              key={n.id}
              transform={`translate(${p.x},${p.y})`}
              className={`map-node ${seen ? n.type : 'fogged'} ${canGo ? 'open' : ''} ${walked.has(n.id) ? 'done' : ''}`}
            >
              {seen ? (
                <PaperPlace
                  id={n.id}
                  type={n.type}
                  r={lord(n) ? R + 6 : R}
                  raised={canGo || walked.has(n.id)}
                />
              ) : (
                <FogSeal r={lord(n) ? R + 6 : R} />
              )}
              {lord(n) && (
                <text className="site-tag" y={R + 28}>
                  Lord
                </text>
              )}
              {n.id === current && <Here />}
              {canGo && (
                <foreignObject x={-R - 8} y={-R - 8} width={(R + 8) * 2} height={(R + 8) * 2}>
                  <button
                    type="button"
                    className="node-hit"
                    aria-label={`${lord(n) ? 'Lord, ' : ''}${kind(n)}, depth ${n.site?.depth}: ${scoutLine(n.type, ctx.config)}`}
                    onClick={() => march(n.id)}
                  />
                </foreignObject>
              )}
            </g>
          );
        })}
      </svg>
      <aside className="site-side">
        <div className="site-scouts">
          <button
            type="button"
            className="btn"
            disabled={scoutWhy !== null}
            onClick={() => dispatch({ type: 'scoutSite' })}
          >
            Send a scout
          </button>
          <span>
            {left} {left === 1 ? 'scout' : 'scouts'} left
            {scoutWhy && left > 0 ? ` · ${scoutWhy}` : ''}
          </span>
        </div>
        {done ? (
          <p className="site-note">The lord is beaten. Nothing more waits here.</p>
        ) : (
          <ul className="site-choices" aria-label="Places you can march to">
            {[...open].map((id) => {
              const n = run.map.nodes[id] as MapNode;
              const leads = n.next.map((c) => run.map.nodes[c]).filter((c): c is MapNode => !!c);
              return (
                <li key={id}>
                  <button type="button" className="site-choice" onClick={() => march(id)}>
                    <b>
                      {lord(n) ? 'Lord: ' : ''}
                      {kind(n)}
                    </b>
                    <PlaceChips type={n.type} />
                    <span className="site-leads">
                      {leads.length
                        ? `Leads to: ${leads.map((c) => (lord(c) ? `Lord (${kind(c)})` : kind(c))).join(', ')}`
                        : `The end. ${sitePrize(sites)}`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <button
          type="button"
          className={`btn ${done ? 'primary' : ''}`}
          onClick={() => dispatch({ type: 'leaveSite' })}
        >
          {done ? 'Back to the march' : 'Turn back'}
        </button>
        {!done && <p className="site-note">Turning back keeps what you found; the gate closes behind you.</p>}
      </aside>
    </section>
  );
}

/** Where you stand inside the site: the act map's pennant, named for screen readers. */
function Here() {
  return (
    <g>
      <title>You are here</title>
      <HerePennant r={R} />
    </g>
  );
}

/** A place not scouted yet: a plain seal with a `?`, its kind hidden. */
function FogSeal({ r }: { r: number }) {
  return (
    <g className="site-fog" style={{ '--r': `${r}px` } as CSSProperties}>
      <title>Unscouted</title>
      <circle r={r * 0.84} />
      <text y={r * 0.3}>?</text>
    </g>
  );
}
