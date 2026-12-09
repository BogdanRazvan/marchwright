/**
 * The Pig Race (spec 0111): four pigs at `pigs.odds`; you back one with a stake from `pigs.stakes`, taken at
 * once. The race then runs by itself from the paces rolled on arrival: each pig's pace for every second,
 * scaled so the winner (rolled by 1 / odds, so the long shots win less) crosses first. A win pays stake × odds,
 * up to `maxGold`. Played in the core: `minigameMove` is the pig (`move`) and the stake (`amount`); the panel
 * animates the race and then reports `minigameFinish`, which settles the bet.
 */
import type { GameCtx } from '../context';
import { fail } from '../run/draft';
import type { PlaceGameSetup } from '../run/types';
import { endGame, isNum, payNow, recList, whole, type PlaceGameRules } from './placeRules';

type PigsSetup = Extract<PlaceGameSetup, { readonly game: 'pigs' }>;

/** The track's length, in the units the paces run per second. */
export const PIG_TRACK = 100;

/** When a pig with these per second paces crosses the line, in seconds (the race's end when it never does). */
export function pigFinish(paces: readonly number[]): number {
  let at = 0;
  for (let t = 0; t < paces.length; t++) {
    const p = paces[t] ?? 0;
    if (p > 0 && at + p >= PIG_TRACK) return t + (PIG_TRACK - at) / p;
    at += p;
  }
  return paces.length;
}

/** How far a pig has run `t` seconds in, from 0 to the track's length. */
export function pigAt(paces: readonly number[], t: number): number {
  let at = 0;
  for (let i = 0; i < paces.length && i < t; i++) at += (paces[i] ?? 0) * Math.min(1, t - i);
  return Math.min(PIG_TRACK, at);
}

/** The first pig across the line. */
export function pigWinner(paces: readonly (readonly number[])[]): number {
  let best = 0;
  paces.forEach((p, i) => {
    if (pigFinish(p) < pigFinish(paces[best] ?? [])) best = i;
  });
  return best;
}

/** What a won bet pays on `pig`, within the cap. */
export function pigPay(ctx: GameCtx, setup: PigsSetup, pig: number, stake: number): number {
  return Math.min(ctx.config.places.minigame.maxGold, stake * (setup.pigs[pig]?.odds ?? 0));
}

export const pigs: PlaceGameRules<'pigs'> = {
  id: 'pigs',
  roll: (ctx, r) => {
    const cfg = ctx.config.places.minigame.pigs;
    const names = r.shuffle([...cfg.names]);
    const field = cfg.odds.map((odds, i) => ({ name: names[i] ?? `Pig ${i + 1}`, odds }));
    // The long shots win less often: a pig's chance is 1 / its odds.
    const winner = r.weighted(field.map((p, i) => [i, 1 / p.odds] as const));
    const win = cfg.seconds * cfg.winAt;
    const paces = field.map((_, i) => {
      // A pig's own surges and stumbles, then stretched so it crosses at its time: the winner first.
      const raw = Array.from({ length: cfg.seconds }, () => 0.5 + r.next());
      const at = i === winner ? win : win + 0.4 + r.next() * 1.6;
      const full = Math.floor(at);
      const run = raw.slice(0, full).reduce((a, b) => a + b, 0) + (raw[full] ?? 0) * (at - full);
      return raw.map((p) => Math.round((p * PIG_TRACK * 100) / run) / 100);
    });
    return { game: 'pigs', pigs: field, paces, winner: pigWinner(paces) };
  },
  blocked: (ctx, gold) => {
    const least = Math.min(...ctx.config.places.minigame.pigs.stakes);
    return gold < least ? `Needs ${least} gold to bet` : null;
  },
  move(ctx, s, ph, move, amount) {
    if (ph.state.pick !== undefined) fail('Your bet is placed');
    const pig = whole(move, 0, ph.setup.pigs.length - 1, 'pig');
    const stake = whole(amount, 0, s.gold, 'stake');
    if (!ctx.config.places.minigame.pigs.stakes.includes(stake)) fail('No such stake');
    payNow(s, ph, -stake, { pick: pig, stake, moves: [pig] });
  },
  finish(ctx, s, ph) {
    const { pick, stake } = ph.state;
    if (pick === undefined || stake === undefined) fail('Place your bet first');
    if (pick === ph.setup.winner) endGame(s, ph, 'won', pigPay(ctx, ph.setup, pick, stake));
    else endGame(s, ph, 'lost', 0);
  },
  maxGold: (ctx) => {
    const cfg = ctx.config.places.minigame;
    return Math.min(cfg.maxGold, Math.max(...cfg.pigs.stakes) * Math.max(...cfg.pigs.odds));
  },
  setupOk: (su) =>
    recList(su.pigs, (p) => typeof p.name === 'string' && isNum(p.odds) && p.odds > 0) &&
    Array.isArray(su.pigs) &&
    su.pigs.length > 0 &&
    Array.isArray(su.paces) &&
    su.paces.length === su.pigs.length &&
    su.paces.every((p: unknown) => Array.isArray(p) && p.length > 0 && p.every((x) => isNum(x) && x >= 0)) &&
    isNum(su.winner) &&
    Number.isInteger(su.winner) &&
    su.winner >= 0 &&
    su.winner < su.pigs.length,
  bot(ctx, ph, rng) {
    if (ph.state.pick !== undefined) return { type: 'minigameFinish', score: 0 };
    // Bets the smallest stake on any pig.
    const least = Math.min(...ctx.config.places.minigame.pigs.stakes);
    return { type: 'minigameMove', move: rng.int(0, ph.setup.pigs.length - 1), amount: least };
  },
};
