import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  actNodes,
  choices,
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
import { NODE_ICON_SIZE, nodeIcons } from '../nodeIcons';
import { nodeColors } from '../theme';
import {
  nodeLabel,
  placeGains,
  placeRisks,
  prizeLabel,
  scoutLine,
  sitePrize,
  stars,
  tollLabel,
} from '../format';
import { SiteView } from './SiteView';
import { WarbandNotes } from '../components/WarbandNotes';
import { ActFloor, PanelButtons, RunStats } from '../components/TopBar';
import { roadPath, type Pt } from '../mapRoads';
import { drawScenery } from '../mapScenery';
import { H0, placeAt, rememberMapBox, sceneryInput, W0 } from '../mapLand';
import { pennantFold, pennantFrames, pennantPath } from '../pennant';
import '../places.css';
import '../scenery.css';
import '../legend.css';
import { useGame } from '../store';

/**
 * The act map (spec 0058): the act runs left to right and fills the whole window under the top bar.
 * Pointing at an open place shows a card beside it with what it holds; clicking it (or Enter) marches
 * there at once (2026-12-05). Spec 0059 adds toll marks on roads and the places a pick gives up, faded.
 * Spec 0060 lays the act out as three themed lanes with side branches; the card names both.
 * Spec 0061 draws it as a war table: places are wax seals pinned to the map.
 * Spec 0062 inks it: places ahead are stamps, roads are roads with bridges where they cross, a legend
 * names the kinds of place, and the run's status sits in the margins instead of a top bar. Where you
 * stand is a waving pennant on the seal's pin, circled by hand in red ink.
 * Spec 0064: pointing at any place shows the scout's report on it, and the legend's kinds explain
 * themselves on hover and light every place of their kind on click.
 */
export function MapScreen() {
  const { ctx, run, dispatch } = useGame();
  // The place under the pointer (or keyboard focus): its card shows the scout's report (spec 0064).
  const [sel, setSel] = useState<string | null>(null);
  // The legend kind lit on the map, and the legend kind whose tooltip shows (spec 0064).
  const [hl, setHl] = useState<string | null>(null);
  const [tip, setTip] = useState<{ kind: string; left: number; bottom: number } | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  // Esc first clears a lit kind or an open card; only then does it reach the game menu.
  const busy = hl !== null || tip !== null || sel !== null;
  useEffect(() => {
    if (!busy) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      setSel(null);
      setHl(null);
      setTip(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [busy]);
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
  const map0 = run?.map;
  const pos = (n: MapNode): Pt => placeAt(n, map0, W, H);
  // Every road once; one that crosses from one lane to another does so on a bridge (spec 0062).
  const roads = map0
    ? actNodes(map0).flatMap((n) =>
        n.next.flatMap((c) => {
          const child = map0.nodes[c];
          if (!child) return [];
          return [{ id: `${n.id}>${c}`, from: n.id, to: c, a: pos(n), b: pos(child) }];
        }),
      )
    : [];
  // Spec 0071: taken gates are left out; inside a site the site view has its own choices.
  const reachable = run && !run.site ? choices(run) : [];
  // The land under the map (spec 0067): the run's season, one of its versions per act, drawn once.
  const seed = run?.seed;
  const act = run?.act;
  const scene = useMemo(() => {
    if (!map0 || seed === undefined || act === undefined) return null;
    // The fight reads this same land around its place (spec 0072): it needs the box it was drawn in.
    rememberMapBox(W, H);
    return drawScenery(sceneryInput(map0, seed, act, W, H));
  }, [map0, seed, act, W, H]);
  const landStyle = { '--w': `${W}px`, '--h': `${H}px` } as CSSProperties;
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
  const open = new Set(reachable);
  const visited = new Set(run.path);
  const current = run.path[run.path.length - 1];
  // Every place still reachable from where you stand: its strings are drawn darker (spec 0061).
  const reach = new Set<string>();
  for (const stack = [...reachable]; stack.length > 0;) {
    const id = stack.pop() as string;
    if (reach.has(id)) continue;
    reach.add(id);
    stack.push(...(map.nodes[id]?.next ?? []));
  }
  const nodes = actNodes(map);
  const taken = new Set(run.takenGates);
  const roadState = (from: string, to: string): string => {
    // The spur into a gate you took counts as walked (spec 0071).
    const walked = visited.has(from) && (visited.has(to) || taken.has(to));
    const live = from === current && open.has(to);
    const ahead = !walked && !live && (from === current || reach.has(from)) && reach.has(to);
    return `${walked ? 'walked' : live ? 'open' : ahead ? 'ahead' : ''} ${faded.has(to) ? 'lost' : ''}`;
  };
  // The kinds of place on this map, in the legend's order (spec 0062).
  const kinds = LEGEND_ORDER.filter((t) => nodes.some((n) => n.type === t));
  const say = (type: string): string => scoutLine(type, ctx.config);
  const nextFloor = Math.min(first + floorNow, first + map.floors - 1);
  // What the pick gives up within the next 6 floors (spec 0059): faded on the map.
  const lost = picked ? givesUp(map, current ?? null, picked) : null;
  const faded = new Set(lost?.nodes ?? []);
  // The place the scout reports on: any place under the pointer but the ones behind you (spec 0064).
  const curFloor = (current ? map.nodes[current]?.floor : undefined) ?? first - 1;
  const isPast = (n: MapNode): boolean =>
    !open.has(n.id) && !visited.has(n.id) && n.floor - first + 1 <= floorNow;
  const shownNode = sel && map.nodes[sel] && !isPast(map.nodes[sel]) ? map.nodes[sel] : undefined;
  const shownAt = shownNode ? pos(shownNode) : null;
  const statusOf = (n: MapNode): string => {
    if (n.id === current) return 'You are here';
    if (taken.has(n.id)) return 'Taken: its gate is closed';
    if (open.has(n.id)) return 'You can march here now';
    if (visited.has(n.id)) return 'You marched through here';
    if (!reach.has(n.id)) return 'Out of reach from here';
    const d = n.floor - curFloor;
    return d === 1 ? 'Next floor' : `${d} floors ahead`;
  };
  const toll = shownNode && open.has(shownNode.id) ? tollTo(run, shownNode.id) : null;
  const why = shownNode && open.has(shownNode.id) ? blockedWhy(shownNode.id) : null;
  const prize = shownNode?.prize ? prizeLabel(shownNode.prize, hoardGold(ctx, run, shownNode.floor)) : null;
  const markLine = (n: MapNode): string | null =>
    n.mark?.kind === 'bounty'
      ? 'Your bounty names this elite.'
      : n.mark?.kind === 'caravan'
        ? 'Your cart is bound for this shop.'
        : n.mark?.kind === 'camp' && run.away
          ? 'Your quest camp: the unit away comes back here.'
          : null;
  const count = (t: string): number => nodes.filter((n) => n.type === t).length;
  // The site behind a gate (spec 0071 AC-11): its name, theme, depths and the lord's prize.
  const sitesDef = ctx.content.db.acts[run.act]?.map.sites;
  const siteOf = (n: MapNode) => (n.type === 'excursion' ? map.sites?.[n.id] : undefined);
  const shownSite = shownNode ? siteOf(shownNode) : undefined;
  const showTip = (kind: string, el: HTMLElement): void => {
    const box = screen.current?.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    if (!box) return;
    setTip({
      kind,
      left: Math.max(8, Math.min(b.left - box.left, box.width - 420)),
      bottom: box.bottom - b.top + 10,
    });
  };

  return (
    <div
      className={`map-screen ${scene ? 'has-land' : ''} ${run.site ? 'in-site' : ''}`}
      ref={screen}
      data-season={scene?.season}
      data-version={scene?.version}
    >
      {scene && (
        <svg
          className="map-land"
          viewBox={`0 0 ${W} ${H}`}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: scene.land }}
        />
      )}
      {scene && (
        <svg
          className="map-land map-woods"
          viewBox={`0 0 ${W} ${H}`}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: scene.woods }}
        />
      )}
      {scene && (
        <svg
          className="map-land map-sky"
          viewBox={`0 0 ${W} ${H}`}
          aria-hidden="true"
          style={landStyle}
          dangerouslySetInnerHTML={{ __html: scene.sky }}
        />
      )}
      {run.site && <SiteView />}
      <svg
        ref={road}
        className="map-road act-road"
        viewBox={`0 0 ${W} ${H}`}
        role="group"
        aria-label="Act map"
      >
        <defs>
          <filter id="map-paper-halo" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#ffd56a" floodOpacity="0.85" />
            <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor="#ffc94a" floodOpacity="0.5" />
          </filter>
          <filter id="map-paper-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <radialGradient id="wax-pour" cx="38%" cy="32%" r="75%">
            <stop offset="0" stopColor="#d4553f" />
            <stop offset="0.55" stopColor="#a8301f" />
            <stop offset="1" stopColor="#6a170d" />
          </radialGradient>
          <radialGradient id="wax-well" cx="58%" cy="62%" r="70%">
            <stop offset="0" stopColor="#b23a27" />
            <stop offset="1" stopColor="#7f2113" />
          </radialGradient>
          <filter id="map-paper-blur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.6" />
          </filter>
        </defs>
        {roads.map((r) => (
          <MapRoad key={r.id} d={roadPath(r.a, r.b)} className={`map-edge ${roadState(r.from, r.to)}`} />
        ))}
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
              className={`map-node ${n.type} ${canGo ? 'open' : ''} ${done ? 'done' : ''} ${past ? 'past' : ''} ${isSel ? 'sel' : ''} ${gone ? 'lost' : ''} ${hl ? (n.type === hl ? 'hl' : canGo ? '' : 'dim') : ''} ${!done && questOf(n, run) ? 'quest-goal' : ''} ${taken.has(n.id) ? 'taken' : ''}`}
              {...(!canGo && !past
                ? {
                    onPointerEnter: () => setSel(n.id),
                    onPointerLeave: () => setSel((was) => (was === n.id ? null : was)),
                  }
                : {})}
            >
              <PaperPlace id={n.id} type={n.type} r={r} raised={canGo || done} />
              {(n.mark?.kind === 'bounty' || n.mark?.kind === 'caravan') && (
                <TargetRing
                  kind={n.mark.kind}
                  r={r}
                  held={n.mark.kind === 'bounty' ? run.bounty?.target === n.id : run.caravan?.shop === n.id}
                />
              )}
              {run.scouted[n.id] && <SeenMark r={r} />}
              {taken.has(n.id) && <TakenMark r={r} />}
              {done && n.id !== current && <circle r={r + 5} className="node-visited" />}
              {n.id === current && <HereLoop r={r} />}
              {n.id === current && <HerePennant r={r} />}
              {canGo && <PickSeal id={n.id} r={r} />}
              {!done && questOf(n, run) && <QuestBang r={r} kind={questOf(n, run) as QuestKind} />}
              {canGo && (
                <foreignObject x={-r - 8} y={-r - 8} width={(r + 8) * 2} height={(r + 8) * 2}>
                  <button
                    type="button"
                    className="node-hit"
                    aria-label={`${nodeLabel[n.type]}, floor ${n.floor}: ${say(n.type)}${
                      tollTo(run, n.id) ? ` Toll: ${tollLabel(tollTo(run, n.id) as Toll)}.` : ''
                    }`}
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
      {scene && (
        <svg
          className="map-land map-air"
          viewBox={`0 0 ${W} ${H}`}
          aria-hidden="true"
          style={landStyle}
          dangerouslySetInnerHTML={{ __html: scene.air }}
        />
      )}
      {shownNode && shownAt && (
        <div
          className="map-card scout-card"
          role="status"
          style={{
            top: Math.min(Math.max(shownAt.y, 130), H - 130),
            ...(shownAt.x > W * 0.6 ? { right: W - shownAt.x + 48 } : { left: shownAt.x + 48 }),
          }}
        >
          <ScoutHead name={nodeLabel[shownNode.type] ?? shownNode.type} note={statusOf(shownNode)} />
          <p className="scout-quote">“{say(shownNode.type)}”</p>
          <PlaceChips type={shownNode.type} />
          {shownSite && (
            <span className="scout-fact">
              <b>{shownSite.name}</b>,{' '}
              {sitesDef?.themes.find((t) => t.id === shownSite.theme)?.name.toLowerCase()} of{' '}
              {shownSite.depth} floors. {sitePrize(sitesDef)}.
            </span>
          )}
          {prize && (
            <span className="scout-fact">
              Prize: <b>{prize}</b>
            </span>
          )}
          {markLine(shownNode) && <span className="scout-fact">{markLine(shownNode)}</span>}
          {toll && (
            <span className={`scout-fact map-dock-toll ${toll.kind}`}>
              Toll: <b>{tollLabel(toll)}</b> to take this road
            </span>
          )}
          {run.scouted[shownNode.id] && <ScoutedLine seen={run.scouted[shownNode.id] as Scouted} run={run} />}
          {open.has(shownNode.id) &&
            (why ? (
              <span className="choice-why">{why}</span>
            ) : (
              <span className="scout-go">Click to march →</span>
            ))}
        </div>
      )}
      <div className="map-margin">
        <div className="map-margin-run">
          <ActFloor />
          <RunStats />
        </div>
        <nav className="map-margin-tabs" aria-label="Run">
          <PanelButtons />
          <span className="tb-seed">Seed {run.seed}</span>
        </nav>
      </div>
      <MapLegend
        kinds={kinds}
        count={count}
        lit={hl}
        onLight={(t) => setHl((was) => (was === t ? null : t))}
        onTip={(t, el) => (t && el ? showTip(t, el) : setTip(null))}
      />
      {tip && (
        <div
          className="map-card scout-card legend-tip"
          role="tooltip"
          style={{ left: tip.left, bottom: tip.bottom }}
        >
          <ScoutHead name={nodeLabel[tip.kind] ?? tip.kind} note={`${count(tip.kind)} on this map`} />
          <p className="scout-quote">“{say(tip.kind)}”</p>
          <PlaceChips type={tip.kind} />
          <span className="scout-go">
            {hl === tip.kind ? 'Click to show every place again' : 'Click to light them up on the map'}
          </span>
        </div>
      )}
      <div className="map-hint">
        {!shownNode && !tip && !run.site && (
          <p className="map-dock-hint">
            Click one of the <b>raised paper places</b> on floor {nextFloor} to march there.
          </p>
        )}
        <WarbandNotes />
      </div>
    </div>
  );
}

/**
 * A road (spec 0062), drawn in layers that each state shows or hides: inked edges, the sand bed, and a
 * line down the middle (a gold centre line, a red trail, or a dashed or dotted footpath).
 */
export function MapRoad({ d, className }: { d: string; className: string }) {
  return (
    <g className={className}>
      <path className="road-edge" d={d} />
      <path className="road-bed" d={d} />
      <path className="road-line" d={d} />
    </g>
  );
}

/**
 * Where you stand is also circled by hand in red ink (option C of round 3): a loose loop that overshoots
 * its start, drawn in as you arrive.
 */
function HereLoop({ r }: { r: number }) {
  const k = r + 9;
  const p = (x: number, y: number): string => `${(x * k).toFixed(1)} ${(y * k).toFixed(1)}`;
  const d = `M${p(-0.2, -1.02)}C${p(0.9, -1.15)} ${p(1.25, -0.1)} ${p(0.95, 0.55)}C${p(0.6, 1.15)} ${p(-0.7, 1.1)} ${p(-1.05, 0.3)}C${p(-1.25, -0.5)} ${p(-0.5, -1.1)} ${p(0.35, -0.98)}`;
  return <path className="here-loop" pathLength={1} d={d} />;
}

/** Whether the player asked for less motion: the pennant then hangs still. */
const stillPennant = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/**
 * Where you stand (spec 0062, option A of round 3): a swallowtail pennant on a brass pole that rises from
 * the seal's own pin, its cloth rippling in the wind. No ring around the seal.
 */
export function HerePennant({ r }: { r: number }) {
  const still = stillPennant();
  const base = -r + 4;
  const top = base - 36;
  return (
    <g className="here-flag">
      <path d={`M0 ${base}V${top - 1}`} className="flag-pole" />
      <g transform={`translate(0,${top})`}>
        <path d={pennantPath(0)} className="flag-cloth">
          {!still && (
            <animate
              attributeName="d"
              dur="1.6s"
              repeatCount="indefinite"
              values={pennantFrames(pennantPath)}
            />
          )}
        </path>
        <path d={pennantFold(0)} className="flag-fold">
          {!still && (
            <animate
              attributeName="d"
              dur="1.6s"
              repeatCount="indefinite"
              values={pennantFrames(pennantFold)}
            />
          )}
        </path>
      </g>
      <circle cy={top - 2} r={3} className="flag-knob" />
    </g>
  );
}

/** The kinds of place, in the legend's order: fights, gold and goods, mysteries, rest, the boss. */
const LEGEND_ORDER = [
  'battle',
  'elite',
  'muster',
  'siege',
  'bounty',
  'encounter',
  'shop',
  'caravan',
  'treasure',
  'hoard',
  'excursion',
  'event',
  'minigame',
  'watchtower',
  'prisoner',
  'quest',
  'rest',
  'boss',
];

/**
 * The legend along the map's bottom edge (spec 0062): each kind of place on this map, as its stamp.
 * Spec 0064: each kind is a button; pointing at it explains the kind, clicking lights its places.
 * Spec 0069: a centred dock of seals, the name under each and how many as a badge.
 */
function MapLegend({
  kinds,
  count,
  lit,
  onLight,
  onTip,
}: {
  kinds: readonly string[];
  count: (kind: string) => number;
  lit: string | null;
  onLight: (kind: string) => void;
  onTip: (kind: string | null, el?: HTMLElement) => void;
}) {
  return (
    <section className="map-legend legend-dock" aria-label="Legend: click a kind to light it up">
      <ul>
        {kinds.map((t) => (
          <li key={t}>
            <button
              type="button"
              className="map-legend-it"
              aria-pressed={lit === t}
              aria-label={`${nodeLabel[t] ?? t}, ${count(t)} on this map`}
              onClick={() => onLight(t)}
              onPointerEnter={(e) => onTip(t, e.currentTarget)}
              onPointerLeave={() => onTip(null)}
              onFocus={(e) => onTip(t, e.currentTarget)}
              onBlur={() => onTip(null)}
            >
              <svg className="legend-seal" width={40} height={40} viewBox="-15 -15 30 30" aria-hidden="true">
                <PaperPlace id={`legend-${t}`} type={t} r={15} raised={false} still />
              </svg>
              <span className="legend-name">{nodeLabel[t] ?? t}</span>
              <b className="legend-n" aria-hidden="true">
                {count(t)}
              </b>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The scout's badge, the report's title and the kind with where it stands (spec 0064). */
function ScoutHead({ name, note }: { name: string; note: string }) {
  return (
    <div className="scout-head">
      <svg className="scout-badge" width={40} height={40} viewBox="-17 -17 34 34" aria-hidden="true">
        <circle r={16} />
        <PlaceIcon type="watchtower" s={10} className="scout-badge-icon" />
      </svg>
      <div>
        <b>Scout’s report</b>
        <span>
          {name} · {note}
        </span>
      </div>
    </div>
  );
}

/** What a kind of place can give (+) and cost (−), as word chips; the sign carries the meaning. */
export function PlaceChips({ type }: { type: string }) {
  const { ctx } = useGame();
  return (
    <span className="scout-chips">
      {(placeGains[type] ?? []).map((g) => (
        <span key={`g-${g}`} className="scout-chip gain">
          + {g}
        </span>
      ))}
      {placeRisks(type, ctx.config).map((g) => (
        <span key={`r-${g}`} className="scout-chip loss">
          − {g}
        </span>
      ))}
    </span>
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

/** A place's icon (spec 0063), centred, s px from the middle to each edge. */
function PlaceIcon({ type, s, className }: { type: string; s: number; className: string }) {
  const d = nodeIcons[type]?.[1];
  if (!d) return null;
  return (
    <path
      className={className}
      d={d}
      transform={`translate(${-s} ${-s}) scale(${(2 * s) / NODE_ICON_SIZE})`}
    />
  );
}

/** Cut paper (spec 0063). A place ahead is one sheet tinted with its kind's colour; a place you can march to,
 * walked or stand on is three stacked layers (paper, a light tint, the colour) with the icon cut out. Each layer
 * casts a crisp shadow, the stack a soft one on the map, and the paper floats a little (still under reduced
 * motion), the raised layers drifting more than the sheet beneath. */
export function PaperPlace({
  id,
  type,
  r,
  raised,
  still = false,
  color,
  children,
}: {
  id: string;
  type: string;
  r: number;
  raised: boolean;
  still?: boolean;
  /** A tint of its own instead of the kind's (the title menu's places, spec 0079). */
  color?: string;
  /** An icon of its own, drawn in the place's units, instead of the kind's. */
  children?: ReactNode;
}) {
  const seed = [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 997, 7);
  const style = {
    '--nc': color ?? nodeColors[type] ?? '#b3a688',
    '--pd': `${-(seed % 50) / 10}s`,
  } as CSSProperties;
  const layer = (cls: string, d: string) => (
    <g className={`paper-layer ${cls}`}>
      <path className="paper-sh" d={d} transform="translate(1 1.8)" />
      <path className="paper-face" d={d} />
    </g>
  );
  const cast = sealPath(id, r * (raised ? 0.98 : 0.84));
  return (
    <g className={`seal paper ${raised ? 'raised' : 'stamp'} ${still ? 'still' : ''}`} style={style}>
      {raised && !still && <circle className="paper-glow" r={r * 1.55} />}
      <path className="paper-cast" d={cast} transform={`translate(${r * 0.14} ${r * 0.3})`} />
      <g className="paper-float">
        {raised ? (
          <>
            {layer('paper-l1', sealPath(id, r * 1.02))}
            {layer('paper-l2', sealPath(`${id}+`, r * 0.84))}
            {layer('paper-l3', circlePath(r * 0.66))}
            <g className="paper-layer paper-l3">
              {children ?? <PlaceIcon type={type} s={r * 0.44} className="paper-icon" />}
            </g>
          </>
        ) : (
          <>
            {layer('paper-ahead', sealPath(id, r * 0.84))}
            <PlaceIcon type={type} s={r * 0.48} className="paper-icon-ahead" />
          </>
        )}
      </g>
    </g>
  );
}

const circlePath = (r: number): string => `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z`;

/** A promise's target (spec 0059 step 4, drawn as rings since spec 0063): a bounty's elite in a red double
 * ring, the caravan's shop in a dashed gold ring; both thicker while the promise is yours. */
function TargetRing({ kind, r, held }: { kind: 'bounty' | 'caravan'; r: number; held: boolean }) {
  const title =
    kind === 'bounty'
      ? held
        ? 'Your bounty: beat this elite'
        : 'A bounty notice names this elite'
      : held
        ? 'Your cart is bound for this shop'
        : 'A caravan’s cart is bound for this shop';
  return (
    <g className={`map-target ${kind} ${held ? 'held' : ''}`}>
      <title>{title}</title>
      <circle r={r + 9} />
      {kind === 'bounty' && <circle r={r + 13} />}
    </g>
  );
}

type QuestKind = 'bounty' | 'caravan' | 'camp';
/** Which of your promises waits at a place (spec 0065): your bounty's elite, your cart's shop, your camp. */
function questOf(n: MapNode, run: RunState): QuestKind | null {
  if (n.mark?.kind === 'bounty' && run.bounty?.target === n.id) return 'bounty';
  if (n.mark?.kind === 'caravan' && run.caravan?.shop === n.id) return 'caravan';
  // Only the camp of the quest you took: other quest boards' camps are not yours to reach.
  if (n.mark?.kind === 'camp' && run.away?.camp === n.id) return 'camp';
  return null;
}

/** A glowing “!” over a place that holds one of your promises (spec 0065), so it stands out on the map. */
function QuestBang({ r, kind }: { r: number; kind: QuestKind }) {
  const title =
    kind === 'bounty'
      ? 'Your bounty: beat this elite'
      : kind === 'caravan'
        ? 'Your cart is bound for this shop'
        : 'Your quest camp: the unit away comes back here';
  return (
    <g className={`quest-bang ${kind}`} transform={`translate(0,${-r - 28}) scale(1.4)`}>
      <title>{title}</title>
      <circle r={19} className="quest-glow" filter="url(#map-paper-glow)" />
      <g className="quest-bob" filter="url(#map-paper-halo)">
        <path d="M0 15L-6 8A13 13 0 1 1 6 8Z" className="quest-body" />
        <path d="M-2.2 -8.5H2.2L1.3 2.5H-1.3Z" className="quest-mark" />
        <circle cy={6} r={2.1} className="quest-mark" />
      </g>
    </g>
  );
}

/** A place you can march to now: a red wax seal pressed on its top right corner, so the next picks
 * stand out from the rest of the map at a glance. Poured wax with a lit lip, a pressed well and an
 * embossed rose in a laurel; each place gets its own pour from its id. */
function PickSeal({ id, r }: { id: string; r: number }) {
  const seed = [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 997, 11);
  // The pour: a soft, uneven round, drawn through the midpoints so it has no corners.
  const pts = Array.from({ length: 14 }, (_, i) => {
    const t = (i / 14) * Math.PI * 2;
    const k = 13 * (1 + 0.06 * Math.sin(t * 3 + seed) + 0.04 * Math.sin(t * 5 - seed * 1.7));
    return [Math.cos(t) * k, Math.sin(t) * k] as const;
  });
  const mid = (i: number): string => {
    const p = pts[i % 14] as readonly [number, number];
    const q = pts[(i + 1) % 14] as readonly [number, number];
    return `${((p[0] + q[0]) / 2).toFixed(2)} ${((p[1] + q[1]) / 2).toFixed(2)}`;
  };
  const pour =
    `M${mid(0)}` +
    pts
      .map((_, i) => {
        const q = pts[(i + 1) % 14] as readonly [number, number];
        return `Q${q[0].toFixed(2)} ${q[1].toFixed(2)} ${mid(i + 1)}`;
      })
      .join('') +
    'Z';
  return (
    <g className="pick-seal" transform={`translate(${r * 0.8},${-r * 0.8}) scale(1.3)`} aria-hidden="true">
      <g className="pick-seal-bob">
        <path className="wax-cast" d={pour} transform="translate(0.9 1.6)" />
        <path className="wax-pour" d={pour} />
        <path className="wax-sheen" d={pour} transform="scale(0.9)" />
        <circle className="wax-well" r={9} />
        <path className="wax-well-lip" d="M7.4 5.1A9 9 0 0 1 -5.1 7.4" />
        <path className="wax-well-shade" d="M-7.4 -5.1A9 9 0 0 1 5.1 -7.4" />
        <SealRose cls="wax-emboss-lo" dx={0.35} dy={0.45} />
        <SealRose cls="wax-emboss-hi" dx={-0.3} dy={-0.35} />
        <SealRose cls="wax-emboss" dx={0} dy={0} />
        <ellipse
          className="wax-gloss"
          cx={-5.6}
          cy={-7.6}
          rx={3.2}
          ry={1.3}
          transform="rotate(-32 -5.6 -7.6)"
        />
      </g>
    </g>
  );
}

/** The seal's press: a rose on a short stem inside two laurel sprigs, drawn once per emboss layer. */
function SealRose({ cls, dx, dy }: { cls: string; dx: number; dy: number }) {
  // Each sprig climbs the well's edge from the bottom to the upper side, leaves along the arc.
  const leaves = (side: 1 | -1) =>
    Array.from({ length: 6 }, (_, i) => {
      const deg = 105 + i * 22;
      const t = (deg * Math.PI) / 180;
      const x = side * Math.cos(t) * 6.7;
      const y = Math.sin(t) * 6.7;
      const turn = side * (deg + 90 + 28);
      return (
        <ellipse
          key={`${side}-${i}`}
          cx={x}
          cy={y}
          rx={1.3}
          ry={0.6}
          transform={`rotate(${turn} ${x} ${y})`}
        />
      );
    });
  return (
    <g className={cls} transform={`translate(${dx} ${dy})`}>
      {leaves(1)}
      {leaves(-1)}
      <path className="rose-stem" d="M0 1.9Q0.4 3.6 0 5.2M0 3.4Q-1.4 2.6 -2.2 3.3M0.2 4.2Q1.5 3.4 2.2 4" />
      {Array.from({ length: 5 }, (_, i) => {
        const t = (i / 5) * Math.PI * 2 - Math.PI / 2;
        return <circle key={i} cx={Math.cos(t) * 1.55} cy={Math.sin(t) * 1.55 - 0.6} r={1.45} />;
      })}
      <path className="rose-heart" d="M0.1 -1.9A1.3 1.3 0 1 1 -1.2 -0.2A0.8 0.8 0 1 1 0.4 -0.9" />
    </g>
  );
}

/** A gate you took (spec 0071 AC-10): its site is behind you, marked with a cross and a word. */
function TakenMark({ r }: { r: number }) {
  return (
    <g className="map-mark taken-mark">
      <title>Taken: this site is behind you</title>
      <path
        d={`M${-r * 0.5} ${-r * 0.5}L${r * 0.5} ${r * 0.5}M${r * 0.5} ${-r * 0.5}L${-r * 0.5} ${r * 0.5}`}
      />
      <text y={r + 18}>Taken</text>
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
