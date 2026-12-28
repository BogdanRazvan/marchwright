import { validateLayout } from './terrain';
import type { GameConfig } from './config/types';
import type { EffectStep, TriggeredEffect } from './effects/types';
import {
  BATTLE_STYLES,
  type ContentDb,
  type ContentIndex,
  type EventOutcome,
  type ItemDef,
  type UnitDef,
} from './defs';
import type { ItemId, UnitId } from './ids';
import { maxBoardOf } from './run/acts';
import { atLevel } from './scalar';
import { renderTemplate, unknownMarks } from './text';

export function pairKey(a: ItemId, b: ItemId): string {
  return a < b ? `${a}+${b}` : `${b}+${a}`;
}

/** A recipe's inputs as a key: sorted, joined with '+' (spec 0102). Same as pairKey for two. */
export function recipeKey(inputs: readonly ItemId[]): string {
  return [...inputs].sort().join('+');
}

/** Whether any unlocked 1 star player unit has this rarity (it can be offered). */
function playerRarityHas(db: ContentDb, rarity: number): boolean {
  return Object.values(db.units).some(
    (u) => u.unlocked && u.pool === 'player' && u.stars === 1 && u.rarity === rarity,
  );
}

export class ContentError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(`Invalid content:\n- ${problems.join('\n- ')}`);
  }
}

/** Validate cross references and invariants, then build lookup indexes. Throws ContentError. */
export function buildContentIndex(db: ContentDb, config: GameConfig): ContentIndex {
  const p: string[] = [];
  const opts = { level: 1, ailments: config.ailments };

  const checkSteps = (where: string, steps: readonly EffectStep[]): void => {
    if (steps.length === 0) p.push(`${where}: no steps`);
    steps.forEach((s, i) => {
      if (s.effects.length === 0) p.push(`${where}: step ${i} has no effects`);
      if (i === 0 && s.target.kind === 'previous') p.push(`${where}: first step targets 'previous'`);
      if (s.pickOne && s.effects.length < 2) p.push(`${where}: step ${i} pickOne needs at least 2 effects`);
      if (i === 0 && s.needs) p.push(`${where}: step 0 needs a step before it`);
      const t = s.target;
      if ((t.kind === 'area' || t.kind === 'row') && t.max !== undefined && !(t.max >= 1))
        p.push(`${where}: step ${i} max must be at least 1`);
      for (const e of s.effects) {
        // One that fades again may be a unit of the roster (spec 0166, the Ink Colossus).
        if (e.type === 'summon' && e.fromFallenSec === undefined && db.units[e.unit]?.pool !== 'summon')
          p.push(`${where}: summons ${e.unit}, which is not a unit in the 'summon' pool`);
        if (e.type === 'summon' && e.max !== undefined && !(atLevel(e.max, 1) >= 1))
          p.push(`${where}: step ${i} summons at most none`);
        if (e.type === 'summon' && e.full && e.max === undefined)
          p.push(`${where}: step ${i} summon has full but no max`);
        if (e.type === 'ailment' && e.stacks !== undefined && !(atLevel(e.stacks, 1) >= 1))
          p.push(`${where}: step ${i} stacks must be at least 1`);
        // Hex deals nothing and poison's damage is fixed in config: neither names one.
        if (e.type === 'ailment' && e.element === 'poison' && e.dps !== undefined)
          p.push(`${where}: step ${i} gives poison its own damage; every stack deals the config's`);
        if (e.type === 'ailment' && e.element !== 'poison' && e.element !== 'hex' && e.dps === undefined)
          p.push(`${where}: step ${i} ${e.element} has no damage`);
        if (e.type === 'block' && !(atLevel(e.attacks, 1) >= 1))
          p.push(`${where}: step ${i} blocks no attacks`);
        if (e.type === 'knockback' && e.stunIfBlocked !== undefined && !(atLevel(e.stunIfBlocked, 1) > 0))
          p.push(`${where}: step ${i} stunIfBlocked must be positive`);
        if (e.type === 'later') checkSteps(`${where} step ${i} later`, e.steps);
        if (e.type === 'shield' && e.onBreak) checkSteps(`${where} step ${i} onBreak`, e.onBreak);
        if (e.type === 'swallow') checkSteps(`${where} step ${i} swallow`, e.steps);
        if (e.type === 'silence' && e.onFull) checkSteps(`${where} step ${i} onFull`, e.onFull);
        if (e.type === 'sweep' && (e.effects.length === 0 || !(e.reach >= 1)))
          p.push(`${where}: step ${i} sweep needs effects and a reach of at least 1`);
        if (e.type === 'hold' && !(atLevel(e.durationSec, 1) > 0))
          p.push(`${where}: step ${i} hold needs a duration above 0`);
        if (e.type === 'sleep' && e.wakes) checkSteps(`${where} step ${i} wakes`, e.wakes);
        if (e.type === 'tie' && e.effects.length === 0) p.push(`${where}: step ${i} tie needs effects`);
        if (
          e.type === 'zone' &&
          (e.effects.length === 0 || !(atLevel(e.pulses, 1) >= 1) || !(e.everySec > 0))
        )
          p.push(`${where}: step ${i} zone needs effects, pulses and everySec above 0`);
        if (e.type === 'root' && e.leaves && e.leaves.step.length === 0)
          p.push(`${where}: step ${i} the trap a root leaves needs step effects`);
        if (e.type === 'tunnel') checkSteps(`${where} step ${i} tunnel`, e.steps);
        if (e.type === 'chainLeap') checkSteps(`${where} step ${i} chainLeap`, e.steps);
        if (e.type === 'rune' && e.step.length === 0) p.push(`${where}: step ${i} rune needs step effects`);
        if (e.type === 'rune' && [...e.step, ...e.burst].some((x) => x.type === 'rune'))
          p.push(`${where}: step ${i} a rune cannot carve runes`);
        if (e.type === 'chasm' && (e.effects.length === 0 || !(atLevel(e.durationSec, 1) > 0)))
          p.push(`${where}: step ${i} chasm needs effects and a duration`);
      }
    });
  };
  const checkTriggers = (where: string, ts: readonly TriggeredEffect[] | undefined): void => {
    (ts ?? []).forEach((t, i) => {
      checkSteps(`${where} trigger ${i}`, t.steps);
      if (t.trigger === 'onInterval' && !(t.intervalSec && t.intervalSec > 0))
        p.push(`${where} trigger ${i}: onInterval needs intervalSec > 0`);
      if (t.trigger === 'onLowHealth' && !(t.hpThreshold && t.hpThreshold > 0 && t.hpThreshold < 1))
        p.push(`${where} trigger ${i}: onLowHealth needs hpThreshold in (0, 1)`);
      if (t.chance !== undefined && (t.chance <= 0 || t.chance > 1))
        p.push(`${where} trigger ${i}: chance out of range`);
      for (const k of ['everyN', 'perUnitLimit', 'minDistance'] as const)
        if (t[k] !== undefined && !((t[k] ?? 0) >= 1))
          p.push(`${where} trigger ${i}: ${k} must be at least 1`);
      if (t.cooldownSec !== undefined && !(t.cooldownSec > 0))
        p.push(`${where} trigger ${i}: cooldownSec must be positive`);
      if (
        (t.allyRanged || t.fromMelee) &&
        t.trigger !== 'onAllyAttacked' &&
        t.trigger !== 'onDamaged' &&
        !(t.trigger === 'onDodge' && !t.allyRanged)
      )
        p.push(
          `${where} trigger ${i}: fromMelee and allyRanged filter onDamaged, onAllyAttacked or (fromMelee) onDodge only`,
        );
      if (t.allyFaction !== undefined && t.trigger !== 'onAllyAttacked')
        p.push(`${where} trigger ${i}: allyFaction filters onAllyAttacked only`);
      if (t.ownBlows && t.trigger !== 'onAttackHit')
        p.push(`${where} trigger ${i}: ownBlows filters onAttackHit only`);
      if (t.onMyTarget && t.trigger !== 'onAllyHit')
        p.push(`${where} trigger ${i}: onMyTarget filters onAllyHit only`);
      if (t.sameTarget && !t.everyN) p.push(`${where} trigger ${i}: sameTarget needs everyN`);
      if (
        t.targetHas !== undefined &&
        t.trigger !== 'onAttack' &&
        t.trigger !== 'onAttackHit' &&
        t.trigger !== 'onAbilityHit' &&
        t.trigger !== 'onEnemyDeath' &&
        t.trigger !== 'onAllyHit' &&
        t.trigger !== 'onKill' &&
        t.trigger !== 'onEnemyMiss' &&
        t.trigger !== 'onAllyDeath'
      )
        p.push(
          `${where} trigger ${i}: targetHas filters onAttack, onAttackHit, onAbilityHit, onAllyHit, onKill, onEnemyMiss, onEnemyDeath or onAllyDeath only`,
        );
    });
  };

  for (const [key, a] of Object.entries(db.abilities)) {
    if (a.id !== key) p.push(`ability ${key}: id mismatch`);
    checkSteps(`ability ${key}`, a.steps);
    if (a.everyAttacks !== undefined && !(a.everyAttacks >= 1))
      p.push(`ability ${key}: everyAttacks must be at least 1`);
    if (a.maxCasts !== undefined && !(a.maxCasts >= 1)) p.push(`ability ${key}: maxCasts must be at least 1`);
    const r = renderTemplate(a.description, a, 'ability', opts);
    if (!r.ok) p.push(`ability ${key}: ${r.error}`);
    for (const k of unknownMarks(a.description)) p.push(`ability ${key}: unknown keyword mark [${k}:]`);
  }

  for (const [key, t] of Object.entries(db.traits)) {
    if (t.id !== key) p.push(`trait ${key}: id mismatch`);
    if (t.thresholds.length === 0) p.push(`trait ${key}: no thresholds`);
    let last = 0;
    t.thresholds.forEach((th, i) => {
      if (th.count <= last) p.push(`trait ${key}: thresholds must ascend`);
      const maxBoard = maxBoardOf(config, db.acts);
      if (th.count < 1 || th.count > maxBoard)
        p.push(`trait ${key}: threshold ${th.count} outside 1..${maxBoard}`);
      last = th.count;
      if (th.god && t.kind !== 'god') p.push(`trait ${key} threshold ${i}: only a god has a god rule`);
      checkTriggers(`trait ${key} threshold ${i}`, th.triggers);
      if (th.cannon && db.units[th.cannon.unit]?.pool !== 'summon')
        p.push(`trait ${key} threshold ${i}: cannon ${th.cannon.unit} is not in the 'summon' pool`);
      const r = renderTemplate(th.description, th, 'triggers', opts);
      if (!r.ok) p.push(`trait ${key} threshold ${i}: ${r.error}`);
    });
  }

  for (const d of config.gods.dice) {
    const r = renderTemplate(d.text, d, 'triggers', opts);
    if (!r.ok) p.push(`die ${d.id}: ${r.error}`);
    for (const m of unknownMarks(d.text)) p.push(`die ${d.id}: unknown keyword mark [${m}:]`);
  }

  // An act boss's skills (spec 0153): five different ones, each on a timer, and nothing else to cast.
  const checkBoss = (key: string, u: UnitDef): void => {
    const skills = u.bossSkills ?? [];
    if (skills.length !== 5) p.push(`unit ${key}: a boss needs exactly 5 skills, has ${skills.length}`);
    if (new Set(skills.map((k) => k.id)).size !== skills.length)
      p.push(`unit ${key}: two boss skills share an id`);
    if (u.stats.maxMana > 0) p.push(`unit ${key}: a boss with skills has no mana`);
    if (u.passive) p.push(`unit ${key}: a boss with skills has no passive`);
    for (const k of skills) {
      const w = `unit ${key} boss skill ${k.id}`;
      if (!(k.everySec > 0)) p.push(`${w}: everySec must be above 0`);
      checkSteps(w, k.steps);
      const r = renderTemplate(k.description, k, 'ability', opts);
      if (!r.ok) p.push(`${w}: ${r.error}`);
      for (const m of unknownMarks(k.description)) p.push(`${w}: unknown keyword mark [${m}:]`);
    }
  };
  const checkUnit = (key: string, u: UnitDef): void => {
    if (u.bossSkills) checkBoss(key, u);
    if (u.id !== key) p.push(`unit ${key}: id mismatch`);
    if (!db.abilities[u.ability]) p.push(`unit ${key}: unknown ability ${u.ability}`);
    const called = u.passive?.piece?.promoteCalls;
    if (called !== undefined && !db.units[called])
      p.push(`unit ${key}: promotion calls unknown unit ${called}`);
    const wolfSkill = u.passive?.wolf?.ability;
    if (wolfSkill !== undefined && !db.abilities[wolfSkill])
      p.push(`unit ${key}: unknown wolf ability ${wolfSkill}`);
    const f = db.traits[u.faction];
    if (!f || f.kind !== 'faction') p.push(`unit ${key}: unknown faction ${u.faction}`);
    if (u.class !== undefined && db.traits[u.class]?.kind !== 'class')
      p.push(`unit ${key}: unknown class ${u.class}`);
    if (u.pool === 'player' && u.class === undefined) p.push(`unit ${key}: a player unit needs a class`);
    // Content files are plain data: check styles at runtime, not only through the type.
    const styles: readonly string[] = Array.isArray(u.styles) ? u.styles : [];
    if (styles.length === 0) p.push(`unit ${key}: needs at least one style`);
    styles.forEach((s, i) => {
      if (!(BATTLE_STYLES as readonly string[]).includes(s)) p.push(`unit ${key}: unknown style ${s}`);
      else if (styles.indexOf(s) !== i) p.push(`unit ${key}: style ${s} listed twice`);
    });
    if (!Number.isInteger(u.stars) || u.stars < 1 || u.stars > config.units.maxStars)
      p.push(`unit ${key}: stars ${u.stars} outside 1..${config.units.maxStars}`);
    if (!Number.isInteger(u.rarity) || u.rarity < 1 || u.rarity > config.units.rarities.length)
      p.push(`unit ${key}: rarity ${u.rarity} is not in config.units.rarities`);
    if (u.evolvesInto.length > 2) p.push(`unit ${key}: at most two upgrade choices`);
    if (u.pool === 'player' && u.stars < config.units.maxStars && u.evolvesInto.length === 0 && !u.lineEnds)
      p.push(
        `unit ${key}: a ${u.stars} star player unit needs an upgrade (or lineEnds, if its line stops here)`,
      );
    if (u.lineEnds && u.evolvesInto.length > 0) p.push(`unit ${key}: lineEnds but it has an upgrade`);
    if (!(u.cost > 0)) p.push(`unit ${key}: cost must be positive`);
    for (const to of u.evolvesInto) {
      const t = db.units[to];
      if (!t) p.push(`unit ${key}: evolves into unknown unit ${to}`);
      else {
        if (t.stars !== u.stars + 1) p.push(`unit ${key}: evolution ${to} must be exactly one star higher`);
        if (t.rarity !== u.rarity) p.push(`unit ${key}: evolution ${to} must keep its rarity`);
        if (t.faction !== u.faction) p.push(`unit ${key}: evolution ${to} must keep faction`);
        if (t.class !== u.class) p.push(`unit ${key}: evolution ${to} must keep class`);
      }
    }
    const st = { ...config.battle.defaultStats, ...u.stats };
    if (st.maxHp <= 0 || st.attackSpeed <= 0 || st.range < 1) p.push(`unit ${key}: bad stats`);
    if (!(st.turnSpeed > 0)) p.push(`unit ${key}: turnSpeed must be positive`);
    if (st.armor < 0 || st.magicResist < 0 || st.maxMana < 0 || st.moveSpeed < 0 || st.startingMana < 0)
      p.push(`unit ${key}: armor, magicResist, mana and moveSpeed must not be negative`);
    if (u.stars >= config.units.maxStars && u.evolvesInto.length > 0)
      p.push(`unit ${key}: a ${u.stars} star unit cannot evolve further`);
    if (u.passive) {
      checkTriggers(`unit ${key} passive`, u.passive.triggers);
      const out = u.passive.eject;
      if (out) {
        if (db.units[out.unit]?.pool !== 'summon')
          p.push(`unit ${key} passive: ejects ${out.unit}, which is not a unit in the 'summon' pool`);
        if (out.steps) checkSteps(`unit ${key} eject`, out.steps);
      }
      const r = renderTemplate(u.passive.description, u.passive, 'triggers', opts);
      if (!r.ok) p.push(`unit ${key} passive: ${r.error}`);
      for (const k of unknownMarks(u.passive.description))
        p.push(`unit ${key} passive: unknown keyword mark [${k}:]`);
    }
  };
  for (const [key, u] of Object.entries(db.units)) checkUnit(key, u);

  const checkItem = (key: string, it: ItemDef): void => {
    if (it.id !== key) p.push(`item ${key}: id mismatch`);
    if (!Number.isInteger(it.tier) || it.tier < 1) p.push(`item ${key}: bad tier`);
    checkTriggers(`item ${key}`, it.triggers);
    const r = renderTemplate(it.description, it, 'triggers', opts);
    if (!r.ok) p.push(`item ${key}: ${r.error}`);
  };
  for (const [key, it] of Object.entries(db.items)) checkItem(key, it);

  const recipeByPair = new Map<string, ItemId>();
  const recipeByKey = new Map<string, ItemId>();
  const buildsFrom = new Map<ItemId, readonly ItemId[]>();
  const buildsInto = new Map<ItemId, { others: ItemId[]; output: ItemId }[]>();
  for (const r of db.recipes) {
    const k = recipeKey(r.inputs);
    const ins = r.inputs.map((id) => db.items[id]);
    const out = db.items[r.output];
    if (r.inputs.length < 2 || r.inputs.length > 3) p.push(`recipe ${k}: needs 2 or 3 inputs`);
    if (ins.some((i) => !i) || !out) {
      p.push(`recipe ${k}->${r.output}: unknown item`);
      continue;
    }
    if (out.tier !== Math.max(...ins.map((i) => i?.tier ?? 0)) + 1)
      p.push(`recipe ${k}->${r.output}: output tier must be max(input tiers) + 1`);
    if (recipeByKey.has(k)) p.push(`recipe ${k}: duplicate inputs`);
    if (buildsFrom.has(r.output)) p.push(`recipe ${k}: ${r.output} already has a recipe`);
    recipeByKey.set(k, r.output);
    if (r.inputs.length === 2) recipeByPair.set(k, r.output);
    buildsFrom.set(r.output, r.inputs);
    // Each distinct input lists the recipe once, with the rest of the inputs as its other parts.
    for (const from of new Set(r.inputs)) {
      const others = [...r.inputs];
      others.splice(others.indexOf(from), 1);
      const list = buildsInto.get(from) ?? [];
      list.push({ others, output: r.output });
      buildsInto.set(from, list);
    }
  }
  for (const it of Object.values(db.items))
    if (it.relic) {
      if (buildsFrom.has(it.id) || buildsInto.has(it.id)) p.push(`item ${it.id}: a relic is in a recipe`);
    } else if (it.tier > 1 && !buildsFrom.has(it.id))
      p.push(`item ${it.id}: tier ${it.tier} item has no recipe`);

  for (const [key, ev] of Object.entries(db.events)) {
    if (ev.id !== key) p.push(`event ${key}: id mismatch`);
    // A place event (spec 0059) makes its choices from what it rolls; it needs a roll instead.
    if (ev.place !== undefined) {
      if (!ev.roll) p.push(`event ${key}: a place event needs a roll`);
      if (db.acts.some((a) => a.eventPool.includes(key)))
        p.push(`event ${key}: a place event is in an event pool`);
      continue;
    }
    // Spec 0109: an event in a pool always offers 2 to 4 cards (a rolled event adds its own).
    const rolledCards =
      ev.roll?.kind === 'forge' ? 2 : ev.roll?.kind === 'crates' ? (ev.crates?.length ?? 0) : 0;
    const cards = ev.choices.length + rolledCards;
    const pooled = db.acts.some((a) => a.eventPool.includes(key));
    if (pooled && (cards < 2 || cards > 4)) p.push(`event ${key}: has ${cards} cards, needs 2 to 4`);
    if (!pooled && cards < 1 && ev.roll?.kind !== 'gods') p.push(`event ${key}: needs a choice`);
    if (!ev.roll && pooled && !ev.choices.some((c) => !c.requires))
      p.push(`event ${key}: needs a choice without requirements`);
    if (ev.roll?.kind === 'crates' && (ev.crates?.length ?? 0) < 2) p.push(`event ${key}: needs crates`);
    const outcomes = [
      ...ev.choices.flatMap((c) => c.outcomes),
      ...(ev.crates ?? []).flatMap((c) => c.outcomes),
    ];
    for (const o of outcomes) checkOutcome(db, `event ${key}`, o, p);
  }

  // Detours (spec 0096): each says what happens, and a random item needs items of its tier.
  for (const [key, d] of Object.entries(db.detours)) {
    if (d.id !== key) p.push(`detour ${key}: id mismatch`);
    if (d.outcomes.length === 0) p.push(`detour ${key}: no outcome`);
    for (const o of d.outcomes)
      if (o.kind === 'randomItem' && itemsOfTier(db, o.tier) === 0)
        p.push(`detour ${key}: no items of tier ${o.tier}`);
  }

  for (const [key, q] of Object.entries(db.quests)) {
    if (q.id !== key) p.push(`quest ${key}: id mismatch`);
    if (q.rewards.length === 0) p.push(`quest ${key}: no reward`);
    for (const a of q.acts) if (!db.acts.some((x) => x.id === a)) p.push(`quest ${key}: unknown act ${a}`);
    for (const t of [q.needs?.factionOnBoard?.trait, q.needs?.classOnBoard?.trait])
      if (t !== undefined && !db.traits[t]) p.push(`quest ${key}: unknown trait ${t}`);
    for (const r of q.rewards)
      if (r.kind === 'item' && itemsOfTier(db, r.tier) === 0)
        p.push(`quest ${key}: no items of tier ${r.tier}`);
  }
  for (const [key, b] of Object.entries(db.bands)) {
    if (b.id !== key) p.push(`band ${key}: id mismatch`);
    if (b.faction !== null && !db.traits[b.faction]) p.push(`band ${key}: unknown faction ${b.faction}`);
    if (b.members.length === 0) p.push(`band ${key}: no members`);
    if (b.deal === 'trade' && !b.trades?.length) p.push(`band ${key}: a trade band needs trades`);
    if (b.deal === 'join' && b.faction === null) p.push(`band ${key}: a join band needs a faction`);
    for (const id of [...b.members, ...(b.trades ?? [])]) {
      const u = db.units[id];
      if (!u) p.push(`band ${key}: unknown unit ${id}`);
      else if (u.stars !== 1 || u.pool !== 'player') p.push(`band ${key}: ${id} is not a 1★ player unit`);
    }
  }

  if (db.acts.length === 0) p.push('no acts');
  db.acts.forEach((act, i) => {
    const w = `act ${act.id}`;
    // The act's bosses (spec 0153): one relic each where the prize is paid.
    if (act.bosses.length !== 3) p.push(`${w}: ${act.bosses.length} bosses, needs 3`);
    const prize = (config.economy.bossItemTier[i] ?? 0) > 0;
    if (prize && itemsOfTier(db, config.economy.bossItemTier[i] ?? 0) < 2)
      p.push(`${w}: the boss prize needs two items of its tier`);
    for (const b of act.bosses) {
      if (!db.units[b.unit]?.bossSkills) p.push(`${w}: boss ${b.unit} has no skills`);
      if (prize && (b.relic === undefined || !db.items[b.relic]?.relic))
        p.push(`${w}: boss ${b.unit} needs a relic`);
    }
    if (new Set(act.bosses.map((b) => b.relic ?? b.unit)).size !== act.bosses.length)
      p.push(`${w}: two bosses share a relic`);
  });
  for (const act of db.acts) {
    const w = `act ${act.id}`;
    const m = act.map;
    for (const id of [
      ...act.enemyPool,
      ...act.elitePool,
      ...act.bosses.flatMap((b) => [b.unit, ...b.escort]),
    ])
      if (!db.units[id]) p.push(`${w}: unknown unit ${id}`);
    for (const id of act.bosses.flatMap((b) => b.items))
      if (!db.items[id]) p.push(`${w}: unknown boss item ${id}`);
    for (const id of act.eventPool) if (!db.events[id]) p.push(`${w}: unknown event ${id}`);
    if (act.enemyPool.length === 0 || act.elitePool.length === 0) p.push(`${w}: empty enemy pool`);
    for (const [f, kind] of Object.entries(m.fixedFloors)) {
      const n = Number(f);
      if (!(n >= 1 && n < m.floors)) p.push(`${w}: fixed floor ${f} out of range`);
      if (kind === 'boss') p.push(`${w}: the boss is always the last floor, not a fixed floor`);
    }
    for (const [kind, k] of Object.entries(m.kinds))
      if (k.weight < 0 || k.minFloor < 1 || k.maxFloor >= m.floors || k.minFloor > k.maxFloor)
        p.push(`${w}: kind ${kind} has a bad weight or floor range`);
    // The lane map (spec 0060).
    const ln = m.lanes;
    if (m.columns !== 7) p.push(`${w}: the lane map needs 7 rows (columns)`);
    if (!(ln.branches[0] >= 0 && ln.branches[1] >= ln.branches[0] && ln.branches[1] <= 2))
      p.push(`${w}: lane branches must be a range within 0 to 2`);
    if (!(ln.crossings[0] >= 1 && ln.crossings[1] >= ln.crossings[0]))
      p.push(`${w}: lane crossings must be a range from 1`);
    for (const x of [ln.rejoinNeighbour, ln.branchSplit])
      if (!(x >= 0 && x <= 1)) p.push(`${w}: lane chances must be 0 to 1`);
    if (ln.rejoinNeighbour + ln.branchSplit > 1) p.push(`${w}: rejoin and split chances add past 1`);
    if (ln.themes.length !== 3 || new Set(ln.themes.map((t) => t.id)).size !== 3)
      p.push(`${w}: the lane map needs 3 distinct themes`);
    for (const t of ln.themes) if (!(t.boost > 0)) p.push(`${w}: theme ${t.id} needs a boost above 0`);
    for (const fl of Object.values(ln.flavours)) {
      const fits = fl.signature.some((k) => {
        const kind = m.kinds[k as keyof typeof m.kinds];
        return kind !== undefined && kind.minFloor <= fl.firstTo && kind.maxFloor >= fl.firstFrom;
      });
      if (!fits) p.push(`${w}: flavour ${fl.id} has no signature kind inside its first floors`);
    }
    // Every lane theme leaves at least one flavour a branch may take.
    for (const t of ln.themes)
      if (!Object.values(ln.flavours).some((fl) => fl.notOn !== t.id))
        p.push(`${w}: theme ${t.id} rules out every branch flavour`);
    if (m.tolls) {
      const t = m.tolls;
      if (!(t.share >= 0 && t.share <= 1)) p.push(`${w}: toll share must be 0 to 1`);
      if (t.health < 1) p.push(`${w}: bad toll price`);
    }
    // Every floor-indexed act table has one entry per floor (spec 0059).
    const sc = act.scaling;
    for (const [name, table] of [
      ['battleBudget', sc.battleBudget],
      ['enemyStatMult', sc.enemyStatMult],
      ['extraUnits', sc.extraUnits],
      ['enemyItems', sc.enemyItems],
      ['itemTier', sc.itemTier],
      ['evolvedCap', sc.evolvedCap],
      ['threeStarCap', sc.threeStarCap],
    ] as const)
      if (table && table.length !== m.floors)
        p.push(`${w}: ${name} needs ${m.floors} entries, has ${table.length}`);
    // The treasure chest (spec 0106): one weight and one gold pile per rarity, and every rarity it can
    // roll has enough unlocked items to fill its offer.
    const tr = config.places.treasure;
    if (tr.rarityWeights.length !== 4 || tr.gold.length !== 4)
      p.push('config treasure needs one rarity weight and one gold pile per item tier (4)');
    if (tr.rarityWeights.some((x) => !(x >= 0)) || !tr.rarityWeights.some((x) => x > 0))
      p.push('config treasure rarityWeights must be >= 0 with one above 0');
    if (tr.gold.some((x) => !(x >= 0))) p.push('config treasure gold must be >= 0');
    if (!(tr.choices >= 1)) p.push('config treasure choices must be at least 1');
    tr.rarityWeights.forEach((w, i) => {
      const n = Object.values(db.items).filter((it) => it.unlocked && !it.relic && it.tier === i + 1).length;
      if (w > 0 && n < tr.choices)
        p.push(`config treasure rarity ${i + 1} has ${n} unlocked items, needs ${tr.choices}`);
    });
    // The hoard (spec 0060): a prize can always be rolled, and an item prize has items to offer.
    const h = config.places.hoard;
    const weights = [h.prizeWeights.gold, h.prizeWeights.item, h.prizeWeights.unit];
    if (weights.some((x) => !(x >= 0)) || !weights.some((x) => x > 0))
      p.push('config hoard prizeWeights must be >= 0 with one above 0');
    if (!(h.itemChoices >= 1)) p.push('config hoard itemChoices must be at least 1');
    if (h.prizeWeights.item > 0 && itemsOfTier(db, h.itemTier) === 0)
      p.push(`config hoard itemTier ${h.itemTier} has no unlocked items`);
    if (!(h.gold >= 0 && h.goldPerFloor >= 0)) p.push('config hoard gold must be >= 0');
    const odds = config.economy.rarityOdds;
    odds.forEach((row, i) => {
      if (row.length !== config.units.rarities.length)
        p.push(`config rarityOdds floor ${i + 1}: needs one weight per rarity`);
      if (row.some((x) => !(x >= 0))) p.push(`config rarityOdds floor ${i + 1}: weights must be >= 0`);
      const offerable = row.some((x, r) => x > 0 && playerRarityHas(db, r + 1));
      if (!offerable) p.push(`config rarityOdds floor ${i + 1}: no weight on a rarity that has characters`);
    });
  }
  const runFloors = db.acts.reduce((n, a) => n + a.map.floors, 0);
  if (config.economy.rarityOdds.length !== runFloors)
    p.push(
      `config rarityOdds needs one row per run floor (${runFloors}), has ${config.economy.rarityOdds.length}`,
    );

  for (const [key, l] of Object.entries(db.layouts)) {
    if (l.id !== key) p.push(`layout ${key}: id mismatch (${l.id})`);
    p.push(...validateLayout(l, config.terrain.minFreePerHalf).map((x) => `layout ${x}`));
  }
  for (const act of db.acts)
    for (const id of act.terrain?.layouts ?? [])
      if (!db.layouts[id]) p.push(`act ${act.id}: unknown layout ${id}`);

  // Spec 0032: every unit's line, by its 1 star root. A unit has at most one parent, so the walk is well defined.
  const parent = new Map<UnitId, UnitId>();
  for (const [key, u] of Object.entries(db.units))
    for (const to of u.evolvesInto) {
      const had = parent.get(to);
      if (had !== undefined && had !== key) p.push(`unit ${to}: evolves from both ${had} and ${key}`);
      else parent.set(to, key);
    }
  const lineRoot = new Map<UnitId, UnitId>();
  for (const key of Object.keys(db.units)) {
    let root = key;
    for (let guard = 0; guard < 8; guard++) {
      const up = parent.get(root);
      if (up === undefined) break;
      root = up;
    }
    lineRoot.set(key, root);
  }

  if (p.length) throw new ContentError(p);
  return { db, recipeByPair, recipeByKey, buildsFrom, buildsInto, lineRoot };
}

export function recipeFor(ix: ContentIndex, a: ItemId, b: ItemId): ItemId | undefined {
  return ix.recipeByPair.get(pairKey(a, b));
}

/** Full ancestry of an item as a tree (what it is built from), any depth. */
export interface RecipeTree {
  readonly item: ItemId;
  readonly from: readonly RecipeTree[] | null;
}

export function buildTree(ix: ContentIndex, item: ItemId, depth = 0): RecipeTree {
  const from = depth < 16 ? ix.buildsFrom.get(item) : undefined;
  return { item, from: from ? from.map((f) => buildTree(ix, f, depth + 1)) : null };
}

/** Everything an item can become, recursively: each node is {others, output, then}. */
export interface IntoTree {
  /** The other parts the recipe needs besides this item. */
  readonly others: readonly ItemId[];
  readonly output: ItemId;
  readonly then: readonly IntoTree[];
}

export function intoTree(ix: ContentIndex, item: ItemId, depth = 0): readonly IntoTree[] {
  if (depth >= 16) return [];
  return (ix.buildsInto.get(item) ?? []).map((e) => ({
    others: e.others,
    output: e.output,
    then: intoTree(ix, e.output, depth + 1),
  }));
}

function itemsOfTier(db: ContentDb, tier: number): number {
  return Object.values(db.items).filter((i) => i.tier === tier && i.unlocked && !i.relic).length;
}

/** An event outcome's ids and pools (spec 0109), and those of the outcomes inside it. */
function checkOutcome(db: ContentDb, w: string, o: EventOutcome, p: string[]): void {
  const unit = (id: string) => {
    if (!db.units[id]) p.push(`${w}: unknown unit ${id}`);
  };
  const trait = (id: string) => {
    if (!db.traits[id]) p.push(`${w}: unknown trait ${id}`);
  };
  switch (o.kind) {
    case 'item':
      if (!db.items[o.item]) p.push(`${w}: unknown item ${o.item}`);
      return;
    case 'randomItem':
      if (itemsOfTier(db, o.tier) === 0) p.push(`${w}: no items of tier ${o.tier}`);
      return;
    case 'randomUnit':
      if (o.trait) trait(o.trait);
      if (
        !Object.values(db.units).some(
          (u) =>
            u.unlocked &&
            u.pool === 'player' &&
            u.stars === 1 &&
            u.cost === o.cost &&
            (!o.trait || u.faction === o.trait || u.class === o.trait),
        )
      )
        p.push(`${w}: no unit of cost ${o.cost}${o.trait ? ` and trait ${o.trait}` : ''}`);
      return;
    case 'bless':
      if (o.trait !== undefined) trait(o.trait);
      return;
    case 'omen':
      if (o.omen.kind === 'foeJoins') unit(o.omen.unit);
      if (o.omen.kind === 'harder' && o.omen.itemTier !== undefined && itemsOfTier(db, o.omen.itemTier) === 0)
        p.push(`${w}: no items of tier ${o.omen.itemTier}`);
      return;
    case 'gamble':
      if (!(o.chance > 0 && o.chance < 1)) p.push(`${w}: a gamble's chance is between 0 and 1`);
      for (const x of [...o.win, ...o.lose]) checkOutcome(db, w, x, p);
      return;
    case 'challenge':
      if (o.foe !== undefined) unit(o.foe);
      for (const x of o.win) checkOutcome(db, w, x, p);
      return;
    case 'recruit':
    case 'trade':
      unit(o.unit);
      return;
    default:
      return;
  }
}
