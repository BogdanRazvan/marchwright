import { describe, expect, it } from 'vitest';
import { generateMap, LANE_ROWS } from '../src/core/map/generate';
import { givesUp } from '../src/core/map/reach';
import type { MapGraph, MapNode } from '../src/core/map/types';
import { createRng } from '../src/core/rng';
import { ctx } from './helpers';

const acts = ctx.content.db.acts;
const act = acts[0]!;
const SEEDS = 500;
const weights = ctx.config.places.hoard.prizeWeights;
let fellBack = 0;
/** Each map's own act's fixed floors (act 3, spec 0118, has no inns). */
const fixedOfMap = new Map<MapGraph, Readonly<Record<number, string>>>();
const maps: MapGraph[] = acts.flatMap((a) =>
  Array.from({ length: SEEDS }, (_, i) => {
    const m = generateMap(a, createRng(i + 1), weights, () => fellBack++);
    fixedOfMap.set(m, a.map.fixedFloors);
    return m;
  }),
);
const fixedOf = (m: MapGraph): Readonly<Record<number, string>> => fixedOfMap.get(m) ?? fixed;
const act1Maps = maps.slice(0, SEEDS);
const nodesOf = (m: MapGraph): MapNode[] => Object.values(m.nodes);
const fixed = act.map.fixedFloors;
const lanesDef = act.map.lanes;
const themeOf = (m: MapGraph, lane: number) => lanesDef.themes.find((t) => t.id === m.lanes[lane])!;
/** A crossing between lanes: a road from a place of one lane to a lane place of another. */
const crossingsOf = (m: MapGraph) =>
  nodesOf(m).flatMap((n) =>
    n.next
      .map((c) => m.nodes[c]!)
      .filter(
        (c) =>
          c.type !== 'boss' && !c.branch && n.lane !== undefined && c.lane !== undefined && c.lane !== n.lane,
      )
      .map((c) => ({ floor: n.floor, from: n.lane!, to: c.lane!, branch: n.branch !== undefined })),
  );

function parentsOf(map: MapGraph): Map<string, string[]> {
  const p = new Map<string, string[]>();
  for (const n of nodesOf(map)) for (const c of n.next) p.set(c, [...(p.get(c) ?? []), n.id]);
  return p;
}

/** Floors from `n` until two of its roads can first meet again (spec 0060 AC-14). */
function separation(m: MapGraph, n: MapNode): number {
  const layer = (from: string) => {
    const byFloor = new Map<number, Set<string>>();
    const todo = [from];
    const seen = new Set<string>();
    while (todo.length) {
      const id = todo.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      const x = m.nodes[id]!;
      byFloor.set(x.floor, (byFloor.get(x.floor) ?? new Set()).add(id));
      todo.push(...x.next);
    }
    return byFloor;
  };
  const sets = n.next.map(layer);
  let best = Infinity;
  for (let i = 0; i < sets.length; i++)
    for (let j = i + 1; j < sets.length; j++)
      for (let f = n.floor + 1; f <= m.floors; f++) {
        const a = sets[i]!.get(f);
        const b = sets[j]!.get(f);
        if (a && b && [...a].some((id) => b.has(id))) {
          best = Math.min(best, f - n.floor);
          break;
        }
      }
  return best;
}

describe('map generation', () => {
  it('is deterministic per seed', () => {
    expect(JSON.stringify(generateMap(act, createRng(5), weights))).toBe(
      JSON.stringify(generateMap(act, createRng(5), weights)),
    );
  });

  it('has 15 floors, the boss on 15, and every top node links to it (AC-1.1)', () => {
    for (const a of acts) expect(a.map.floors).toBe(15);
    for (const m of maps) {
      expect(m.floors).toBe(15);
      const bosses = nodesOf(m).filter((n) => n.type === 'boss');
      expect(bosses).toHaveLength(1);
      expect(bosses[0]?.floor).toBe(15);
      for (const n of nodesOf(m)) {
        expect(n.col).toBeGreaterThanOrEqual(0);
        expect(n.col).toBeLessThan(7);
        if (n.floor === 14) expect(n.next).toEqual([m.boss]);
      }
    }
  });

  it('makes every node reachable from the start and able to reach the boss', () => {
    for (const m of maps) {
      const seen = new Set<string>(m.start);
      const queue = [...m.start];
      while (queue.length) {
        const id = queue.shift() as string;
        for (const c of m.nodes[id]?.next ?? []) {
          if (seen.has(c)) continue;
          seen.add(c);
          queue.push(c);
        }
      }
      expect(seen.size).toBe(Object.keys(m.nodes).length);
      for (const n of nodesOf(m)) if (n.type !== 'boss') expect(n.next.length).toBeGreaterThan(0);
    }
  });

  it('steps one floor at a time and never crosses two roads (AC-6)', () => {
    for (const m of maps) {
      const byFloor = new Map<number, [number, number][]>();
      for (const n of nodesOf(m))
        for (const c of n.next) {
          const child = m.nodes[c]!;
          expect(child.floor).toBe(n.floor + 1);
          byFloor.set(n.floor, [...(byFloor.get(n.floor) ?? []), [n.col, child.col]]);
        }
      for (const edges of byFloor.values())
        for (const a of edges)
          for (const b of edges) {
            const cross = (a[0] < b[0] && a[1] > b[1]) || (a[0] > b[0] && a[1] < b[1]);
            expect(cross).toBe(false);
          }
    }
    expect(fellBack, 'the layout fallback never runs').toBe(0);
  }, 20_000);

  // Slow when the full suite runs in parallel (three acts since spec 0118).
  it(
    'runs three lanes on rows 1, 3 and 5, a place on every floor, rows 2 and 4 empty on floor 14 (AC-1)',
    { timeout: 20_000 },
    () => {
      for (const m of maps) {
        expect(m.lanes).toHaveLength(3);
        expect(new Set(m.lanes).size).toBe(3);
        for (let lane = 0; lane < 3; lane++)
          for (let f = 1; f <= 14; f++) {
            const n = m.nodes[`${f}:${LANE_ROWS[lane]}`];
            expect(n, `${f}:${LANE_ROWS[lane]}`).toBeDefined();
            expect(n!.lane).toBe(lane);
            expect(n!.branch).toBeUndefined();
          }
        expect(m.nodes['14:2']).toBeUndefined();
        expect(m.nodes['14:4']).toBeUndefined();
        for (const n of nodesOf(m))
          if (!n.branch && !n.twin && n.type !== 'boss') expect(LANE_ROWS).toContain(n.col);
      }
    },
  );

  it('has no meeting place: an inn, treasure and rest on every lane (AC-2)', () => {
    for (const m of act1Maps)
      for (const [f, kind] of Object.entries(fixed)) {
        const row = nodesOf(m).filter((n) => n.floor === Number(f));
        expect(row).toHaveLength(3);
        for (const n of row) expect(n.type).toBe(kind);
      }
  });

  it('links neighbour lanes 2 or 3 times on legal floors, at least 2 apart, never lanes 1 and 3 (AC-3)', () => {
    for (const m of maps) {
      const fx = fixedOf(m);
      const legal = (f: number) => f >= 2 && f + 1 <= 13 && fx[f + 1] === undefined && fx[f] !== 'inn';
      const all = crossingsOf(m);
      for (const c of all) {
        expect(Math.abs(c.from - c.to)).toBe(1);
        expect(legal(c.floor), `crossing from floor ${c.floor}`).toBe(true);
      }
      for (const pair of [0, 1]) {
        const floors = all.filter((c) => Math.min(c.from, c.to) === pair).map((c) => c.floor);
        expect(floors.length).toBeGreaterThanOrEqual(2);
        expect(floors.length).toBeLessThanOrEqual(3);
        for (const a of floors)
          for (const b of floors) if (a !== b) expect(Math.abs(a - b)).toBeGreaterThanOrEqual(2);
        expect(new Set(floors).size).toBe(floors.length);
      }
    }
  });

  it('grows 1 or 2 flavoured branches per lane, off the fixed floors (AC-4, AC-5, AC-8, AC-10, AC-11)', () => {
    const flavourCount: Record<string, number> = {};
    let neighbour = 0;
    let both = 0;
    for (const m of maps) {
      const byBranch = new Map<number, MapNode[]>();
      for (const n of nodesOf(m))
        if (n.branch) byBranch.set(n.branch.id, [...(byBranch.get(n.branch.id) ?? []), n]);
      const perLane = [0, 0, 0];
      const flavoursOnLane: string[][] = [[], [], []];
      for (const places of byBranch.values()) {
        places.sort((a, b) => a.floor - b.floor);
        const first = places[0]!;
        const last = places[places.length - 1]!;
        const lane = first.lane!;
        const fl = lanesDef.flavours[first.branch!.flavour];
        perLane[lane]!++;
        flavoursOnLane[lane]!.push(fl.id);
        flavourCount[fl.id] = (flavourCount[fl.id] ?? 0) + 1;
        expect([3, 4]).toContain(places.length);
        expect(Math.abs(first.col - LANE_ROWS[lane]!)).toBe(1);
        expect(fl.notOn).not.toBe(themeOf(m, lane).id);
        expect(first.floor).toBeGreaterThanOrEqual(Math.max(3, fl.firstFrom));
        expect(first.floor).toBeLessThanOrEqual(fl.firstTo);
        places.forEach((p, i) => {
          expect(p.col).toBe(first.col);
          expect(p.floor).toBe(first.floor + i);
          expect(fixedOf(m)[p.floor]).toBeUndefined();
          expect(p.lane).toBe(lane);
          if (i < places.length - 1) expect(p.next).toEqual([places[i + 1]!.id]);
        });
        expect(fl.signature).toContain(first.type);
        if (fl.id === 'risky') {
          expect(last.type).toBe('hoard');
          expect(['gold', 'item', 'unit']).toContain(last.prize);
        } else expect(last.type).not.toBe('hoard');
        if (fl.id === 'quest') expect(last.mark).toEqual({ kind: 'camp', from: first.id });
        if (fl.id === 'calm') expect(places.filter((p) => p.type === 'rest').length).toBeLessThanOrEqual(1);
        // Where its last place leads: its own lane, the neighbour, or both (only between two lanes).
        const lanesOut = last.next.map((c) => m.nodes[c]!.lane);
        expect(lanesOut.length).toBeGreaterThanOrEqual(1);
        if (lanesOut.some((l) => l !== lane)) {
          expect([2, 4]).toContain(first.col);
          if (lanesOut.length === 2) both++;
          else neighbour++;
        }
      }
      for (const n of perLane) {
        expect(n).toBeGreaterThanOrEqual(1);
        expect(n).toBeLessThanOrEqual(2);
      }
      for (const list of flavoursOnLane) expect(new Set(list).size).toBe(list.length);
      // Quests only open quest branches.
      for (const n of nodesOf(m)) if (n.type === 'quest') expect(n.branch?.flavour).toBe('quest');
    }
    for (const f of ['risky', 'mystery', 'quest', 'calm']) expect(flavourCount[f]).toBeGreaterThan(0);
    expect(neighbour).toBeGreaterThan(0);
    expect(both).toBeGreaterThan(0);
  });

  it('never leads a fork to two places of one kind, and keeps its roads apart (AC-9, AC-14)', () => {
    let forks = 0;
    let total = 0;
    for (const m of maps)
      for (const n of nodesOf(m)) {
        if (n.next.length < 2) continue;
        const kinds = n.next.map((c) => m.nodes[c]!.type);
        expect(new Set(kinds).size, `${n.id} -> ${kinds.join(',')}`).toBe(kinds.length);
        const sep = separation(m, n);
        // A branch stays apart from the lane beside it until it rejoins.
        const lane = n.next.find((c) => !m.nodes[c]!.branch && m.nodes[c]!.lane === n.lane);
        for (const c of n.next)
          if (m.nodes[c]!.branch && !n.branch && lane)
            expect(separation(m, { ...n, next: [c, lane] }), `${n.id} -> ${c}`).toBeGreaterThanOrEqual(4);
        forks++;
        total += Math.min(sep, m.floors);
      }
    expect(total / forks).toBeGreaterThanOrEqual(3);
  });

  it('leans each lane toward its theme: at least 35% of its rolled places (AC-7)', () => {
    const hit: Record<string, [number, number]> = {};
    for (const m of act1Maps)
      for (const n of nodesOf(m)) {
        if (n.branch || n.lane === undefined || fixed[n.floor] || n.type === 'boss') continue;
        const t = themeOf(m, n.lane);
        const h = (hit[t.id] ??= [0, 0]);
        h[1]++;
        if (t.kinds.includes(n.type)) h[0]++;
      }
    for (const [id, [a, b]] of Object.entries(hit)) expect(a / b, id).toBeGreaterThanOrEqual(0.35);
  });

  it('puts the fixed kinds on their floors (AC-1.1)', () => {
    for (const m of act1Maps)
      for (const n of nodesOf(m)) {
        const fixed = act.map.fixedFloors[n.floor];
        if (fixed) expect(n.type, n.id).toBe(fixed);
        else if (n.floor < 15) expect(['treasure', 'inn', 'boss']).not.toContain(n.type);
      }
  });

  it('respects the floor ranges and the neighbour rules', () => {
    let elites = 0;
    let pits = 0;
    for (const m of act1Maps) {
      const parents = parentsOf(m);
      for (const n of nodesOf(m)) {
        const k = act.map.kinds[n.type as keyof typeof act.map.kinds];
        if (k && !act.map.fixedFloors[n.floor]) {
          expect(n.floor).toBeGreaterThanOrEqual(k.minFloor);
          expect(n.floor).toBeLessThanOrEqual(k.maxFloor);
          // Branch places roll from their flavour (quests have no lane weight).
          if (!n.branch) expect(k.weight).toBeGreaterThan(0);
        }
        if (n.type === 'rest') expect(fixed[n.floor + 1]).not.toBe('rest');
        for (const p of parents.get(n.id) ?? []) {
          const pt = m.nodes[p]!.type;
          if (n.type === 'rest') expect(pt).not.toBe('rest');
        }
        if (n.type === 'elite') elites++;
        if (n.type === 'pit') pits++;
      }
    }
    expect(elites).toBeGreaterThan(0);
    expect(pits).toBeGreaterThan(0);
  });

  // Spec 0059 AC-2 said 60%; spec 0060's Gilded Road is mostly pits by design, so 55% (your call, 2026-12-05).
  it('fills at least 55% of the floors without a fixed kind with battles, elites and events (AC-2)', () => {
    let fights = 0;
    let all = 0;
    for (const m of maps.slice(0, 200))
      for (const n of nodesOf(m)) {
        if (act.map.fixedFloors[n.floor] || n.type === 'boss') continue;
        all++;
        if (['battle', 'elite', 'event'].includes(n.type)) fights++;
      }
    expect(fights / all).toBeGreaterThanOrEqual(0.55);
  });

  it('leaves a toll free road on from every node, tolls only in health onto a treasure or prisoner (AC-1.8)', () => {
    let tolls = 0;
    let health = 0;
    for (const m of maps)
      for (const n of nodesOf(m)) {
        if (n.type === 'boss') continue;
        expect(
          n.next.some((c) => n.tolls?.[c] === undefined),
          n.id,
        ).toBe(true);
        for (const [c, t] of Object.entries(n.tolls ?? {})) {
          tolls++;
          const child = m.nodes[c]!;
          expect(n.next).toContain(c);
          expect(['treasure', 'prisoner']).toContain(child.type);
          expect(t.kind).toBe('health');
          health++;
        }
      }
    expect(tolls).toBe(health);
    // Act 1 has no tolls; act 2 has some.
    expect(act1Maps.some((m) => nodesOf(m).some((n) => Object.keys(n.tolls ?? {}).length > 0))).toBe(false);
    expect(health).toBeGreaterThan(0);
  });

  it('carries at most one mark per node, each set by a place that reaches it', () => {
    for (const m of maps) for (const n of nodesOf(m)) if (n.mark) expect(m.nodes[n.mark.from]).toBeDefined();
  });
});

describe('what a pick gives up (AC-1.10)', () => {
  const node = (id: string, floor: number, col: number, type: MapNode['type'], next: string[], extra = {}) =>
    ({ id, floor, col, type, next, ...extra }) as MapNode;
  // A fork: left leads to a pit and a marked camp, right to a rest; both meet again at the boss.
  const map: MapGraph = {
    floors: 5,
    columns: 3,
    lanes: [],
    start: ['1:1'],
    boss: '5:1',
    nodes: {
      '1:1': node('1:1', 1, 1, 'battle', ['2:0', '2:2']),
      '2:0': node('2:0', 2, 0, 'battle', ['3:0']),
      '3:0': node('3:0', 3, 0, 'pit', ['4:0']),
      '4:0': node('4:0', 4, 0, 'battle', ['5:1'], { mark: { kind: 'camp', from: '2:0' } }),
      '2:2': node('2:2', 2, 2, 'event', ['3:2']),
      '3:2': node('3:2', 3, 2, 'rest', ['4:2']),
      '4:2': node('4:2', 4, 2, 'elite', ['5:1']),
      '5:1': node('5:1', 5, 1, 'boss', []),
    },
  };

  it('lists the marks and counts on the branch not taken, never battles, events or the pick', () => {
    const g = givesUp(map, '1:1', '2:2');
    expect(g.marks).toEqual([{ kind: 'camp', node: '4:0' }]);
    expect(g.counts).toEqual({ pit: 1 });
    expect(g.nodes).toEqual(['2:0', '3:0', '4:0']);
    expect(givesUp(map, '1:1', '2:0').counts).toEqual({ rest: 1, elite: 1 });
  });

  it('stops at the horizon and gives up nothing on a straight road', () => {
    expect(givesUp(map, '1:1', '2:2', 1).nodes).toEqual(['2:0']);
    expect(givesUp(map, '2:0', '3:0').nodes).toEqual([]);
  });

  // Spec 0060: two lanes (rows 1 and 3); lane 0 grows a branch on row 0 that rejoins it, and a crossing
  // leads from lane 0 on floor 3 to lane 1.
  const lanes: MapGraph = {
    floors: 7,
    columns: 7,
    lanes: ['gilded', 'warpath'],
    start: ['1:1', '1:3'],
    boss: '7:3',
    nodes: {
      '1:1': node('1:1', 1, 1, 'battle', ['2:0', '2:1'], { lane: 0 }),
      '2:0': node('2:0', 2, 0, 'pit', ['3:0'], { lane: 0, branch: { flavour: 'calm', id: 0 } }),
      '3:0': node('3:0', 3, 0, 'rest', ['4:1'], { lane: 0, branch: { flavour: 'calm', id: 0 } }),
      '2:1': node('2:1', 2, 1, 'battle', ['3:1'], { lane: 0 }),
      '3:1': node('3:1', 3, 1, 'event', ['4:1', '4:3'], { lane: 0 }),
      '4:1': node('4:1', 4, 1, 'pit', ['5:1'], { lane: 0 }),
      '5:1': node('5:1', 5, 1, 'elite', ['6:1'], { lane: 0 }),
      '6:1': node('6:1', 6, 1, 'battle', ['7:3'], { lane: 0 }),
      '1:3': node('1:3', 1, 3, 'battle', ['2:3'], { lane: 1 }),
      '2:3': node('2:3', 2, 3, 'event', ['3:3'], { lane: 1 }),
      '3:3': node('3:3', 3, 3, 'elite', ['4:3'], { lane: 1 }),
      '4:3': node('4:3', 4, 3, 'pit', ['5:3'], { lane: 1 }),
      '5:3': node('5:3', 5, 3, 'battle', ['6:3'], { lane: 1 }),
      '6:3': node('6:3', 6, 3, 'battle', ['7:3'], { lane: 1 }),
      '7:3': node('7:3', 7, 3, 'boss', []),
    },
  };

  it('counts only the road not taken, up to where the pick meets it again (AC-16)', () => {
    // Skipping the branch: the branch's places only, not the lane past its rejoin.
    expect(givesUp(lanes, '1:1', '2:1').nodes).toEqual(['2:0', '3:0']);
    expect(givesUp(lanes, '1:1', '2:1').counts).toEqual({ pit: 1, rest: 1 });
    // Taking the branch gives up the lane stretch beside it and the crossing it held, not the lane after
    // the rejoin.
    expect(givesUp(lanes, '1:1', '2:0').nodes).toEqual(['2:1', '3:1', '4:3', '5:3', '6:3']);
    // Crossing to lane 1 leaves lane 0 behind for good: its places within the horizon are listed.
    expect(givesUp(lanes, '3:1', '4:3').counts).toEqual({ pit: 1, elite: 1 });
    expect(givesUp(lanes, '3:1', '4:1').counts).toEqual({ pit: 1 });
  });

  // Spec 0068: a lane never runs long without a choice.
  it('puts a choice within maxGap floors of nearly every lane place (lane forks)', () => {
    const top = act.map.floors - 1;
    let within = 0;
    let all = 0;
    const gaps: number[] = [];
    for (const m of maps) {
      for (const n of nodesOf(m)) {
        if (n.branch || n.twin || n.lane === undefined || n.floor > top - 3) continue;
        let cur: MapNode | undefined = n;
        let d = 0;
        while (cur && cur.next.length === 1) {
          cur = m.nodes[cur.next[0]!];
          d++;
        }
        all++;
        gaps.push(d);
        if (d <= lanesDef.maxGap) within++;
      }
    }
    gaps.sort((a, b) => a - b);
    expect(within / all).toBeGreaterThanOrEqual(0.97);
    expect(gaps[Math.floor(gaps.length / 2)]).toBeLessThanOrEqual(2);
  });

  it('gives a lane fork one road in from its lane and one road back the floor after', () => {
    let forks = 0;
    for (const m of act1Maps) {
      const parents = parentsOf(m);
      for (const n of nodesOf(m)) {
        if (!n.twin) continue;
        forks++;
        const from = parents.get(n.id) ?? [];
        expect(from).toHaveLength(1);
        const p = m.nodes[from[0]!]!;
        expect([p.lane, p.floor, p.branch]).toEqual([n.lane, n.floor - 1, undefined]);
        expect(n.next).toHaveLength(1);
        const back = m.nodes[n.next[0]!]!;
        expect([back.lane, back.floor, back.col]).toEqual([n.lane, n.floor + 1, p.col]);
        // The fork rule: the fork's place is never the same kind as the lane place beside it.
        const beside = m.nodes[`${n.floor}:${p.col}`]!;
        if (!['quest', 'hoard', 'bounty'].includes(n.type)) expect(n.type).not.toBe(beside.type);
      }
    }
    expect(forks).toBeGreaterThan(act1Maps.length * 3);
  });
});
