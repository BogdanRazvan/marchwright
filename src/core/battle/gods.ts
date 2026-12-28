/**
 * What the god factions do in a fight (spec 0173). `Battle` calls in at the few moments a god can act; every
 * call returns at once when nobody in the fight is chosen, so other fights cost nothing and play the same.
 */
import { BOARD_H, BOARD_W } from '../board';
import type { GodDie } from '../config/types';
import type { AbilityDef, GodRule } from '../defs';
import type { Effect } from '../effects/types';
import { weaker } from '../effects/weaker';
import { godRule, rollDice } from '../gods';
import type { Cell, ItemId, TraitId } from '../ids';
import { atLevel } from '../scalar';
import type { Battle, Unit } from './simulate';
import type { BattleUnitSetup, Team } from './types';

/** A chosen unit: its god, the rule at its team's count, and what is left of it this fight. */
interface Chosen {
  readonly god: TraitId;
  readonly rule: GodRule;
  /** Times used: controls sent back, killing blows turned. */
  used: number;
  /** Damage owed (Sable). */
  debt: number;
  readonly dice: readonly GodDie[];
}

/** The effects Dorrun sends back when they come through `apply`; a sleep comes through `sleep`. */
const SENT_BACK: ReadonlySet<Effect['type']> = new Set(['stun', 'root', 'knockback', 'pull', 'hurl']);

const cheb = (a: Cell, b: Cell): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const other = (t: Team): Team => (t === 'player' ? 'enemy' : 'player');

export class Gods {
  readonly on: boolean;
  private readonly chosen = new Map<Unit, Chosen>();
  private readonly counts: Record<Team, Map<TraitId, number>> = { player: new Map(), enemy: new Map() };
  /** A control on its way back: it lands, even on another of Dorrun's. */
  private bouncing = false;
  /** Units standing in a silence now, for its mark. */
  private readonly hushed = new Set<Unit>();
  /** Tick the head start ends, 0 without one. */
  private dawnUntil = 0;
  private quiet = false;
  /** Fallen allies each side's heirs took from. */
  private readonly fallen: Record<Team, number> = { player: 0, enemy: 0 };

  constructor(private readonly b: Battle) {
    for (const team of ['player', 'enemy'] as const)
      for (const s of b.input[team])
        if (s.god !== undefined && !s.shade)
          this.counts[team].set(s.god, (this.counts[team].get(s.god) ?? 0) + 1);
    this.on = this.counts.player.size + this.counts.enemy.size > 0;
  }

  private ruleOf(team: Team, god: TraitId | undefined): GodRule | null {
    if (god === undefined) return null;
    return godRule(this.b.ctx.content, god, this.counts[team].get(god) ?? 0);
  }

  private bestFirst(items: readonly ItemId[]): ItemId[] {
    const tier = (id: ItemId): number => this.b.ctx.content.db.items[id]?.tier ?? 0;
    return [...items].sort((x, y) => tier(y) - tier(x));
  }

  private emit(u: Unit, god: TraitId, target?: Unit): void {
    this.b.emit({
      type: 'god',
      tick: this.b.tick,
      god,
      uid: u.uid,
      ...(target ? { target: target.uid } : {}),
    });
  }

  /** The living chosen of `team` whose god follows this kind of rule. */
  private living<K extends GodRule['kind']>(
    team: Team,
    kind: K,
  ): { u: Unit; c: Chosen; rule: Extract<GodRule, { kind: K }> }[] {
    const out: { u: Unit; c: Chosen; rule: Extract<GodRule, { kind: K }> }[] = [];
    for (const [u, c] of this.chosen)
      if (u.alive && u.team === team && c.rule.kind === kind)
        out.push({ u, c, rule: c.rule as Extract<GodRule, { kind: K }> });
    return out;
  }

  /** Aurex: the items a unit fights with, its best ones twice. */
  worn(team: Team, setup: BattleUnitSetup): readonly ItemId[] {
    const rule = this.on && !setup.shade ? this.ruleOf(team, setup.god) : null;
    if (rule?.kind !== 'paid') return setup.items;
    return [...setup.items, ...this.bestFirst(setup.items).slice(0, rule.items)];
  }

  /** A unit of the line-up entered the fight. */
  join(u: Unit, setup: BattleUnitSetup): void {
    if (!this.on || setup.shade || setup.god === undefined) return;
    const rule = this.ruleOf(u.team, setup.god);
    if (!rule) return;
    const faces = rule.kind === 'dice' ? this.faces(u.team, rule.rolls) : [];
    this.chosen.set(u, { god: setup.god, rule, used: 0, debt: 0, dice: faces });
    if (rule.kind === 'dawn') this.dawnUntil = Math.max(this.dawnUntil, this.b.sec(rule.sec));
    if (rule.kind === 'silence') this.quiet = true;
  }

  private faces(team: Team, rolls: number): GodDie[] {
    const given = team === 'player' ? this.b.input.dice : undefined;
    const at = given ?? rollDice(this.b.ctx, this.b.input.seed, team);
    const dice = this.b.ctx.config.gods.dice;
    return at.slice(0, rolls).flatMap((i) => dice[i] ?? []);
  }

  /** Everyone stands: dice, debts and shades. */
  start(): void {
    if (!this.on) return;
    const b = this.b;
    for (const [u, c] of [...this.chosen]) {
      if (c.rule.kind === 'dice') this.blessed(u, c.dice);
      if (c.rule.kind === 'shade') this.castShade(u, c.rule.sharePct);
      if (c.rule.kind === 'debt')
        b.emit({
          type: 'statusApplied',
          tick: b.tick,
          uid: u.uid,
          status: 'indebted',
          untilTick: b.sec(c.rule.windowSec),
          source: u.uid,
        });
      if (['paid', 'dice', 'dawn', 'shade', 'debt'].includes(c.rule.kind)) this.emit(u, c.god);
    }
  }

  private blessed(u: Unit, dice: readonly GodDie[]): void {
    const b = this.b;
    for (const d of dice) if (d.stats) u.permMods.push(d.stats);
    b.recompute(u);
    for (const d of dice) {
      if (d.fullMana && u.stats.maxMana > 0) b.setMana(u, u.stats.maxMana);
      if (d.shieldPct) b.addShield(u, u, (b.maxHp(u) * d.shieldPct) / 100, null, undefined, true);
      const foe = d.stunSec ? b.nearestOf(u, b.enemiesOf(u)) : null;
      if (foe && d.stunSec)
        b.apply(u, foe, { type: 'stun', durationSec: d.stunSec }, { cause: 'trait', depth: 1 }, 0);
    }
  }

  /** Umbriel: a copy at the far edge of the enemy's side (a siege's wall keeps it on its own side). */
  private castShade(u: Unit, sharePct: number): void {
    const b = this.b;
    const far = u.team === 'player' ? 0 : BOARD_H - 1;
    let best: Cell | null = null;
    let bestD = Infinity;
    for (let y = 0; y < BOARD_H; y++)
      for (let x = 0; x < BOARD_W; x++) {
        if (b.grid.has(y * BOARD_W + x) || b.blocked(x, y) || !b.sameSide(u.cell, x, y)) continue;
        const d = Math.abs(y - far) * BOARD_W + Math.abs(x - u.cell.x);
        if (d < bestD) {
          best = { x, y };
          bestD = d;
        }
      }
    if (!best) return;
    const cut = sharePct - 100;
    const s = b.makeUnit(
      u.team,
      {
        def: u.def.id,
        items: [],
        cell: best,
        shade: true,
        bonus: { pct: { maxHp: cut, attackDamage: cut } },
      },
      true,
    );
    s.maker = u;
  }

  /** Ilven: everyone but the chosen waits for the head start to end. */
  waits(u: Unit): boolean {
    return this.b.tick < this.dawnUntil && this.chosen.get(u)?.rule.kind !== 'dawn';
  }

  /** Once a tick: the tide, debts coming due and the mark of a silence. */
  tick(): void {
    if (!this.on) return;
    const b = this.b;
    const t = b.tick;
    for (const team of ['player', 'enemy'] as const) {
      const tide = this.living(team, 'tide');
      const rule = tide[0]?.rule;
      if (rule && t > 0 && t % b.sec(rule.everySec) === 0)
        this.pullBack(
          team,
          tide.map((x) => x.u),
          rule,
        );
    }
    for (const [u, c] of this.chosen) if (u.alive && c.rule.kind === 'debt') this.collect(u, c, c.rule);
    if (this.quiet) this.markHushed();
  }

  /** Maro: the rearmost row that holds an enemy moves toward the nearest chosen. */
  private pullBack(team: Team, chosen: readonly Unit[], rule: Extract<GodRule, { kind: 'tide' }>): void {
    const b = this.b;
    const foes = b.units.filter(
      (o) => o.alive && o.team === other(team) && !b.lifted(o) && !b.unmoved(o) && !b.untouchable(o),
    );
    const depth = (o: Unit): number => (team === 'player' ? -o.cell.y : o.cell.y);
    const back = Math.max(...foes.map(depth));
    for (const o of foes.filter((x) => depth(x) === back)) {
      const by = b.nearestOf(o, chosen);
      if (!by) continue;
      b.slide(o, by, rule.cells, true, true);
      this.emit(by, this.chosen.get(by)?.god ?? '', o);
      b.apply(by, o, { type: 'stun', durationSec: rule.stunSec }, { cause: 'trait', depth: 1 }, 0);
    }
  }

  /** Sable: once the window shuts, the debt is paid in equal parts, one a second. */
  private collect(u: Unit, c: Chosen, rule: Extract<GodRule, { kind: 'debt' }>): void {
    const b = this.b;
    const since = b.tick - b.sec(rule.windowSec);
    const second = b.sec(1);
    if (since < 0 || since % second !== 0) return;
    if (since === 0) b.emit({ type: 'statusEnded', tick: b.tick, uid: u.uid, status: 'indebted' });
    const left = rule.overSec - since / second;
    if (left <= 0 || c.debt <= 0) return;
    const due = c.debt / left;
    c.debt -= due;
    b.payDebt(u, due);
  }

  private markHushed(): void {
    const b = this.b;
    for (const u of b.units) {
      const by = u.alive && u.stats.maxMana > 0 ? this.silencer(u) : null;
      if (by && !this.hushed.has(u)) {
        this.hushed.add(u);
        b.emit({
          type: 'statusApplied',
          tick: b.tick,
          uid: u.uid,
          status: 'hushed',
          untilTick: null,
          source: by.u.uid,
        });
      } else if (!by && this.hushed.delete(u) && u.alive)
        b.emit({ type: 'statusEnded', tick: b.tick, uid: u.uid, status: 'hushed' });
    }
  }

  private silencer(u: Unit) {
    return this.living(other(u.team), 'silence').find((x) => cheb(x.u.cell, u.cell) <= 1);
  }

  /** Hesh: what is left of `amount` mana for `u`. */
  mana(u: Unit, amount: number): number {
    if (!this.quiet) return amount;
    const by = this.silencer(u);
    return by ? amount * Math.max(0, 1 - by.rule.cutPct / 100) : amount;
  }

  /** `u` cast its own skill: the judge strikes it, or the choir answers it. */
  onCast(u: Unit): void {
    if (!this.on) return;
    this.judge(u);
    const c = this.chosen.get(u);
    if (c?.rule.kind !== 'choir' || !u.alive) return;
    const b = this.b;
    const ally = b.nearestOf(
      u,
      b
        .alliesOf(u)
        .filter(
          (a) =>
            a !== u &&
            a.stats.maxMana > 0 &&
            a.ability.steps.length > 0 &&
            a.ability.everyAttacks === undefined &&
            !a.def.passive?.piece?.noAttack &&
            b.tick >= a.stunUntil &&
            b.tick >= a.sleepUntil &&
            !b.lifted(a) &&
            !b.down(a) &&
            !b.isEgg(a),
        ),
    );
    if (!ally) return;
    this.emit(u, c.god, ally);
    b.castShare(ally, weaker(ally.ability, c.rule.powerPct / 100) satisfies AbilityDef);
  }

  /** Ulmar: a caster pays for its cast while one of his stands on the other side. */
  judge(u: Unit): void {
    if (!this.on || !u.alive) return;
    const by = this.living(other(u.team), 'judge')[0];
    if (!by) return;
    const b = this.b;
    const pct = by.rule.hpPct * (b.unmoved(u) ? by.rule.bossShare : 1);
    this.emit(by.u, by.c.god, u);
    b.damage(by.u, u, (b.maxHp(u) * pct) / 100, 'magic', 'trait', 1);
  }

  /** Dorrun: how many times as long this control goes back to `owner`, 0 when it lands. Uses one up. */
  private refuses(owner: Unit, target: Unit): number {
    if (!this.on || this.bouncing || owner.team === target.team || !target.alive) return 0;
    const c = this.chosen.get(target);
    if (c?.rule.kind !== 'mountain' || c.used >= c.rule.times) return 0;
    c.used++;
    this.emit(target, c.god, owner);
    return c.rule.longer;
  }

  /** A control effect aimed at one of Dorrun's: true when it was sent back, and landed there. */
  sendsBack(owner: Unit, target: Unit, e: Effect, depth: number): boolean {
    const longer = SENT_BACK.has(e.type) ? this.refuses(owner, target) : 0;
    if (!longer) return false;
    const back: Effect =
      e.type === 'stun' || e.type === 'root'
        ? { ...e, durationSec: atLevel(e.durationSec, owner.level) * longer }
        : e;
    this.bouncing = true;
    this.b.apply(target, owner, back, { cause: 'trait', depth: depth + 1 }, 0);
    this.bouncing = false;
    return true;
  }

  /** The same for a sleep, whoever sent it. */
  wakes(owner: Unit, target: Unit, sec: number): boolean {
    const longer = this.refuses(owner, target);
    if (!longer) return false;
    this.bouncing = true;
    this.b.sleep(target, owner, sec * longer);
    this.bouncing = false;
    return true;
  }

  /** Sable: takes a blow on credit while the window is open. */
  owes(target: Unit, dmg: number): boolean {
    if (!this.on) return false;
    const c = this.chosen.get(target);
    if (c?.rule.kind !== 'debt' || this.b.tick >= this.b.sec(c.rule.windowSec)) return false;
    c.debt += dmg;
    return true;
  }

  /** Tamsin: a killing blow that turns on its dealer. Null when it lands. */
  cuts(target: Unit): Extract<GodRule, { kind: 'thread' }> | null {
    if (!this.on) return null;
    const c = this.chosen.get(target);
    if (c?.rule.kind !== 'thread' || c.used >= c.rule.times) return null;
    c.used++;
    return c.rule;
  }

  /** The blow `cuts` turned lands on `src`, and the chosen may be out of reach for a moment. */
  turned(target: Unit, src: Unit | null, blow: number, rule: Extract<GodRule, { kind: 'thread' }>): void {
    const b = this.b;
    const from = src && src.team !== target.team && src.alive ? src : null;
    this.emit(target, this.chosen.get(target)?.god ?? '', from ?? undefined);
    if (rule.safeSec > 0)
      b.apply(
        target,
        target,
        { type: 'untouchable', durationSec: rule.safeSec },
        { cause: 'trait', depth: 1 },
        0,
      );
    if (!from) return;
    const most = b.unmoved(from) ? (b.maxHp(from) * rule.bossCapPct) / 100 : Infinity;
    b.damage(target, from, Math.min(blow, most), 'true', 'reflect', 1);
  }

  /** Pip's Thirteen: the share of its health (0 to 1) under which an enemy `src` hits dies. */
  executeBelow(src: Unit): number {
    if (!this.on) return 0;
    const dice = this.chosen.get(src)?.dice ?? [];
    return dice.reduce((n, d) => Math.max(n, (d.executePct ?? 0) / 100), 0);
  }

  /** Vessa's inherit from a fallen ally; a kill pays off part of Sable's debt. */
  fell(u: Unit, killer: Unit | null): void {
    if (!this.on) return;
    const k = killer ? this.chosen.get(killer) : undefined;
    if (killer && killer.team !== u.team && k?.rule.kind === 'debt') k.debt *= 1 - k.rule.wipePct / 100;
    if (u.summoned || u.charm || u.items.length === 0) return;
    const heirs = this.living(u.team, 'heir').filter((x) => x.u !== u);
    const by = this.b.nearestOf(
      u,
      heirs.map((x) => x.u),
    );
    const heir = heirs.find((x) => x.u === by);
    if (!heir || this.fallen[u.team] >= heir.rule.falls) return;
    this.fallen[u.team]++;
    this.emit(heir.u, heir.c.god, u);
    this.b.takeItems(heir.u, this.bestFirst(u.items).slice(0, heir.rule.items));
  }
}
