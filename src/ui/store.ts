import { create } from 'zustand';
import {
  applyAction,
  dailyScore,
  eventChoices,
  forRun,
  loadSave,
  maxTrial,
  newDailyRun,
  newRun,
  OUTDATED,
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
import { endTry, readScores, startTry, type DailyScores } from './dailyScores';
import { listRuns, recordAbandon, recordStep, startRecord } from './history';
import { spoilsText } from './spoils';
import { createGameCtx } from '../content';
import { getPlatform } from '../platform';

const SAVE_SLOT = 'run';
/** The trials open to you (spec 0162), apart from the run so a new one never touches it. */
const TRIAL_SLOT = 'trial';
/** The daily run (spec 0164) is saved apart, so it never replaces your own run, and so are its scores. */
const DAILY_SLOT = 'daily';
const SCORES_SLOT = 'daily-scores';

const slotOf = (run: RunState): string => (run.daily === undefined ? SAVE_SLOT : DAILY_SLOT);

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
  readonly init: () => Promise<void>;
  /** At `trial`, else the one chosen. */
  readonly startNew: (seed?: number, trial?: number) => void;
  /** A run about to begin (spec 0163), waiting for its warlord. */
  readonly muster: { readonly seed: number; readonly trial: number } | null;
  readonly pickWarlord: (id: string) => void;
  /** The day of the unfinished daily run (spec 0164), if there is one. */
  readonly dailySave: string | null;
  readonly dailyScores: DailyScores;
  /** The daily that just ended beat your best of that day. */
  readonly dailyBest: boolean;
  readonly startDaily: (day: string) => void;
  readonly continueDaily: () => Promise<void>;
  /** Play a run from the testing area (spec 0089) without touching the saved run or the history. */
  readonly startPractice: (run: RunState, node?: NodeId, fight?: boolean) => void;
  readonly continueRun: () => Promise<void>;
  readonly toTitle: () => void;
  /** Delete the saved run and go back to the title (spec 0042). */
  readonly abandonRun: () => Promise<void>;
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

/** A run and the numbers it plays with, always set together. */
const playing = (run: RunState | null): Pick<GameStore, 'run' | 'ctx'> => ({
  run,
  ctx: forRun(ctx, run),
});

function saveTrial(p: TrialProgress): void {
  void getPlatform().saves.save(TRIAL_SLOT, JSON.stringify(p));
}

function saveScores(s: DailyScores): void {
  void getPlatform().saves.save(SCORES_SLOT, JSON.stringify(s));
}

function persist(run: RunState): void {
  const platform = getPlatform();
  if (run.phase.kind === 'ended') void platform.saves.remove(slotOf(run));
  else void platform.saves.save(slotOf(run), serializeSave(run, platform.now()));
}

/** The title notice for a save that couldn't be loaded; an older version's save gets its own words. */
function dropNotice(reason: string, then: string): string {
  if (reason === OUTDATED) return 'Your saved run was from an older version of the game, so it was dropped.';
  return `Your saved run couldn't be loaded (${reason})${then.startsWith('and') ? ' ' : '. '}${then}`;
}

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

  async init() {
    const wonBefore = listRuns().some((r) => r.outcome === 'victory');
    const progress = await getPlatform().saves.load(TRIAL_SLOT);
    set({ trial: readProgress(progress, maxTrial(ctx), wonBefore) });
    const daily = loadSave(ctx, await getPlatform().saves.load(DAILY_SLOT));
    set({
      dailyScores: readScores(await getPlatform().saves.load(SCORES_SLOT)),
      dailySave: daily.ok ? (daily.run.daily ?? null) : null,
    });
    const raw = await getPlatform().saves.load(SAVE_SLOT);
    if (!raw) return set({ hasSave: false });
    const r = loadSave(ctx, raw);
    if (r.ok) set({ hasSave: true });
    else {
      await getPlatform().saves.remove(SAVE_SLOT);
      set({ hasSave: false, notice: dropNotice(r.reason, 'and was discarded.') });
    }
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
    const run = newRun(ctx, muster.seed, 0, muster.trial, id);
    persist(run);
    startRecord(run, Date.now());
    set({ ...OPENED, ...playing(run), hasSave: true });
  },

  startDaily(day) {
    const run = newDailyRun(ctx, day);
    persist(run);
    startRecord(run, Date.now());
    const dailyScores = startTry(get().dailyScores, day);
    saveScores(dailyScores);
    set({ ...OPENED, ...playing(run), dailyScores, dailySave: day });
  },

  async continueDaily() {
    const r = loadSave(ctx, await getPlatform().saves.load(DAILY_SLOT));
    if (r.ok) set({ ...OPENED, ...playing(r.run) });
    else {
      await getPlatform().saves.remove(DAILY_SLOT);
      set({ dailySave: null, notice: dropNotice(r.reason, 'and was discarded.') });
    }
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

  async continueRun() {
    const raw = await getPlatform().saves.load(SAVE_SLOT);
    const r = loadSave(ctx, raw);
    if (r.ok)
      set({
        ...playing(r.run),
        overlay: null,
        selection: null,
        notice: null,
        practice: false,
        practiceNode: null,
        practiceFight: false,
      });
    else {
      await getPlatform().saves.remove(SAVE_SLOT);
      set({ hasSave: false, notice: dropNotice(r.reason, 'Starting fresh.') });
      get().startNew();
    }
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
    void get().init();
  },

  async abandonRun() {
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
    if (run) {
      recordAbandon(run, Date.now());
      await getPlatform().saves.remove(slotOf(run));
      // A daily given up counts for what it reached (spec 0164).
      if (run.daily !== undefined) {
        const dailyScores = endTry(get().dailyScores, run.daily, dailyScore(ctx, run).total);
        saveScores(dailyScores);
        set({ dailyScores, dailySave: null });
      } else set({ hasSave: false });
    }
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
        const dailyScores = endTry(had, r.state.daily, total);
        saveScores(dailyScores);
        set({ dailyScores, dailySave: null, dailyBest: total > (had[r.state.daily]?.best ?? 0) });
      }
      if (r.state.phase.kind === 'ended' && r.state.phase.outcome === 'victory') {
        const had = get().trial;
        const next = afterWin(had, run.trial ?? 0, maxTrial(ctx));
        saveTrial(next);
        set({ trial: next, openedTrial: next.unlocked > had.unlocked ? next.unlocked : null });
      }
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
    // What the beaten enemy left: a traveler's purse, an item (an elite, or every second battle), or both.
    if (run.phase.kind === 'battle' && r.state.phase.kind !== 'battle') {
      const { traveler, item, promised } = run.phase.reward;
      const spoils = spoilsText(
        {
          ...(traveler ? { traveler } : {}),
          ...(promised ? { promised } : {}),
          item: r.state.phase.kind === 'map' || r.state.phase.kind === 'spoils' ? item : null,
        },
        (id) => ctx.content.db.items[id]?.name ?? id,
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
    set({ toast });
    if (toast) toastTimer = setTimeout(() => set({ toast: null }), 2600);
  },
}));

/** The normal game's context: for content and for numbers no trial changes. Else use the store's `ctx`. */
export const gameCtx = ctx;
