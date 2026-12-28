import { create } from 'zustand';
import {
  applyAction,
  dailyScore,
  earned,
  eventChoices,
  forRun,
  maxTrial,
  newDailyRun,
  newRun,
  serializeSave,
  type GameCtx,
  type ItemId,
  type NodeId,
  type PlayerAction,
  type RunState,
  type UnitUid,
} from '../core';
import { audio } from '../audio';
import { afterWin, NO_TRIAL, readProgress, type TrialProgress } from './trialProgress';
import { endTry, loseTries, markPosted, readScores, startTry, type DailyScores } from './dailyScores';
import { listRuns, recordAbandon, recordStep, startRecord } from './history';
import { spoilsText } from './spoils';
import { createGameCtx } from '../content';
import { findRun } from './savedRuns';
import { getPlatform, setShared } from '../platform';
import { tableOf } from '../platform/board';
import { takeLeftRun } from '../platform/desktop';

/** The daily run (spec 0164) is saved apart, so it never replaces your own run. */
const slotOf = (run: RunState): 'run' | 'daily' => (run.daily === undefined ? 'run' : 'daily');

export type Overlay =
  | 'warband'
  /** Your army and synergies, read only, under the run's status on the map and in every place. */
  | 'army'
  | 'recipes'
  | 'library'
  | 'menu'
  | 'settings'
  | 'history'
  /** The testing area (spec 0078), from the title screen only. */
  | 'testing'
  | null;

/** What the player has picked up on the warband board (click-to-select, then click-to-place). */
export type Selection =
  { readonly kind: 'unit'; readonly uid: UnitUid } | { readonly kind: 'item'; readonly index: number } | null;

export interface PendingFuse {
  readonly inventoryIndex: number;
  readonly uid: UnitUid;
  readonly item: ItemId;
  readonly options: readonly { readonly heldIndex: number; readonly output: ItemId }[];
}

interface GameStore {
  /** The game as the run on screen plays it: its trial's numbers (spec 0162), else the normal game's. */
  readonly ctx: GameCtx;
  readonly trial: TrialProgress;
  /** The trial the run that just ended opened, for its summary. */
  readonly openedTrial: number | null;
  readonly chooseTrial: (n: number) => void;
  readonly run: RunState | null;
  readonly overlay: Overlay;
  readonly hasSave: boolean;
  readonly notice: string | null;
  readonly toast: string | null;
  readonly selection: Selection;
  readonly pendingFuse: PendingFuse | null;
  /** A run from the testing area's places tab (spec 0089): never saved, never in the run history. */
  readonly practice: boolean;
  /**
   * The place a practice run was started for: once you leave it and stand on the map again, you are back
   * in the testing area's places tab.
   */
  readonly practiceNode: NodeId | null;
  /**
   * A practice run from the testing area's Watch fight (spec 0101): once its fight's result is closed,
   * won or lost, you are back in the testing area's fights tab.
   */
  readonly practiceFight: boolean;
  /** The testing area's tab when it opens: places after a practice run, else fights. */
  readonly testingTab: 'fights' | 'places' | 'looks';
  readonly init: () => void;
  /** At `trial`, else the one chosen. */
  readonly startNew: (seed?: number, trial?: number) => void;
  /** A run about to begin (spec 0163), waiting for its warlord. */
  readonly muster: { readonly seed: number; readonly trial: number } | null;
  /** Begins it, led by `id`; null marches without a warlord. */
  readonly pickWarlord: (id: string | null) => void;
  /** The day of the unfinished daily run (spec 0164), if there is one. */
  readonly dailySave: string | null;
  readonly dailyScores: DailyScores;
  /** The daily that just ended beat your best of that day. */
  readonly dailyBest: boolean;
  /** Ends an unfinished daily first, with the score it has. */
  readonly startDaily: (day: string) => void;
  /** Sends the first tries' scores that Steam doesn't have yet (spec 0165). They stay for the next start without it. */
  readonly sendScores: () => Promise<void>;
  readonly continueDaily: () => void;
  /** Play a run from the testing area (spec 0089) without touching the saved run or the history. */
  readonly startPractice: (run: RunState, node?: NodeId, fight?: boolean) => void;
  readonly continueRun: () => void;
  readonly toTitle: () => void;
  /** Delete the saved run and go back to the title (spec 0042). */
  readonly abandonRun: () => void;
  readonly dispatch: (action: PlayerAction) => boolean;
  readonly setOverlay: (o: Overlay) => void;
  readonly select: (s: Selection) => void;
  readonly setPendingFuse: (p: PendingFuse | null) => void;
  readonly showToast: (msg: string | null) => void;
}

/** Content is validated here, at startup; a broken content change fails loudly in dev. */
const ctx = createGameCtx();

/**
 * Every battle start gets fresh dice (spec 0034), so a refought battle can end differently. Core stays
 * pure: the seed is made here and stored in the battle's input, so a saved battle still rewatches the same.
 */
function withFreshSeed(action: PlayerAction): PlayerAction {
  if (action.type !== 'startBattle' || action.seed !== undefined) return action;
  return { ...action, seed: crypto.getRandomValues(new Uint32Array(1))[0] ?? 0 };
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;
let toastLines: readonly string[] = [];

/** A run and the numbers it plays with, always set together. */
const playing = (run: RunState | null): Pick<GameStore, 'run' | 'ctx'> => ({
  run,
  ctx: forRun(ctx, run),
});

function saveTrial(p: TrialProgress): void {
  setShared(getPlatform().store, 'trial', (raw) => readProgress(raw, maxTrial(ctx), false), p);
}

function saveScores(s: DailyScores): void {
  setShared(getPlatform().store, 'daily-scores', readScores, s);
}

function persist(run: RunState): void {
  const platform = getPlatform();
  if (run.phase.kind === 'ended') platform.store.remove(slotOf(run));
  else platform.store.set(slotOf(run), serializeSave(run, platform.now()));
}

/** Ends a run that isn't over. A daily counts for what it reached (spec 0164). */
function giveUp(run: RunState, set: (s: Partial<GameStore>) => void, get: () => GameStore): void {
  const platform = getPlatform();
  recordAbandon(run, Date.now());
  platform.store.remove(slotOf(run));
  if (run.daily === undefined) return set({ hasSave: false });
  const { total } = dailyScore(ctx, run);
  const dailyScores = endTry(get().dailyScores, run.daily, total, false, platform.version);
  saveScores(dailyScores);
  set({ dailyScores, dailySave: null });
  void get().sendScores();
}

/** Keeps the achievements earned (spec 0165), and tells the player of new ones where Steam doesn't. */
function unlock(ids: readonly string[], toast: (msg: string) => void): void {
  const { achievements } = getPlatform();
  const fresh = ids.filter((id) => achievements.unlock(id));
  const names = ctx.config.achievements.filter((a) => fresh.includes(a.id)).map((a) => a.name);
  // Once the action is through, or what else it has to say would take the toast's place.
  if (names.length > 0) queueMicrotask(() => toast(`Achievement: ${names.join(', ')}`));
}

/** Shown once, on the first start with Steam when the account already had saves (spec 0165). */
const LEFT_RUN =
  'Your Steam saves were opened. The run you started without Steam was left out, but its trials and daily scores count.';

/** A run opening on screen, with nothing left over from the one before. */
const OPENED = {
  muster: null,
  openedTrial: null,
  dailyBest: false,
  overlay: null,
  selection: null,
  pendingFuse: null,
  notice: null,
  practice: false,
  practiceNode: null,
  practiceFight: false,
} as const;

/** The scores on their way to Steam, one after the other. */
let sending: Promise<void> = Promise.resolve();

export const useGame = create<GameStore>((set, get) => ({
  ctx,
  run: null,
  trial: NO_TRIAL,
  openedTrial: null,
  muster: null,
  dailySave: null,
  dailyScores: {},
  dailyBest: false,
  overlay: null,
  hasSave: false,
  notice: null,
  toast: null,
  selection: null,
  pendingFuse: null,
  practice: false,
  practiceNode: null,
  practiceFight: false,
  testingTab: 'places',

  init() {
    const wonBefore = listRuns().some((r) => r.outcome === 'victory');
    const progress = getPlatform().store.get('trial');
    set({ trial: readProgress(progress, maxTrial(ctx), wonBefore) });
    const own = findRun(ctx, 'run');
    const daily = findRun(ctx, 'daily');
    const notice = [takeLeftRun() ? LEFT_RUN : null, own.notice, daily.notice].filter((n) => n !== null);
    let dailyScores = readScores(getPlatform().store.get('daily-scores'));
    if (daily.notice !== null) {
      const left = loseTries(dailyScores, daily.run?.daily);
      if (left !== dailyScores) saveScores(left);
      dailyScores = left;
    }
    set({
      dailyScores,
      dailySave: daily.run?.daily ?? null,
      hasSave: own.run !== null,
      // One from before stays until a run opens: a broken save is told of only once.
      ...(notice.length > 0 ? { notice: notice.join(' ') } : {}),
    });
  },

  chooseTrial(n) {
    const { unlocked } = get().trial;
    const next = { unlocked, chosen: Math.max(0, Math.min(unlocked, n)) };
    saveTrial(next);
    set({ trial: next });
  },

  startNew(seed, trial) {
    set({
      ...playing(null),
      muster: { seed: seed ?? Math.floor(Math.random() * 2 ** 31), trial: trial ?? get().trial.chosen },
      overlay: null,
      selection: null,
      pendingFuse: null,
    });
  },

  pickWarlord(id) {
    const { muster } = get();
    if (!muster) return;
    const run = newRun(ctx, muster.seed, 0, muster.trial, id ?? undefined);
    persist(run);
    startRecord(run, Date.now());
    set({ ...OPENED, ...playing(run), hasSave: true });
  },

  startDaily(day) {
    const left = findRun(ctx, 'daily').run;
    if (left) giveUp(left, set, get);
    const run = newDailyRun(ctx, day);
    persist(run);
    startRecord(run, Date.now());
    const dailyScores = startTry(get().dailyScores, day, getPlatform().version);
    saveScores(dailyScores);
    set({ ...OPENED, ...playing(run), dailyScores, dailySave: day });
  },

  sendScores() {
    sending = sending.then(async () => {
      for (const day of Object.keys(get().dailyScores)) {
        const s = get().dailyScores[day];
        if (s?.sent !== 'pending' || s.first === undefined || s.version === undefined) continue;
        const answer = await getPlatform().board.submit(tableOf(day, s.version), s.first);
        if (answer === 'offline') return;
        const dailyScores = markPosted(get().dailyScores, day);
        saveScores(dailyScores);
        set({ dailyScores });
      }
    });
    return sending;
  },

  continueDaily() {
    const { run, notice } = findRun(ctx, 'daily');
    if (run) set({ ...OPENED, ...playing(run) });
    else set({ dailySave: null, notice });
  },

  startPractice(run, node, fight = false) {
    set({
      ...playing(run),
      overlay: null,
      selection: null,
      pendingFuse: null,
      notice: null,
      practice: true,
      practiceNode: node ?? null,
      practiceFight: fight,
    });
  },

  continueRun() {
    const { run, notice } = findRun(ctx, 'run');
    if (run)
      set({
        ...playing(run),
        overlay: null,
        selection: null,
        notice: null,
        practice: false,
        practiceNode: null,
        practiceFight: false,
      });
    else set({ hasSave: false, notice });
  },

  toTitle() {
    set({
      muster: null,
      ...playing(null),
      overlay: null,
      selection: null,
      pendingFuse: null,
      practice: false,
      practiceNode: null,
      practiceFight: false,
    });
    get().init();
  },

  abandonRun() {
    const run = get().run;
    // A practice run (spec 0089) leaves the saved run and the history alone.
    if (get().practice) {
      set({
        ...playing(null),
        overlay: null,
        selection: null,
        pendingFuse: null,
        practice: false,
        practiceNode: null,
        practiceFight: false,
      });
      return;
    }
    if (run) giveUp(run, set, get);
    set({ ...playing(null), overlay: null, selection: null, pendingFuse: null });
  },

  dispatch(action) {
    const run = get().run;
    if (!run) return false;
    const r = applyAction(ctx, run, run.daily === undefined ? withFreshSeed(action) : action);
    if (!r.ok) {
      audio.play('deny');
      get().showToast(r.error);
      return false;
    }
    // Gold spent (spec 0041).
    if (r.state.gold < run.gold) audio.play('coin', { gain: 0.8 });
    // The run history (spec 0043): a finished fight, or the end of the run. Not for a practice run (spec 0089).
    if (!get().practice) {
      persist(r.state);
      recordStep(get().ctx, run, r.state, Date.now());
      if (r.state.daily !== undefined && r.state.phase.kind === 'ended' && run.phase.kind !== 'ended') {
        const had = get().dailyScores;
        const { total } = dailyScore(ctx, r.state);
        const dailyScores = endTry(had, r.state.daily, total, true, getPlatform().version);
        saveScores(dailyScores);
        set({ dailyScores, dailySave: null, dailyBest: total > (had[r.state.daily]?.best ?? 0) });
        void get().sendScores();
      }
      if (r.state.phase.kind === 'ended' && r.state.phase.outcome === 'victory') {
        const had = get().trial;
        const next = afterWin(had, run.trial ?? 0, maxTrial(ctx));
        saveTrial(next);
        set({ trial: next, openedTrial: next.unlocked > had.unlocked ? next.unlocked : null });
      }
      unlock(earned(ctx, run, r.state, get().dailyScores), get().showToast);
    }
    const phaseChanged = r.state.phase.kind !== run.phase.kind;
    // An inn's board slot (spec 0099).
    if (r.state.innSlots > run.innSlots) get().showToast('+1 board slot for the rest of the run');
    // A unit back from its quest, or wounded in a duel (spec 0059 step 3).
    const name = (def: string): string => ctx.content.db.units[def]?.name ?? def;
    const away = run.away;
    if (away && !r.state.away) {
      const atCamp = r.state.path[r.state.path.length - 1] === away.camp;
      const reward = away.due === 'reward' || (away.due === null && atCamp);
      get().showToast(`${name(away.unit.def)} is back from the quest${reward ? ', with its reward' : ''}`);
    }
    const hurt = r.state.units.find(
      (u) => u.wounded !== undefined && run.units.find((x) => x.uid === u.uid)?.wounded === undefined,
    );
    if (hurt) get().showToast(`${name(hurt.def)} is wounded`);
    if (action.type === 'smithyTrade' && run.phase.kind === 'smithy' && run.phase.ask) {
      const item = (id: string): string => ctx.content.db.items[id]?.name ?? id;
      get().showToast(`${item(run.phase.ask.id)} traded for ${item(run.phase.offers[action.index] ?? '')}`);
    }
    // What the beaten enemy left: a traveler's purse, an item (an elite, or every second battle), or both.
    if (run.phase.kind === 'battle' && r.state.phase.kind !== 'battle') {
      const { traveler, item, promised } = run.phase.reward;
      const ev = run.phase.fightEvent;
      const hired =
        run.phase.won && ev?.kind === 'traveler' && ev.side === 'player'
          ? { name: name(ev.unit), joined: r.state.stats.unitsPicked.length > run.stats.unitsPicked.length }
          : undefined;
      const spoils = spoilsText(
        {
          ...(traveler ? { traveler } : {}),
          ...(promised ? { promised } : {}),
          item: r.state.phase.kind === 'map' || r.state.phase.kind === 'spoils' ? item : null,
        },
        (id) => ctx.content.db.items[id]?.name ?? id,
        hired,
      );
      if (spoils) get().showToast(spoils);
    }
    // A unit that reached 3★ brought a trophy (spec 0161).
    const trophies = r.state.trophies ?? [];
    const trophy = r.state.act === run.act && trophies[run.trophies?.length ?? 0];
    if (trophy)
      get().showToast(
        `A 3★ unit joins the ranks, with a trophy: ${ctx.content.db.items[trophy]?.name ?? trophy}`,
      );
    // Spec 0098: a second loss in a row pays a little more.
    if (run.phase.kind === 'battle' && r.state.phase.kind !== 'battle' && run.phase.reward.lossStreak)
      get().showToast(`Loss streak: +${run.phase.reward.lossStreak} gold`);
    // Spec 0163: the Moneylender's interest.
    if (run.phase.kind === 'battle' && r.state.phase.kind !== 'battle' && run.phase.reward.interest)
      get().showToast(`Interest: +${run.phase.reward.interest} gold`);
    // The Surgeon's heal, on a won march fight.
    if (
      run.phase.kind === 'battle' &&
      r.state.phase.kind !== 'battle' &&
      run.phase.won &&
      !run.phase.context &&
      get().ctx.config.run.healOnWin > 0 &&
      r.state.health > run.health
    )
      get().showToast(`The Surgeon: +${r.state.health - run.health} health`);
    // Spec 0059 step 4: a bounty lost.
    if (run.bounty && !r.state.bounty) {
      const ph = run.phase;
      const paid = ph.kind === 'battle' && ph.won && ph.node === run.bounty.target;
      if (!paid)
        get().showToast(
          `The bounty is forfeit: you pay ${ctx.config.places.bounty.forfeit} gold or all you have`,
        );
    }
    // A practice place left (spec 0089): back on the map past it, so back to the testing area's places tab.
    // A practice fight (spec 0101): its result closed, won or lost (even a run it ended), so back to the
    // fights tab.
    const pn = get().practiceNode;
    const s2 = r.state;
    const fightDone = get().practiceFight && run.phase.kind === 'battle' && s2.phase.kind !== 'battle';
    if (
      get().practice &&
      (fightDone ||
        // A gate is never on the path (spec 0071): it counts once you are out of its site.
        (pn !== null &&
          (s2.path.includes(pn) || s2.takenGates.includes(pn)) &&
          s2.phase.kind === 'map' &&
          !s2.site &&
          !s2.evolution))
    ) {
      set({
        ...playing(null),
        overlay: 'testing',
        selection: null,
        pendingFuse: null,
        practice: false,
        practiceNode: null,
        practiceFight: false,
        testingTab: get().practiceFight ? 'fights' : 'places',
      });
      return true;
    }
    set({
      run: r.state,
      ...(phaseChanged ? { selection: null, pendingFuse: null } : {}),
      ...(r.state.phase.kind === 'ended'
        ? { overlay: null, ...(get().practice ? {} : { hasSave: false }) }
        : {}),
    });
    // The prisoner's place needs no result card: its outcome is a toast, and you are back on the map.
    const ph = r.state.phase;
    if (ph.kind === 'event' && ph.chosen !== null && ph.rolled?.kind === 'prisoner') {
      const unit = name(ph.rolled.unit);
      const joined =
        run.phase.kind === 'event' && eventChoices(get().ctx, run, run.phase)[ph.chosen]?.reward?.unit;
      // Nothing to say after Leave. A won fight with the warband filled meanwhile pays the unit out in gold.
      if (ph.fought === 'lost') get().showToast(`The guards hold. The ${unit} stays caged`);
      else if (ph.fought === 'won' && ph.spoils?.gold)
        get().showToast(`No room for the ${unit}: +${ph.spoils.gold} gold`);
      else if (ph.fought === 'won' || joined) get().showToast(`The ${unit} joins you`);
      return get().dispatch({ type: 'leaveNode' });
    }
    // Nor does the quest board: it says where the unit returns before you send one.
    if (ph.kind === 'event' && ph.chosen !== null && ph.rolled?.kind === 'quests')
      return get().dispatch({ type: 'leaveNode' });
    return true;
  },

  setOverlay(overlay) {
    set({ overlay, selection: null, pendingFuse: null });
  },

  select(selection) {
    set({ selection });
  },

  setPendingFuse(pendingFuse) {
    set({ pendingFuse });
  },

  showToast(toast) {
    clearTimeout(toastTimer);
    // Several things said in the same moment, as after a won fight: one toast with all of them.
    toastLines = toast ? [...toastLines, toast] : [];
    queueMicrotask(() => (toastLines = []));
    set({ toast: toast && toastLines.join(' · ') });
    if (toast) toastTimer = setTimeout(() => set({ toast: null }), 2600 + 1200 * (toastLines.length - 1));
  },
}));

/** The normal game's context: for content and for numbers no trial changes. Else use the store's `ctx`. */
export const gameCtx = ctx;
