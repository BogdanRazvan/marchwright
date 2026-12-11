/**
 * The testing area's map looks tab: the four looks an act map can have (spec 0062, round 4), each moving on
 * a piece of a real map. Clicking one opens a practice run that has it, at the first fork of its map.
 */
import { useMemo } from 'react';
import { actNodes, newRun, type GameCtx, type MapNode, type RunState } from '../../core';
import { MarkDefs, MarkPlace, MarkRoad } from '../components/MapMarks';
import { nodeLabel } from '../format';
import { H0, placeAt, sceneryInput, W0 } from '../mapLand';
import { MARK_STYLES, runWithLook, type MarkStyle } from '../mapMarks';
import { roadPath } from '../mapRoads';
import { drawScenery } from '../mapScenery';
import { useGame } from '../store';
import { MapRoad, PaperPlace } from './MapScreen';
import '../scenery.css';

const LOOKS: Record<MarkStyle, { name: string; line: string }> = {
  bloom: { name: 'Vine and bloom', line: 'Vines grow along the roads to flowers that turn slowly.' },
  ink: { name: 'Ink splash', line: 'Blots of wet ink whose edges swell and sink.' },
  flame: { name: 'Beacon fires', line: 'Braziers with swaying flames and sparks.' },
  lantern: { name: 'Lanterns at dusk', line: 'Evening falls; the lanterns’ glow grows and fades.' },
};

/** The map every preview shows, and how much of it. */
const PREVIEW_SEED = 1;
const VIEW = { w: 640, h: 800 };

type Map = RunState['map'];

/** The fork that shows the most: the most kinds of place, then the most roads, then the earliest. */
function bestFork(map: Map): MapNode | undefined {
  const worth = (n: MapNode): number => {
    const next = n.next.flatMap((id) => map.nodes[id] ?? []);
    return new Set(next.map((c) => c.type)).size * 10 + next.length;
  };
  return actNodes(map).reduce<MapNode | undefined>((a, b) => (!a || worth(b) > worth(a) ? b : a), undefined);
}

/** A piece of a real act map in one look, moving but out of reach. */
function LookPreview({ look, view }: { look: MarkStyle; view: ReturnType<typeof previewOf> }) {
  const { scene, places, roads, here, open, box } = view;
  const at = (n: MapNode) => placeAt(n, view.map, W0, H0);
  return (
    <div className={`map-screen has-land ta-look-map look-${look}`} aria-hidden="true">
      <svg className="map-land" viewBox={box} dangerouslySetInnerHTML={{ __html: scene.land }} />
      <svg className="map-land map-woods" viewBox={box} dangerouslySetInnerHTML={{ __html: scene.woods }} />
      <svg className="map-road act-road" viewBox={box}>
        <defs>
          <MarkDefs />
        </defs>
        {look === 'lantern' && <rect className="mm-dusk" width={W0} height={H0} />}
        {roads.map((r) => (
          <MapRoad key={r.id} d={r.d} className="map-edge ahead" />
        ))}
        {here && open.map((n) => <MarkRoad key={n.id} look={look} a={at(here)} b={at(n)} />)}
        {[...places.filter((n) => !open.includes(n)), ...open].map((n) => (
          <g
            key={n.id}
            transform={`translate(${at(n).x},${at(n).y})`}
            className={`map-node ${n === here ? 'done' : open.includes(n) ? 'open' : ''}`}
          >
            {open.includes(n) ? (
              <MarkPlace look={look} id={n.id} type={n.type} name={nodeLabel[n.type] ?? n.type} at="below" />
            ) : (
              <PaperPlace
                id={n.id}
                type={n.type}
                r={n.type === 'boss' ? 46 : n.type === 'detour' ? 23 : 30}
                raised={n === here}
                still
              />
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

function previewOf(ctx: GameCtx) {
  const map = newRun(ctx, PREVIEW_SEED).map;
  const scene = drawScenery(sceneryInput(map, PREVIEW_SEED, 0, W0, H0));
  const places = actNodes(map);
  const here = bestFork(map);
  const open = (here?.next ?? []).flatMap((id) => map.nodes[id] ?? []);
  const roads = places
    .filter((n) => n !== here)
    .flatMap((n) =>
      n.next.flatMap((c) => {
        const child = map.nodes[c];
        return child
          ? [{ id: `${n.id}>${c}`, d: roadPath(placeAt(n, map, W0, H0), placeAt(child, map, W0, H0)) }]
          : [];
      }),
    );
  // The view is centred on the fork and what it leads to, and stays on the map.
  const pts = (here ? [here, ...open] : places).map((n) => placeAt(n, map, W0, H0));
  const mid = (vs: number[]): number => (Math.min(...vs) + Math.max(...vs)) / 2;
  const x = Math.max(0, Math.min(W0 - VIEW.w, mid(pts.map((p) => p.x)) - VIEW.w / 2));
  const y = Math.max(0, Math.min(H0 - VIEW.h, mid(pts.map((p) => p.y)) - VIEW.h / 2));
  return { map, scene, places, roads, here, open, box: `${x} ${y} ${VIEW.w} ${VIEW.h}` };
}

export function LooksTab() {
  const { ctx, startPractice } = useGame();
  const view = useMemo(() => previewOf(ctx), [ctx]);
  return (
    <div className="ta-places">
      <p className="dim ta-places-note">
        The four looks of the map. Each run gets one at random and keeps it to the end. Click one to see it on
        a whole map; that practice run is not saved.
      </p>
      <div className="ta-looks">
        {MARK_STYLES.map((look) => (
          <button
            key={look}
            className="ta-look plate"
            onClick={() => {
              useGame.setState({ testingTab: 'looks' });
              startPractice(runWithLook(ctx, look, Math.floor(Math.random() * 2 ** 31)));
            }}
          >
            <LookPreview look={look} view={view} />
            <span className="ta-place-text">
              <b>{LOOKS[look].name}</b>
              <span className="dim small">{LOOKS[look].line}</span>
              <span className="ta-look-go">See it on a whole map →</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
