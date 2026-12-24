/**
 * The testing area (spec 0078): set any units against any units, give them any items, then watch the
 * fight or run it many times for a win rate. Opened from the title screen; nothing here touches a run.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BOARD_H,
  BOARD_W,
  HALF,
  recipeFor,
  SIEGE_STAGES,
  siegeTestInput,
  simulate,
  teamTraits,
  type BattleInput,
  type BattleResult,
  type ItemId,
  type SiegeStage,
  type Team,
  type UnitDef,
  type UnitId,
} from '../../core';
import { music, playBattleEvent } from '../../audio';
import { ARENA_THEME_IDS, arenaTheme, type ArenaThemeId } from '../../render3d/arenaThemes';
import { BattleView3D } from '../../render3d/BattleView3D';
import type { BattleSpeed } from '../../render3d/types';
import { DamageMeter } from '../components/DamageMeter';
import { ItemIcon, RarityTag, StarTag, TraitChips, UnitPortrait, UnitTooltip } from '../components/info';
import { UnitInspector } from '../components/UnitInspector';
import { getSettings, useSettings } from '../settings';
import { useSimulation } from '../simulation';
import { useStage, useWindowFrame } from '../Stage';
import { useGame } from '../store';
import '../testing.css';
import { isTyping } from '../typing';
import { pressed } from '../keys';
import { LooksTab } from './LooksTab';
import { PlacesTab } from './PlacesTab';
import { SIEGE_FIGHTS } from '../format';
import { SIEGE_ARENAS } from '../mapLand';
import { practiceFight } from '../../tools/practice';
import {
  bankAdd,
  bankDrop,
  bankFor,
  CLOSE_POINTS,
  DEFAULT_MODEL,
  EMPTY_BANK,
  evenMatch,
  explain,
  fightStatsMarkdown,
  fingerprint,
  learn,
  predict,
  type MatchBank,
  type MatchModel,
} from '../matchModel';
import { loadBank, loadModel, saveBank, saveFightStats, saveModel } from '../testingFiles';
import {
  addResult,
  benchOf,
  clearSide,
  lineup,
  TEST_BENCH_SIZE,
  withBench,
  finish,
  loadSetup,
  mirror,
  move,
  newTally,
  place,
  remove,
  saveSetup,
  sideOf,
  swapSides,
  teamOf,
  toBattleInput,
  withTestEvent,
  TEST_EVENTS,
  type TestEvent,
  unitAt,
  update,
  type BatchSummary,
  type TestSetup,
} from '../testing';

type Pick =
  { readonly kind: 'def'; readonly def: UnitId } | { readonly kind: 'unit'; readonly index: number } | null;
type PoolFilter = 'player' | 'enemy';
const BATCH_SIZES = [50, 200, 1000] as const;

/**
 * What is being dragged: a unit from the list, or one already on the board. Kept here because a drag's
 * data can't be read until the drop.
 */
/** Or an item from the right-hand lists (spec 0101): `bench` is its index when it comes off the item bench. */
type Dragged = Pick | { readonly kind: 'item'; readonly item: ItemId; readonly bench?: number };
let dragging: Dragged = null;
const DRAG_TYPE = 'application/x-marchwright-test';

function startDrag(e: React.DragEvent, what: NonNullable<Dragged>): void {
  dragging = what;
  e.dataTransfer.setData(DRAG_TYPE, '1');
  e.dataTransfer.effectAllowed = what.kind === 'item' ? 'copyMove' : 'move';
  // The portrait (or the item's icon) as the drag image, held by its middle.
  const fig = (e.currentTarget as HTMLElement).querySelector('.portrait, .item-icon');
  if (fig instanceof HTMLElement) e.dataTransfer.setDragImage(fig, fig.offsetWidth / 2, fig.offsetHeight / 2);
}

const isOurDrag = (e: React.DragEvent): boolean => e.dataTransfer.types.includes(DRAG_TYPE);

interface LastBatch {
  readonly setup: TestSetup;
  readonly summary: BatchSummary;
  readonly seed: number;
  readonly predicted: number;
  readonly from: string;
  readonly reason: string;
}

/** Now as "2026-12-07 00:24", local time. */
const localStamp = (): string => {
  const d = new Date();
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;

export function TestingArea() {
  const { ctx, setOverlay, startPractice } = useGame();
  const [setup, setSetup] = useState<TestSetup>(() => loadSetup(ctx));
  /** Fights (the board) or places (spec 0089: try any kind of place on the map). */
  const [tab, setTab] = useState<'fights' | 'places' | 'looks'>(() => useGame.getState().testingTab);
  const [pick, setPick] = useState<Pick>(null);
  const [arena, setArena] = useState<ArenaThemeId>('dungeon');
  /** A fight event over the test fights (spec 0095). */
  const [testEvent, setTestEvent] = useState<TestEvent>('none');
  /** One of the siege's three fights (spec 0104, AC-21): its layout, ladders and batteries. */
  const [siegeFight, setSiegeFight] = useState<SiegeStage | 'none'>('none');
  // On the castle rampart without a siege fight picked, the old climb rule (spec 0097) keeps the picture
  // and the rule in step.
  const inputOf = (s: TestSetup, sd: number) => {
    const input = withTestEvent(ctx, toBattleInput(s, sd), testEvent);
    if (siegeFight !== 'none') return siegeTestInput(ctx, input, siegeFight);
    return arenaTheme(arena).raise ? { ...input, siegeWave: 2 as const } : input;
  };
  const [seedText, setSeedText] = useState('');
  const [fight, setFight] = useState<BattleInput | null>(null);
  const [batch, setBatch] = useState<{ done: number; of: number; summary: BatchSummary | null } | null>(null);
  const cancel = useRef(false);
  const [teamSize, setTeamSize] = useState(5);
  /** Random even matches with random items, or none at all. */
  const [withItems, setWithItems] = useState(true);
  /** What the match model learned so far, and the matches proven close (spec 0078). */
  const model = useRef<MatchModel>(DEFAULT_MODEL);
  const bank = useRef<MatchBank>(EMPTY_BANK);
  const [bankSize, setBankSize] = useState(0);
  const balance = useMemo(() => fingerprint(ctx), [ctx]);
  /** The even match on the board: its predicted win rate and where it came from. */
  const [made, setMade] = useState<{ setup: TestSetup; predicted: number; from: 'bank' | 'measured' } | null>(
    null,
  );
  /** The last finished batch, kept for its report and the Save fight stats button. */
  const [last, setLast] = useState<LastBatch | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => {
    void loadModel().then((m) => (model.current = m));
    void loadBank().then((b) => {
      bank.current = b;
      setBankSize(bankFor(b, teamSize, balance, withItems).length);
    });
    // Loaded once; the team size's count follows below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(
    () => setBankSize(bankFor(bank.current, teamSize, balance, withItems).length),
    [teamSize, balance, withItems],
  );

  useEffect(() => saveSetup(setup), [setup]);
  // A running batch stops when the screen closes.
  useEffect(
    () => () => {
      cancel.current = true;
    },
    [],
  );

  const player = teamOf(setup, 'player');
  const enemy = teamOf(setup, 'enemy');
  const [marching, setMarching] = useState(false);
  const [noRun, setNoRun] = useState(false);
  /**
   * Watch fight (spec 0101): a practice run on the prepare screen of a battle with these teams and the
   * item bench. Closing the fight's result brings you back here (the store's `practiceFight`).
   */
  const watchFight = (): void => {
    setMarching(true);
    setNoRun(false);
    // Let the button say it is working before the bot plays its run up to a battle.
    setTimeout(() => {
      const weather =
        testEvent === 'storm' || testEvent === 'wind' || testEvent === 'rain' ? testEvent : undefined;
      const found = practiceFight(ctx, setup, seed(), weather);
      setMarching(false);
      if (!found) return setNoRun(true);
      useGame.setState({ testingTab: 'fights' });
      startPractice(found.run, found.node, true);
    }, 30);
  };
  const ready = player.length > 0 && enemy.length > 0;
  const seed = (): number => (seedText.trim() === '' ? randomSeed() : Number.parseInt(seedText, 10) || 1);

  const edit = (s: TestSetup): void => {
    // A change stops a running batch: its numbers would be for the old setup.
    cancel.current = true;
    setSetup(s);
    setBatch(null);
  };

  const onCell = (x: number, y: number): void => {
    const at = unitAt(setup, x, y);
    if (pick?.kind === 'def') {
      if (at >= 0) edit(update(setup, at, ({ skills: _s, ...u }) => ({ ...u, def: pick.def })));
      else edit(place(setup, pick.def, x, y));
      return;
    }
    if (pick?.kind === 'unit' && at !== pick.index) {
      edit(move(setup, pick.index, x, y));
      setPick({ kind: 'unit', index: pick.index });
      return;
    }
    setPick(at >= 0 && !(pick?.kind === 'unit' && pick.index === at) ? { kind: 'unit', index: at } : null);
  };

  /** A drop on a cell: a unit from the list is placed there, one from the board moves (or swaps). */
  const onDrop = (x: number, y: number): void => {
    const what = dragging;
    dragging = null;
    if (what?.kind === 'def') {
      const at = unitAt(setup, x, y);
      if (at >= 0) edit(update(setup, at, ({ skills: _s, ...u }) => ({ ...u, def: what.def })));
      else edit(place(setup, what.def, x, y));
      setPick(null);
    } else if (what?.kind === 'unit') {
      edit(move(setup, what.index, x, y));
      setPick({ kind: 'unit', index: what.index });
    } else if (what?.kind === 'item') {
      // Spec 0101: an item dropped on a unit. It fuses with a held item it makes something with, as in a
      // run; else it takes a free slot. From the item bench, it leaves the bench.
      const at = unitAt(setup, x, y);
      const u = setup.units[at];
      if (!u) return;
      const held = u.items.findIndex((h) => recipeFor(ctx.content, h, what.item) !== undefined);
      const out = held >= 0 ? recipeFor(ctx.content, u.items[held] ?? '', what.item) : undefined;
      if (out === undefined && u.items.length >= ctx.config.run.itemSlots) return;
      const items =
        out !== undefined ? u.items.map((h, k) => (k === held ? out : h)) : [...u.items, what.item];
      let next = update(setup, at, (v) => ({ ...v, items }));
      if (what.bench !== undefined)
        next = withBench(
          next,
          benchOf(next).filter((_, k) => k !== what.bench),
        );
      edit(next);
      setPick({ kind: 'unit', index: at });
    }
  };

  /** A board unit dropped back on the list is taken off. */
  const onDropOnList = (): void => {
    const what = dragging;
    dragging = null;
    if (what?.kind !== 'unit') return;
    edit(remove(setup, what.index));
    setPick(null);
  };

  const runBatch = (n: number): void => {
    cancel.current = false;
    const base = seed();
    const tally = newTally();
    const tps = ctx.config.battle.ticksPerSecond;
    setBatch({ done: 0, of: n, summary: null });
    let i = 0;
    // A slice of fights per frame, so the screen keeps drawing and the bar moves.
    const step = (): void => {
      if (cancel.current) return setBatch(null);
      const until = performance.now() + 14;
      while (i < n && performance.now() < until) addResult(tally, simulate(inputOf(setup, base + i++), ctx));
      const summary = i >= n ? finish(tally, tps) : null;
      setBatch({ done: i, of: n, summary });
      // A fight event changes the odds: such batches never teach the match model.
      if (summary && testEvent === 'none') learnFrom(lineup(setup), summary, base);
      if (i < n) setTimeout(step, 0);
    };
    setTimeout(step, 0);
  };

  /**
   * After a batch (spec 0078): compare with the prediction, say why it missed, learn, and keep the bank
   * honest: a match proven close over 100+ fights joins it, a banked one that wasn't close leaves it.
   */
  const learnFrom = (on: TestSetup, summary: BatchSummary, base: number): void => {
    const key = JSON.stringify(on);
    const ours = made && JSON.stringify(made.setup) === key ? made : null;
    const predicted = ours?.predicted ?? predict(ctx, model.current, on);
    const from = ours ? (ours.from === 'bank' ? 'proven close earlier' : 'measured close') : 'model';
    const reason = explain(ctx, model.current, on, summary, predicted);
    const rate = summary.playerWins / Math.max(1, summary.fights);
    if (summary.fights >= 50) {
      model.current = learn(ctx, model.current, on, summary, new Date().toISOString()).model;
      saveModel(model.current);
    }
    if (summary.fights >= 100) {
      const before = bank.current;
      const close = Math.abs(rate - 0.5) <= CLOSE_POINTS;
      bank.current = close
        ? bankAdd(before, { setup: on, rate, fights: summary.fights, balance })
        : bankDrop(before, on);
      if (bank.current.matches.length !== before.matches.length || close) saveBank(bank.current);
      setBankSize(bankFor(bank.current, teamSize, balance, withItems).length);
    }
    setSaved(null);
    setLast({ setup: on, summary, seed: base, predicted, from, reason });
  };

  /**
   * Two close teams (spec 0078): a proven match from the bank, else one measured close by fighting,
   * about a second's work, so the button says so first.
   */
  const [finding, setFinding] = useState(false);
  const findEven = (): void => {
    setFinding(true);
    setTimeout(() => {
      const m = evenMatch(ctx, model.current, bank.current, teamSize, Math.random, withItems, lineup(setup));
      edit(withBench(m.setup, benchOf(setup)));
      setMade(m);
      setPick(null);
      setFinding(false);
    }, 30);
  };

  const saveStats = async (): Promise<void> => {
    if (!last) return;
    const md = fightStatsMarkdown(
      ctx,
      localStamp(),
      last.setup,
      last.summary,
      last.seed,
      last.predicted,
      last.from,
      last.reason,
    );
    const file = await saveFightStats(md);
    if (file) setSaved(`Saved to ${file}`);
    else {
      // A built game has no dev server: hand the entry over as a file instead.
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }));
      a.download = 'fight-stats.md';
      a.click();
      URL.revokeObjectURL(a.href);
      setSaved('No dev server: downloaded fight-stats.md');
    }
  };

  // Esc: drop what is held, else leave. The fight view handles its own keys.
  useEffect(() => {
    if (fight) return;
    const onKey = (e: KeyboardEvent): void => {
      if (isTyping(e.target)) return;
      if (e.key === 'Escape') {
        if (pick && tab === 'fights') setPick(null);
        else setOverlay(null);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && pick?.kind === 'unit' && tab === 'fights') {
        edit(remove(setup, pick.index));
        setPick(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (fight)
    return (
      <TestFight
        input={fight}
        arena={arena}
        onBack={() => setFight(null)}
        onAgain={() => setFight(inputOf(setup, randomSeed()))}
      />
    );

  const chosen = pick?.kind === 'unit' ? setup.units[pick.index] : undefined;

  return (
    <div className="overlay testing">
      <div className="screen-head">
        <h2>Testing area</h2>
        <div className="speed-group lib-tabs" role="tablist" aria-label="Testing area section">
          {(
            [
              ['fights', 'Fights'],
              ['places', 'Places'],
              ['looks', 'Map looks'],
            ] as const
          ).map(([id, name]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              className={`seg ${tab === id ? 'on' : ''}`}
              onClick={() => {
                setTab(id);
                useGame.setState({ testingTab: id });
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {tab === 'fights' && (
          <span className="head-note">
            Drag a unit onto a cell (or pick it, then click cells). Drag placed units to move them, back to
            the list to remove them; click one to give it items. Top half is the enemy, bottom half is yours.
          </span>
        )}
        <div className="spacer" />
        <button className="btn primary" onClick={() => setOverlay(null)}>
          Close
        </button>
      </div>
      {tab === 'places' && <PlacesTab seedText={seedText} onSeed={setSeedText} />}
      {tab === 'looks' && <LooksTab />}
      <div className="ta-layout" style={tab === 'fights' ? undefined : { display: 'none' }}>
        <UnitPicker
          picked={pick?.kind === 'def' ? pick.def : null}
          onPick={(def) => setPick(def ? { kind: 'def', def } : null)}
          onDropUnit={onDropOnList}
        />
        <div className="ta-center">
          {/* Each side's synergies beside its half, as in a fight: yours left, the enemy's right. */}
          <div className="ta-board-row">
            <div className="ta-synergies player">
              <TraitChips
                traits={teamTraits(
                  ctx.content,
                  player.map((u) => u.def),
                )}
                label="Your synergies"
                side="player"
              />
            </div>
            <TestBoard
              setup={setup}
              pick={pick}
              onCell={onCell}
              onDrop={onDrop}
              onRemove={(i) => {
                edit(remove(setup, i));
                setPick(null);
              }}
            />
            <div className="ta-synergies enemy">
              <TraitChips
                traits={teamTraits(
                  ctx.content,
                  enemy.map((u) => u.def),
                )}
                label="Enemy synergies"
                side="enemy"
              />
            </div>
          </div>
          <div className="ta-tools">
            <button
              className="btn"
              onClick={() => edit(mirror(setup, 'player'))}
              disabled={player.length === 0}
              title="Copy your side onto the enemy's, mirrored"
            >
              Mirror yours ↑
            </button>
            <button
              className="btn"
              onClick={() => edit(mirror(setup, 'enemy'))}
              disabled={enemy.length === 0}
              title="Copy the enemy's side onto yours, mirrored"
            >
              Mirror enemy ↓
            </button>
            <button
              className="btn"
              onClick={() => edit(swapSides(setup))}
              disabled={setup.units.length === 0}
            >
              Swap sides
            </button>
            {(['enemy', 'player'] as const).map((side) => (
              <button
                key={side}
                className="btn danger"
                onClick={() => {
                  edit(clearSide(setup, side));
                  setPick(null);
                }}
                disabled={(side === 'player' ? player : enemy).length === 0}
              >
                {side === 'player' ? 'Clear your side' : 'Clear enemy side'}
              </button>
            ))}
          </div>
          <div className="ta-run plate">
            <label className="ta-field">
              <span>Arena</span>
              <select value={arena} onChange={(e) => setArena(e.target.value as ArenaThemeId)}>
                {ARENA_THEME_IDS.map((id) => (
                  <option key={id} value={id}>
                    {arenaTheme(id).name}
                  </option>
                ))}
              </select>
            </label>
            <label className="ta-field">
              <span>Siege fight</span>
              <select
                value={siegeFight}
                onChange={(e) => {
                  const v = e.target.value as SiegeStage | 'none';
                  setSiegeFight(v);
                  if (v !== 'none') setArena(SIEGE_ARENAS[v] as ArenaThemeId);
                }}
              >
                <option value="none">None</option>
                {SIEGE_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {SIEGE_FIGHTS[st].name}
                  </option>
                ))}
              </select>
            </label>
            <label className="ta-field">
              <span>Event</span>
              <select value={testEvent} onChange={(e) => setTestEvent(e.target.value as TestEvent)}>
                {TEST_EVENTS.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="ta-field">
              <span>Seed</span>
              <input
                value={seedText}
                placeholder="random"
                onChange={(e) => setSeedText(e.target.value.replace(/[^0-9]/g, ''))}
              />
            </label>
            <button
              className="btn primary big"
              disabled={!ready || marching}
              onClick={watchFight}
              title="Open the screen before a battle with these teams and the item bench, then press Fight"
            >
              {marching ? 'Setting up…' : 'Watch fight'}
            </button>
            <button
              className="btn"
              disabled={!ready}
              onClick={() => setFight(inputOf(setup, seed()))}
              title="Play the fight right here, in the chosen arena, without the prepare screen"
            >
              Instant replay
            </button>
            {noRun && <span className="dim small">No practice run reached a battle. Try another seed.</span>}
            <div className="ta-batch">
              <span className="dim">Simulate</span>
              {BATCH_SIZES.map((n) => (
                <button
                  key={n}
                  className="btn"
                  disabled={!ready || (batch !== null && batch.summary === null)}
                  onClick={() => runBatch(n)}
                >
                  ×{n}
                </button>
              ))}
            </div>
            <div className="ta-batch">
              <button
                className="btn"
                onClick={findEven}
                disabled={finding}
                title="Two teams that win about half the fights each, with the same items: proven ones first, else measured now by fighting"
              >
                {finding ? 'Finding…' : 'Random even match'}
              </button>
              <select
                value={teamSize}
                onChange={(e) => setTeamSize(Number(e.target.value))}
                aria-label="Team size"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} a side
                  </option>
                ))}
              </select>
              <label className="ta-check" title="Off: the random teams carry no items">
                <input type="checkbox" checked={withItems} onChange={(e) => setWithItems(e.target.checked)} />
                Random items
              </label>
            </div>
            {made && JSON.stringify(made.setup) === JSON.stringify(lineup(setup)) && (
              <span className="dim small ta-search">
                {made.from === 'bank'
                  ? `Proven close: you won ${Math.round(made.predicted * 100)}% when it was measured.`
                  : `Measured over a few fights: you win ${Math.round(made.predicted * 100)}%. Simulate ×200 to prove it.`}
              </span>
            )}
            {!made && (
              <span className="dim small ta-search">
                {bankSize} proven close matches of {teamSize} a side{withItems ? '' : ' without items'}
              </span>
            )}
            {!ready && <span className="dim small">Both sides need at least one unit.</span>}
          </div>
        </div>
        <div className="ta-side">
          {chosen && pick?.kind === 'unit' ? (
            <UnitEditor
              key={pick.index}
              def={chosen.def}
              team={sideOf(chosen.y)}
              items={chosen.items}
              onItems={(items) => edit(update(setup, pick.index, (u) => ({ ...u, items })))}
              {...(chosen.skills ? { skills: chosen.skills } : {})}
              onSkills={(skills) => edit(update(setup, pick.index, (u) => ({ ...u, skills })))}
              onRemove={() => {
                edit(remove(setup, pick.index));
                setPick(null);
              }}
            />
          ) : (
            <div className="ta-hint plate dim">Click a placed unit to give it items.</div>
          )}
          <BenchEditor bench={benchOf(setup)} onBench={(b) => edit(withBench(setup, b))} />
          {/* Its stats: a placed unit's with its items and its side's synergies, a listed unit's bare. */}
          {chosen ? (
            <div className="ta-stats plate">
              <UnitTooltip
                def={chosen.def}
                items={chosen.items}
                traits={teamTraits(
                  ctx.content,
                  teamOf(setup, sideOf(chosen.y)).map((u) => u.def),
                )}
                inline
              />
            </div>
          ) : (
            pick?.kind === 'def' && (
              <div className="ta-stats plate">
                <UnitTooltip def={pick.def} inline />
              </div>
            )
          )}
          {batch && (
            <BatchReport
              batch={batch}
              onCancel={() => (cancel.current = true)}
              last={batch.summary && last?.summary === batch.summary ? last : null}
              saved={saved}
              onSave={() => void saveStats()}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/** Every unit that can stand on a board: the recruitable lines and the foes. */
function UnitPicker({
  picked,
  onPick,
  onDropUnit,
}: {
  picked: UnitId | null;
  onPick: (d: UnitId | null) => void;
  onDropUnit: () => void;
}) {
  const { ctx } = useGame();
  const [pool, setPool] = useState<PoolFilter>('player');
  const [stars, setStars] = useState<number | 'all'>(1);
  const [faction, setFaction] = useState<string>('all');
  const [q, setQ] = useState('');
  const all = useMemo(() => Object.values(ctx.content.db.units), [ctx]);
  const factions = useMemo(
    () => [...new Set(all.filter((u) => u.pool === pool).map((u) => u.faction))].sort(),
    [all, pool],
  );
  const [over, setOver] = useState(false);
  const needle = q.trim().toLowerCase();
  const shown = all
    .filter((u) => u.pool === pool)
    .filter((u) => stars === 'all' || u.stars === stars)
    .filter((u) => faction === 'all' || u.faction === faction)
    .filter((u) => needle === '' || u.name.toLowerCase().includes(needle))
    .sort(
      (a, b) =>
        a.faction.localeCompare(b.faction) ||
        a.rarity - b.rarity ||
        a.stars - b.stars ||
        a.name.localeCompare(b.name),
    );
  return (
    <div
      className={`ta-picker plate ${over ? 'drop-remove' : ''}`}
      onDragOver={(e) => {
        if (!isOurDrag(e) || dragging?.kind !== 'unit') return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onDropUnit();
      }}
    >
      <div className="speed-group" role="group" aria-label="Units">
        {(['player', 'enemy'] as const).map((p) => (
          <button
            key={p}
            className={`seg ${pool === p ? 'on' : ''}`}
            onClick={() => {
              setPool(p);
              setFaction('all');
              setStars(p === 'player' ? 1 : 'all');
            }}
          >
            {p === 'player' ? 'Recruits' : 'Foes'}
          </button>
        ))}
      </div>
      <div className="speed-group" role="group" aria-label="Stars">
        {(['all', 1, 2, 3, 4] as const).map((n) => (
          <button key={n} className={`seg ${stars === n ? 'on' : ''}`} onClick={() => setStars(n)}>
            {n === 'all' ? 'Any' : '★'.repeat(n)}
          </button>
        ))}
      </div>
      <div className="ta-filter-row">
        <select value={faction} onChange={(e) => setFaction(e.target.value)} aria-label="Faction">
          <option value="all">All factions</option>
          {factions.map((f) => (
            <option key={f} value={f}>
              {ctx.content.db.traits[f]?.name ?? f}
            </option>
          ))}
        </select>
        <input
          value={q}
          placeholder="Search"
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search units"
        />
      </div>
      <div className="ta-list">
        {shown.map((u) => (
          <PickerRow
            key={u.id}
            u={u}
            on={u.id === picked}
            onPick={() => onPick(u.id === picked ? null : u.id)}
          />
        ))}
        {shown.length === 0 && <div className="dim">No units match.</div>}
      </div>
    </div>
  );
}

function PickerRow({ u, on, onPick }: { u: UnitDef; on: boolean; onPick: () => void }) {
  const { ctx } = useGame();
  return (
    <button
      className={`ta-row ${on ? 'on' : ''}`}
      onClick={onPick}
      draggable
      onDragStart={(e) => startDrag(e, { kind: 'def', def: u.id })}
      onDragEnd={() => (dragging = null)}
    >
      <UnitPortrait def={u.id} size={44} animate={false} />
      <span className="ta-row-name">
        {u.name} <StarTag stars={u.stars} />
      </span>
      {u.pool === 'player' && <RarityTag level={u.rarity} />}
      <span className="dim small">{ctx.content.db.traits[u.faction]?.name}</span>
    </button>
  );
}

function TestBoard({
  setup,
  pick,
  onCell,
  onDrop,
  onRemove,
}: {
  setup: TestSetup;
  pick: Pick;
  onCell: (x: number, y: number) => void;
  onDrop: (x: number, y: number) => void;
  onRemove: (i: number) => void;
}) {
  const { ctx } = useGame();
  /** The cell a drag is over, lit as the drop target. */
  const [over, setOver] = useState<string | null>(null);
  const cells = [];
  for (let y = 0; y < BOARD_H; y++)
    for (let x = 0; x < BOARD_W; x++) {
      const i = unitAt(setup, x, y);
      const u = setup.units[i];
      const def = u ? ctx.content.db.units[u.def] : undefined;
      cells.push(
        <button
          key={`${x},${y}`}
          className={`ta-cell ${y < HALF ? 'enemy' : 'player'} ${pick?.kind === 'unit' && pick.index === i ? 'on' : ''} ${y === HALF ? 'front' : ''} ${over === `${x},${y}` ? 'drop' : ''}`}
          onClick={() => onCell(x, y)}
          draggable={i >= 0}
          onDragStart={(e) => {
            if (i >= 0) startDrag(e, { kind: 'unit', index: i });
          }}
          onDragEnd={() => {
            dragging = null;
            setOver(null);
          }}
          onDragOver={(e) => {
            if (!isOurDrag(e)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            setOver(`${x},${y}`);
          }}
          onDragLeave={() => setOver((o) => (o === `${x},${y}` ? null : o))}
          onDrop={(e) => {
            e.preventDefault();
            setOver(null);
            onDrop(x, y);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            if (i >= 0) onRemove(i);
          }}
          aria-label={def ? `${def.name} at ${x}, ${y}` : `Empty cell ${x}, ${y}`}
          title={def ? `${def.name}: right-click to remove` : undefined}
        >
          {u && (
            <>
              <UnitPortrait def={u.def} size={56} animate={false} />
              {def && def.stars > 1 && <span className="ta-cell-stars">{'★'.repeat(def.stars)}</span>}
              {u.items.length > 0 && (
                <span className="ta-cell-items">
                  {u.items.map((it, k) => (
                    <ItemIcon key={k} id={it} size={18} tip={false} />
                  ))}
                </span>
              )}
            </>
          )}
        </button>,
      );
    }
  return (
    <div
      className="ta-board"
      style={{
        gridTemplateColumns: `repeat(${BOARD_W}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${BOARD_H}, minmax(0, 1fr))`,
      }}
    >
      {cells}
    </div>
  );
}

/** The picked unit and its items; items come from the item bench's list by drag (spec 0101). */
function UnitEditor({
  def,
  team,
  items,
  onItems,
  skills,
  onSkills,
  onRemove,
}: {
  def: UnitId;
  team: Team;
  items: readonly ItemId[];
  onItems: (items: readonly ItemId[]) => void;
  /** An act boss's three skills, in the order they join (spec 0153). */
  skills?: readonly string[];
  onSkills: (skills: readonly string[]) => void;
  onRemove: () => void;
}) {
  const { ctx } = useGame();
  const d = ctx.content.db.units[def];
  const slots = ctx.config.run.itemSlots;
  const phases = ctx.config.battle.bossPhasesPct;
  const own = d?.bossSkills ?? [];
  const three = skills ?? own.slice(0, phases.length + 1).map((k) => k.id);
  return (
    <div className="ta-editor plate">
      <div className="ta-editor-head">
        <UnitPortrait def={def} size={64} />
        <div>
          <div className="ta-row-name">
            {d?.name} <StarTag stars={d?.stars ?? 1} />
          </div>
          <div className={`dim small ta-team ${team}`}>{team === 'player' ? 'Your side' : 'Enemy side'}</div>
        </div>
        <div className="spacer" />
        <button className="btn danger" onClick={onRemove} title="Delete">
          Remove
        </button>
      </div>
      <div className="ta-slots">
        {Array.from({ length: slots }, (_, k) => {
          const it = items[k];
          return it ? (
            <button
              key={k}
              className="ta-slot full"
              onClick={() => onItems(items.filter((_, j) => j !== k))}
              title="Click to take it off"
            >
              <ItemIcon id={it} size={40} />
              <span className="small">{ctx.content.db.items[it]?.name}</span>
            </button>
          ) : (
            <span key={k} className="ta-slot dim small">
              Empty slot
            </span>
          );
        })}
      </div>
      {own.length > 0 && (
        <div className="ta-filter-row">
          {three.map((id, k) => (
            <select
              key={k}
              value={id}
              aria-label={`Skill ${k + 1}`}
              title={k === 0 ? 'From the start' : `Joins at ${phases[k - 1]}% health`}
              onChange={(e) => {
                // Picking one already in the list swaps the two: always three different ones.
                const to = e.target.value;
                onSkills(three.map((x, j) => (j === k ? to : x === to ? id : x)));
              }}
            >
              {own.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          ))}
        </div>
      )}
    </div>
  );
}

/** The item bench of a practice fight (spec 0101): click one to take it off, pick from the list to add one. */
function BenchEditor({
  bench,
  onBench,
}: {
  bench: readonly ItemId[];
  onBench: (bench: readonly ItemId[]) => void;
}) {
  const { ctx } = useGame();
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const all = Object.values(ctx.content.db.items)
    .filter((it) => needle === '' || it.name.toLowerCase().includes(needle))
    .sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
  const full = bench.length >= TEST_BENCH_SIZE;
  return (
    <div className="ta-bench plate">
      <div className="ta-bench-head">
        <b>Item bench</b>
        <span className="dim small">
          {bench.length}/{TEST_BENCH_SIZE}, loose items for Watch fight
        </span>
      </div>
      <div className="ta-bench-items" aria-label="Items on the bench">
        {bench.length === 0 && <span className="dim small">Empty. Add items from the list below.</span>}
        {bench.map((it, k) => (
          <button
            key={k}
            className="ta-item"
            draggable
            onDragStart={(e) => startDrag(e, { kind: 'item', item: it, bench: k })}
            onDragEnd={() => (dragging = null)}
            onClick={() => onBench(bench.filter((_, j) => j !== k))}
            title={`${ctx.content.db.items[it]?.name ?? it}: click to take it off`}
          >
            <ItemIcon id={it} size={40} tip={false} />
          </button>
        ))}
      </div>
      <input
        value={q}
        placeholder="Search items"
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search items for the bench"
      />
      <div className="ta-items ta-bench-list">
        {all.map((it) => (
          <button
            key={it.id}
            className="ta-item"
            aria-disabled={full}
            draggable
            onDragStart={(e) => startDrag(e, { kind: 'item', item: it.id })}
            onDragEnd={() => (dragging = null)}
            onClick={() => {
              if (!full) onBench([...bench, it.id]);
            }}
          >
            <ItemIcon id={it.id} size={40} />
          </button>
        ))}
      </div>
    </div>
  );
}

function BatchReport({
  batch,
  onCancel,
  last,
  saved,
  onSave,
}: {
  batch: { done: number; of: number; summary: BatchSummary | null };
  onCancel: () => void;
  last: LastBatch | null;
  saved: string | null;
  onSave: () => void;
}) {
  const { ctx } = useGame();
  const s = batch.summary;
  if (!s)
    return (
      <div className="ta-report plate">
        <div className="ta-progress">
          <i style={{ width: `${(batch.done / batch.of) * 100}%` }} />
        </div>
        <span className="dim small">
          {batch.done} of {batch.of} fights
        </span>
        <button className="btn" onClick={onCancel}>
          Stop
        </button>
      </div>
    );
  const pct = (x: number): string => `${Math.round(x * 100)}%`;
  const win = s.playerWins / Math.max(1, s.fights);
  return (
    <div className="ta-report plate">
      <div className="ta-winbar" role="img" aria-label={`You win ${pct(win)}`}>
        <i style={{ width: pct(win) }} />
      </div>
      <div className="ta-winline">
        <b className="ta-team player">You {pct(win)}</b>
        <span className="dim small">
          {s.fights} fights, {s.seconds.toFixed(1)}s on average
        </span>
        <b className="ta-team enemy">Enemy {pct(1 - win)}</b>
      </div>
      <table className="ta-table">
        <thead>
          <tr>
            <th>Unit</th>
            <th title="Damage dealt per fight">Dealt</th>
            <th title="Damage taken per fight">Taken</th>
            <th title="Healing per fight">Healed</th>
            <th title="Standing at the end">Alive</th>
          </tr>
        </thead>
        <tbody>
          {s.units.map((u) => (
            <tr key={`${u.team}:${u.setup}`} className={u.team}>
              <td>{ctx.content.db.units[u.def]?.name ?? u.def}</td>
              <td>{Math.round(u.dealt)}</td>
              <td>{Math.round(u.taken)}</td>
              <td>{Math.round(u.healed)}</td>
              <td>{pct(u.survived)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {last && (
        <p
          className={`ta-reason small ${Math.abs(last.summary.playerWins / last.summary.fights - last.predicted) > 0.1 ? 'miss' : ''}`}
        >
          {last.reason}
        </p>
      )}
      <div className="ta-save">
        <button
          className="btn"
          onClick={onSave}
          disabled={!last}
          title="Append this batch to docs/playtest/fight-stats.md"
        >
          Save fight stats
        </button>
        {saved && <span className="dim small">{saved}</span>}
      </div>
    </div>
  );
}

/** One test fight, played back on the chosen arena, with the damage board and the unit inspector. */
function TestFight({
  input,
  arena,
  onBack,
  onAgain,
}: {
  input: BattleInput;
  arena: ArenaThemeId;
  onBack: () => void;
  onAgain: () => void;
}) {
  const { ctx } = useGame();
  const { scale } = useStage();
  const frame = useWindowFrame();
  const settings = useSettings();
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<BattleView3D | null>(null);
  /** The wall's ladders (spec 0104), as a key so the view is rebuilt only when they change. */
  const ladderKey = input.siege?.ladders?.join(',') ?? '';
  const [speed, setSpeed] = useState<BattleSpeed>(() => getSettings().battleSpeed);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [showMeter, setShowMeter] = useState(true);
  const [viewKey, setViewKey] = useState(0);
  const result: BattleResult | null = useSimulation(input, ctx);
  const listeners = useRef(new Set<(tick: number) => void>());
  const subscribe = useCallback((fn: (tick: number) => void) => {
    listeners.current.add(fn);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);
  const readUnit = useCallback((uid: number) => view.current?.inspect(uid) ?? null, []);
  const closeInspector = useCallback(() => {
    view.current?.select(null);
    setPicked(null);
  }, []);
  const inputRef = useRef(input);
  useEffect(() => {
    inputRef.current = input;
  });

  useEffect(() => {
    music.play('battle');
    return () => music.play('map');
  }, []);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let alive = true;
    let v: BattleView3D | null = null;
    const fit = (): void => v?.resize(el.clientWidth, el.clientHeight);
    const obs = new ResizeObserver(fit);
    const ladders = ladderKey ? ladderKey.split(',').map(Number) : undefined;
    void BattleView3D.create(el, {
      ctx,
      width: el.clientWidth,
      height: el.clientHeight,
      theme: arena,
      ...(ladders ? { ladders } : {}),
    }).then((bv) => {
      if (!alive) return bv.destroy();
      v = bv;
      view.current = bv;
      fit();
      obs.observe(el);
      bv.onEnd = () => setDone(true);
      bv.onCue = playBattleEvent;
      const st = getSettings();
      bv.shakeScale = st.screenShake ? 1 : 0;
      bv.showNumbers = st.damageNumbers;
      bv.setSpeed(st.battleSpeed);
      bv.onSelect = setPicked;
      bv.preview(inputRef.current);
      setViewKey((k) => k + 1);
    });
    return () => {
      alive = false;
      obs.disconnect();
      v?.destroy();
      view.current = null;
    };
  }, [ctx, arena, ladderKey]);

  useEffect(() => {
    const bv = view.current;
    if (!bv || !result) return;
    setDone(false);
    bv.onProgress = (t) => {
      for (const fn of listeners.current) fn(t);
    };
    bv.play(result);
  }, [viewKey, result]);

  useEffect(() => {
    const el = host.current;
    if (el) view.current?.resize(el.clientWidth, el.clientHeight);
  }, [scale]);
  useEffect(() => view.current?.setSpeed(speed), [speed]);
  useEffect(() => view.current?.setPaused(paused), [paused]);
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    v.shakeScale = settings.screenShake ? 1 : 0;
    v.showNumbers = settings.damageNumbers;
  }, [settings]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (isTyping(e.target)) return;
      if (e.key === 'Escape') {
        if (picked !== null) closeInspector();
        else onBack();
      } else if (pressed(e, 'speedNormal')) setSpeed(1);
      else if (pressed(e, 'speedFast')) setSpeed(4);
      else if (pressed(e, 'pause')) {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (pressed(e, 'damage')) setShowMeter((m) => !m);
      else if (pressed(e, 'skip') && !done) view.current?.skipToEnd();
      else if (pressed(e, 'again')) onAgain();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, picked, closeInspector, onBack, onAgain]);

  const traits = useMemo(
    () => ({
      player: teamTraits(
        ctx.content,
        input.player.map((u) => u.def),
      ),
      enemy: teamTraits(
        ctx.content,
        input.enemy.map((u) => u.def),
      ),
    }),
    [ctx, input],
  );

  return (
    <div
      className="battle-screen testing-fight"
      style={{ ...frame, background: arenaTheme(arena).background }}
    >
      <div ref={host} className="battle-canvas" />
      {input.weather && <div className={`weather-layer ${input.weather}`} aria-hidden="true" />}
      <div className="battle-hud">
        <div className="battle-title normal">
          <span className="bt-kind">Test fight</span>
          <span className="bt-floor">Seed {input.seed}</span>
        </div>
        <div className="battle-synergies player">
          <TraitChips traits={traits.player} label="Your synergies" side="player" />
        </div>
        <div className="battle-synergies enemy">
          <TraitChips traits={traits.enemy} label="Enemy synergies" side="enemy" />
          {!showMeter && result && (
            <button className="dm-show" onClick={() => setShowMeter(true)} title="Damage report (D)">
              Damage
            </button>
          )}
          {showMeter && result && (
            <DamageMeter
              key={input.seed}
              result={result}
              subscribe={subscribe}
              done={done}
              onClose={() => setShowMeter(false)}
            />
          )}
        </div>
        {done && result && (
          <div className={`battle-gains plate ${result.winner === 'player' ? 'won' : 'lost'}`} role="status">
            <span className="bg-title">
              {result.winner === 'player' ? 'Your side wins' : 'Enemy side wins'}
            </span>
            <span className="dim">{(result.ticks / ctx.config.battle.ticksPerSecond).toFixed(1)}s</span>
          </div>
        )}
        {picked !== null && result && (
          <UnitInspector
            uid={picked}
            read={readUnit}
            result={result}
            input={input}
            onClose={closeInspector}
          />
        )}
        <div className="battle-controls battle-top plate">
          <div className="speed-group" role="group" aria-label="Speed">
            {([1, 4] as const).map((s) => (
              <button
                key={s}
                className={`seg ${speed === s ? 'on' : ''}`}
                aria-pressed={speed === s}
                onClick={() => setSpeed(s)}
              >
                {s}×
              </button>
            ))}
          </div>
          <button className={`btn ${paused ? 'primary' : ''}`} onClick={() => setPaused((p) => !p)}>
            {paused ? 'Resume' : 'Pause'}
          </button>
          {!done && (
            <button className="btn bc-skip" onClick={() => view.current?.skipToEnd()}>
              Skip
            </button>
          )}
          <button className="btn" onClick={onAgain} title="Same units, new dice">
            Again
          </button>
          <button className="btn primary" onClick={onBack}>
            Back to setup
          </button>
        </div>
      </div>
    </div>
  );
}
