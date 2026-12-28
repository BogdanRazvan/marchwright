import { maxTrial } from '../trial';
import { forRun, warlordDef } from '../warlord';
import type { GameCtx } from '../context';
import { isDay } from '../daily';
import { drawGods } from '../gods';
import { RNG_STREAMS } from '../rng';
import { BREAKS, convertRun } from './migrations';
import { upgradeSiege } from './siege';
import { isPlaceGame, PLACE_GAME_IDS, rulesOf } from '../minigames/placeGames';
import { RUN_STATE_VERSION, type PlaceGame, type RunState, type SaveFile } from './types';

export function serializeSave(run: RunState, savedAt: number): string {
  const file: SaveFile = { version: RUN_STATE_VERSION, savedAt, run };
  return JSON.stringify(file);
}

export type LoadResult =
  /** `from` is the version it was saved by. */
  | { readonly ok: true; readonly run: RunState; readonly savedAt: number; readonly from: number }
  /** `branch`: for `OUTDATED`, the Steam branch that still opens it, if one does. */
  | { readonly ok: false; readonly reason: string; readonly branch?: string };

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Why an older save can't be opened: a version on the way has no conversion. The UI has its own notice for it. */
export const OUTDATED = 'outdated';
/** The save is from a newer version of the game, which can still open it. */
export const NEWER = 'newer';

/**
 * Parse and sanity-check a save. Never throws. A save from an older version is converted step by step
 * (`migrations.ts`, spec 0165) and then checked like any other.
 */
export function loadSave(ctx: GameCtx, json: string | null): LoadResult {
  if (!json) return { ok: false, reason: 'no save' };
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, reason: 'corrupt save (not JSON)' };
  }
  if (!isObj(raw) || !isObj(raw.run) || typeof raw.savedAt !== 'number')
    return { ok: false, reason: 'corrupt save' };
  let run: unknown;
  const from = raw.run.version;
  if (typeof from !== 'number' || !Number.isInteger(from)) return { ok: false, reason: 'corrupt save' };
  if (from > RUN_STATE_VERSION) return { ok: false, reason: NEWER };
  try {
    const converted = convertRun(raw.run, from, RUN_STATE_VERSION);
    if ('stuckAt' in converted) {
      const branch = BREAKS[converted.stuckAt];
      return { ok: false, reason: OUTDATED, ...(branch !== undefined ? { branch } : {}) };
    }
    run = converted.run;
  } catch {
    return { ok: false, reason: `invalid save: version ${from} did not convert` };
  }
  // Spec 0162: the run is checked by the rules of its own trial.
  const n = isObj(run) ? (run.trial ?? 0) : 0;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > maxTrial(ctx))
    return { ok: false, reason: 'invalid save: trial' };
  const led = isObj(run) ? run.warlord : undefined;
  if (led !== undefined && !(typeof led === 'string' && warlordDef(ctx.config, led)))
    return { ok: false, reason: 'invalid save: warlord' };
  if (isObj(run) && run.daily !== undefined && !isDay(run.daily))
    return { ok: false, reason: 'invalid save: daily' };
  const own = forRun(ctx, { trial: n, ...(led !== undefined ? { warlord: led } : {}) });
  upgradeOldSiege(own, run);
  leaveOldSmithy(run);
  // Spec 0173: a run from before the gods meets the two its seed draws.
  if (isObj(run) && run.gods === undefined && typeof run.seed === 'number')
    run.gods = drawGods(own, run.seed);
  const problem = checkRun(own, run);
  if (problem) return { ok: false, reason: `invalid save: ${problem}` };
  return { ok: true, run: run as RunState, savedAt: raw.savedAt, from };
}

/**
 * A save made during an old style siege (three waves, spec 0059) carries on as the three fights (spec 0104,
 * AC-19): the fight matching the waves won, its fights rolled again, the gold it banked paid out.
 */
function upgradeOldSiege(ctx: GameCtx, run: unknown): void {
  if (!isObj(run) || !isObj(run.phase) || !isObj(run.map) || typeof run.seed !== 'number') return;
  const ph = run.phase;
  const holder: Record<string, unknown> | null = ph.kind === 'siege' ? ph : isObj(ph.siege) ? ph.siege : null;
  if (!holder || !Array.isArray(holder.waves) || typeof holder.node !== 'string') return;
  const banked = isObj(holder.banked) && typeof holder.banked.gold === 'number' ? holder.banked.gold : 0;
  const up = upgradeSiege(ctx, run as unknown as RunState, {
    node: holder.node,
    wave: typeof holder.wave === 'number' ? holder.wave : 0,
    lost: holder.lost === true,
    banked: { gold: banked },
  });
  if (!up) return;
  if (typeof run.gold === 'number') run.gold += up.gold;
  if (ph.kind === 'siege') run.phase = { kind: 'siege', ...up.siege };
  else ph.siege = up.siege;
}

/** A save made in the smithy that sold and reforged (spec 0161) carries on from the map, past it. */
function leaveOldSmithy(run: unknown): void {
  if (isObj(run) && isObj(run.phase) && run.phase.kind === 'smithy' && 'reforges' in run.phase)
    run.phase = { kind: 'map' };
}

const PHASES = new Set([
  'map',
  'actCleared',
  'prepare',
  'battle',
  'pit',
  'event',
  'rest',
  'inn',
  'treasure',
  'smithy',
  'spoils',
  'detour',
  'siege',
  'siegePrize',
  'bossPrize',
  'minigame',
  'ended',
]);

const MINIGAME_KINDS = new Set(['wager', 'pit', 'bones', 'memory', 'catapult', ...PLACE_GAME_IDS]);

/** Structural and referential checks: enough to guarantee the UI and reducer won't crash on it. */
function checkRun(ctx: GameCtx, v: unknown): string | null {
  if (!isObj(v)) return 'not an object';
  if (v.version !== RUN_STATE_VERSION) return 'version';
  for (const k of ['seed', 'act', 'health', 'gold', 'nextUid'] as const)
    if (typeof v[k] !== 'number' || !Number.isFinite(v[k])) return `field ${k}`;
  if (!ctx.content.db.acts[v.act as number]) return 'unknown act';
  // Spec 0032: the run pool names only lines and factions the content still has.
  const pool = v.pool;
  if (
    !isObj(pool) ||
    !Array.isArray(pool.lines) ||
    !Array.isArray(pool.factions) ||
    pool.lines.some((id) => typeof id !== 'string' || !ctx.content.db.units[id]) ||
    pool.factions.some((id) => typeof id !== 'string' || !ctx.content.db.traits[id])
  )
    return 'pool';
  if (!isObj(v.rng) || RNG_STREAMS.some((n) => typeof (v.rng as Record<string, unknown>)[n] !== 'number'))
    return 'rng';
  if (!isObj(v.map) || !isObj(v.map.nodes) || !Array.isArray(v.map.start)) return 'map';
  const nodes = v.map.nodes;
  // Spec 0173.
  const isGod = (id: unknown): boolean => typeof id === 'string' && ctx.content.db.traits[id]?.kind === 'god';
  if (!Array.isArray(v.gods) || !v.gods.every(isGod)) return 'gods';
  if (
    v.dice !== undefined &&
    !(
      isObj(v.dice) &&
      Array.isArray(v.dice.faces) &&
      v.dice.faces.every((f) => typeof f === 'number' && !!ctx.config.gods.dice[f])
    )
  )
    return 'dice';
  if (!Array.isArray(v.path) || v.path.some((p) => typeof p !== 'string' || !(p in nodes))) return 'path';
  if (!Array.isArray(v.units)) return 'units';
  for (const u of v.units) {
    if (!isObj(u) || typeof u.uid !== 'number' || typeof u.def !== 'string' || !ctx.content.db.units[u.def])
      return 'unit';
    if (!Array.isArray(u.items) || u.items.some((i) => typeof i !== 'string' || !ctx.content.db.items[i]))
      return 'unit items';
    if (!isObj(u.slot) || (u.slot.kind !== 'board' && u.slot.kind !== 'bench')) return 'unit slot';
    if (!isObj(u.bonus)) return 'unit bonus';
    if (u.god !== undefined && !isGod(u.god)) return 'unit god';
  }
  if (
    !Array.isArray(v.inventory) ||
    v.inventory.some((i) => typeof i !== 'string' || !ctx.content.db.items[i])
  )
    return 'inventory';
  if (
    v.blessings !== undefined &&
    (!Array.isArray(v.blessings) ||
      v.blessings.some((b) => !isObj(b) || !isObj(b.stats) || typeof b.fights !== 'number' || b.fights < 1))
  )
    return 'blessings';
  const OMENS = ['harder', 'foeJoins', 'tithe', 'skip', 'bossHp', 'shopTax'];
  if (
    v.omens !== undefined &&
    (!Array.isArray(v.omens) || v.omens.some((o) => !isObj(o) || !OMENS.includes(String(o.kind))))
  )
    return 'omens';
  if (!Array.isArray(v.seenEvents)) return 'seenEvents';
  if (!Array.isArray(v.seenQuests)) return 'seenQuests';
  if (v.away !== null) {
    const a = v.away;
    if (!isObj(a) || !isObj(a.unit) || typeof a.unit.def !== 'string' || !ctx.content.db.units[a.unit.def])
      return 'away';
    if (typeof a.quest !== 'string' || !ctx.content.db.quests[a.quest]) return 'away quest';
  }
  // Spec 0059 step 4: the open bounty.
  if (v.bounty !== null && !(isObj(v.bounty) && String(v.bounty.target) in nodes)) return 'bounty';
  // Spec 0071: gates taken, and the site you stand in.
  const place = (id: unknown): Record<string, unknown> | null => {
    const n = typeof id === 'string' ? nodes[id] : undefined;
    return isObj(n) ? n : null;
  };
  if (!Array.isArray(v.takenGates) || v.takenGates.some((g) => place(g)?.type !== 'excursion'))
    return 'takenGates';
  const phaseNode = isObj(v.phase) && typeof v.phase.node === 'string' ? place(v.phase.node) : null;
  if (v.site === null) {
    // A place inside a site is open only while you stand in it.
    if (isObj(phaseNode?.site)) return 'site phase';
  } else {
    const st = v.site;
    const sites = isObj(v.map.sites) ? v.map.sites : null;
    const def = isObj(st) && typeof st.gate === 'string' && sites ? sites[st.gate] : undefined;
    if (!isObj(st) || !isObj(def) || !Array.isArray(def.first)) return 'site';
    if (!v.takenGates.includes(st.gate) || st.from !== v.path[v.path.length - 1]) return 'site from';
    const scouts = ctx.content.db.acts[v.act as number]?.map.sites?.scouts ?? 0;
    if (!Number.isInteger(st.scouts) || (st.scouts as number) < 0 || (st.scouts as number) > scouts)
      return 'site scouts';
    // The site path is a walk from a depth 1 place, each step on a road out of the one before.
    if (!Array.isArray(st.path)) return 'site path';
    let prev: Record<string, unknown> | null = null;
    for (const p of st.path) {
      const n = place(p);
      if (!isObj(n?.site) || n.site.gate !== st.gate) return 'site path';
      const ok = prev === null ? def.first.includes(p) : Array.isArray(prev.next) && prev.next.includes(p);
      if (!ok) return 'site path';
      prev = n;
    }
    if (isObj(phaseNode?.site) && v.phase && isObj(v.phase) && v.phase.node !== st.path[st.path.length - 1])
      return 'site phase';
  }
  // Spec 0059 steps 5 and 6: minigames played, and a minigame in progress.
  if (!Array.isArray(v.seenMinigames) || v.seenMinigames.some((g) => !MINIGAME_KINDS.has(String(g))))
    return 'seenMinigames';
  if (isObj(v.phase) && v.phase.kind === 'minigame') {
    const mg = v.phase;
    if (!MINIGAME_KINDS.has(String(mg.game))) return 'minigame game';
    if (!isObj(mg.setup) || mg.setup.game !== mg.game) return 'minigame setup';
    if (
      mg.setup.game === 'memory' &&
      (!Array.isArray(mg.setup.cards) || mg.setup.cards.some((c) => !ctx.content.db.units[String(c)]))
    )
      return 'minigame cards';
    // Each game's own lists, so a truncated save is dropped instead of breaking its panel.
    const su = mg.setup;
    const list = (x: unknown, ok: (e: unknown) => boolean): boolean => Array.isArray(x) && x.every(ok);
    const num = (e: unknown): boolean => typeof e === 'number' && Number.isFinite(e);
    const team = (e: unknown): boolean => list(e, (u) => isObj(u) && !!ctx.content.db.units[String(u.def)]);
    const fine: Record<string, () => boolean> = {
      wager: () => list(su.sides, team),
      pit: () =>
        list(su.fighters, (u) => !!ctx.content.db.units[String(u)]) &&
        list(su.items, (i) => !!ctx.content.db.items[String(i)]) &&
        (su.first === 'you' || su.first === 'them'),
      bones: () => list(su.rolls, num),
      memory: () => true,
      catapult: () => num(su.target) && list(su.wind, num),
    };
    const placeOk = isPlaceGame(String(su.game)) && rulesOf(su.game as PlaceGame).setupOk(su, ctx);
    if (!placeOk && !(fine[String(su.game)]?.() ?? false)) return 'minigame setup';
    const st = mg.state;
    if (isObj(st) && (['moves', 'prizes'] as const).some((k) => st[k] !== undefined && !Array.isArray(st[k])))
      return 'minigame state';
    if (!isObj(mg.state) || !['intro', 'playing', 'done'].includes(String(mg.state.stage)))
      return 'minigame state';
    // Spec 0105: a pit draft in progress must name picks inside the table.
    if (mg.game === 'pit' && isObj(mg.state) && mg.state.draft !== undefined) {
      const d = mg.state.draft;
      const fighters = Array.isArray(su.fighters) ? su.fighters.length : 0;
      const items = Array.isArray(su.items) ? su.items.length : 0;
      const picks = (p: unknown): boolean =>
        isObj(p) &&
        list(p.fighters, (i) => num(i) && (i as number) >= 0 && (i as number) < fighters) &&
        list(p.items, (i) => num(i) && (i as number) >= 0 && (i as number) < items);
      if (!isObj(d) || !picks(d.you) || !picks(d.them) || (d.turn !== 'you' && d.turn !== 'them'))
        return 'pit draft';
    }
  }
  if (isObj(v.phase) && v.phase.kind === 'siege') {
    const sg = v.phase;
    if (typeof sg.fight !== 'number' || sg.fight < 0 || sg.fight > 3) return 'siege fight';
    if (!Array.isArray(sg.fights) || sg.fights.some((f) => !isObj(f) || !Array.isArray(f.enemy)))
      return 'siege fights';
  }
  // Spec 0153: a boss about to fight, or fighting, has three different skills of its five. None is an older save.
  const foes: unknown[] = [];
  const add = (team: unknown): void => {
    if (Array.isArray(team)) for (const u of team as unknown[]) foes.push(u);
  };
  if (isObj(v.phase)) {
    add(v.phase.enemy);
    if (isObj(v.phase.input)) add(v.phase.input.enemy);
  }
  const want = ctx.config.battle.bossPhasesPct.length + 1;
  for (const u of foes) {
    if (!isObj(u) || u.skills === undefined) continue;
    const own = ctx.content.db.units[String(u.def)]?.bossSkills?.map((k) => k.id) ?? [];
    const ids: unknown[] = Array.isArray(u.skills) ? u.skills : [];
    if (ids.length !== want || new Set(ids).size !== want || ids.some((k) => !own.includes(String(k))))
      return 'boss skills';
  }
  if (isObj(v.phase) && v.phase.kind === 'treasure') {
    const t = v.phase;
    if (typeof t.rarity !== 'number' || typeof t.gold !== 'number' || !Array.isArray(t.items))
      return 'treasure';
  }
  // Specs 0161, 0172: a smithy's trade, an elite's spoils, the trophies of this act.
  const isItem = (i: unknown): boolean => typeof i === 'string' && !!ctx.content.db.items[i];
  if (isObj(v.phase) && v.phase.kind === 'smithy') {
    const { ask, offers } = v.phase;
    if (!Array.isArray(offers) || !offers.every(isItem)) return 'smithy';
    if (ask !== null && !(isObj(ask) && isItem(ask.id) && isObj(ask.at) && offers.length))
      return 'smithy ask';
  }
  if (isObj(v.phase) && v.phase.kind === 'spoils') {
    const items = v.phase.items;
    if (!Array.isArray(items) || !items.length || !items.every(isItem)) return 'spoils';
  }
  if (v.trophies !== undefined && (!Array.isArray(v.trophies) || !v.trophies.every(isItem)))
    return 'trophies';
  if (isObj(v.phase) && (v.phase.kind === 'siegePrize' || v.phase.kind === 'bossPrize')) {
    const cards = v.phase.cards;
    if (typeof v.phase.gold !== 'number' || !Array.isArray(cards) || !cards.length) return 'prize';
    // A boss's prize leads to the next act (spec 0153).
    if (v.phase.kind === 'bossPrize' && !ctx.content.db.acts[(v.act as number) + 1]) return 'prize act';
    const known = (c: unknown): boolean =>
      isObj(c) &&
      ((c.kind === 'item' && typeof c.id === 'string' && !!ctx.content.db.items[c.id]) ||
        (c.kind === 'unit' && typeof c.id === 'string' && !!ctx.content.db.units[c.id]));
    if (!cards.every(known)) return 'prize cards';
  }
  if (
    isObj(v.phase) &&
    v.phase.kind === 'event' &&
    (typeof v.phase.event !== 'string' || !ctx.content.db.events[v.phase.event])
  )
    return 'event';
  if (
    isObj(v.phase) &&
    v.phase.kind === 'detour' &&
    (typeof v.phase.detour !== 'string' || !ctx.content.db.detours[v.phase.detour] || !isObj(v.phase.result))
  )
    return 'detour';
  if (typeof v.boughtSlots !== 'number' || v.boughtSlots < 0) return 'boughtSlots';
  if (typeof v.innSlots !== 'number' || v.innSlots < 0) return 'innSlots';
  if (v.evolution !== null) {
    const ev = v.evolution;
    if (!isObj(ev) || !Array.isArray(ev.options) || !Array.isArray(ev.uids)) return 'evolution';
    if (ev.options.some((o) => typeof o !== 'string' || !ctx.content.db.units[o])) return 'evolution options';
  }
  if (!isObj(v.phase) || typeof v.phase.kind !== 'string' || !PHASES.has(v.phase.kind)) return 'phase';
  if ('node' in v.phase && !(String(v.phase.node) in nodes)) return 'phase node';
  if (
    v.phase.kind === 'actCleared' &&
    !(v.phase.act === v.act && typeof v.act === 'number' && ctx.content.db.acts[v.act + 1])
  )
    return 'phase act';
  if (!isObj(v.stats) || !Array.isArray(v.stats.healthLostByFloor)) return 'stats';
  if (v.recruitRow !== null) {
    const row = v.recruitRow;
    if (!isObj(row) || typeof row.locked !== 'boolean' || !Array.isArray(row.offers)) return 'recruit row';
    if (row.offers.some((o) => !isObj(o) || typeof o.id !== 'string' || !ctx.content.db.units[o.id]))
      return 'recruit offers';
  }
  if (v.phase.kind === 'battle') {
    const r = v.phase.reward;
    if (!isObj(r)) return 'battle reward';
    if (r.spoils !== undefined && (!Array.isArray(r.spoils) || !r.spoils.every(isItem)))
      return 'battle spoils';
    if (r.promised !== undefined && !isItem(r.promised)) return 'battle promise';
  }
  if (v.phase.kind === 'battle' && v.phase.loss !== null && !isObj(v.phase.loss)) return 'battle loss';
  return null;
}
