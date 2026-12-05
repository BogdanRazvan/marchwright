/**
 * Star balance report: npm run stars [-- --seeds 8] [--faction templars] [--unit crossbowmen]
 *
 * For every upgrade link (base > evolved) prints the step: the extra health and attack damage (%) the
 * base needs to fight as well as what it evolves into. Also the evolved unit's duel margin against one
 * base and against three (the copies it uses up), and the cost ratio (evolved cost over three base
 * costs). Then each unit's peer score: its average margin against the units with the same stars and
 * cost. Traits off, no items, mirror teams; see `starPower.ts` and spec 0009.
 *
 * Targets: every step at least +100%, each star level's median at least +115%, peer scores within ±0.30.
 * Then the rarity ladder: every unit on one power scale, and at each star level a rarity's weakest,
 * average and strongest unit all below the next rarity's (skipped with --faction or --unit).
 */
import {
  DEFAULT_SEEDS,
  type Link,
  PEER_BAND,
  STEP_FLOOR,
  STEP_MEDIAN,
  duel,
  lowerQuartile,
  measureCtx,
  median,
  peerGroup,
  peerScores,
  power,
  rarityBreaks,
  rarityGroups,
  RARITY_NAMES,
  POWER_REFS,
  step,
  supportCast,
  upgradeLinks,
  usesFallbackMates,
} from './starPower';

const args = process.argv.slice(2);
const argOf = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const SEEDS = Number(argOf('seeds') ?? DEFAULT_SEEDS) || DEFAULT_SEEDS;
const faction = argOf('faction');
const unit = argOf('unit');

const ctx = measureCtx();
const t0 = performance.now();
const pad = (s: string, n: number): string => s.padEnd(n);
const sgn = (x: number, digits = 2): string => `${x >= 0 ? '+' : ''}${x.toFixed(digits)}`;
const pct = (x: number): string => `${x >= 0 ? '+' : ''}${Math.round(x)}%`;
const levelOf = (l: Link): string => `${l.base.stars}★>${l.evolved.stars}★`;

const links = upgradeLinks(ctx).filter(
  (l) => (!faction || l.base.faction === faction) && (!unit || l.base.id === unit || l.evolved.id === unit),
);
if (!links.length && !unit) {
  console.log('No upgrade links match.');
  process.exit(0);
}

console.log(`Star balance report (${SEEDS} battles a setup, traits off, no items)\n`);
console.log(
  `Step: the extra health and attack damage the base needs to match what it evolves into. Floor ${pct(STEP_FLOOR)}, median target ${pct(STEP_MEDIAN)}.`,
);
console.log(
  '1v1, 1v3: the evolved unit alone against one and three bases (margin -1..1). Cost: evolved / 3 bases.\n',
);
console.log(
  `${pad('faction', 10)}${pad('stars', 7)}${pad('base > evolved', 50)}${pad('step', 8)}${pad('1v1', 7)}${pad('1v3', 7)}cost`,
);

const steps = new Map<Link, number>();
let under = 0;
for (const l of links) {
  const s = step(ctx, l, SEEDS);
  steps.set(l, s);
  const v1 = duel(ctx, l, 1, SEEDS).margin;
  const v3 = duel(ctx, l, 3, SEEDS).margin;
  const cost = l.evolved.cost / (3 * l.base.cost);
  const support = supportCast(ctx, l.evolved);
  const low = !support && s < STEP_FLOOR;
  if (low) under++;
  console.log(
    `${pad(l.base.faction, 10)}${pad(levelOf(l), 7)}${pad(`${l.base.id} > ${l.evolved.id}`, 50)}${pad(pct(s), 8)}${pad(sgn(v1), 7)}${pad(sgn(v3), 7)}${cost.toFixed(2)}${low ? '  <- under floor' : support ? '  (support cast, not held to the floor)' : ''}${usesFallbackMates(l) ? '  (fallback teammates: not comparable)' : ''}`,
  );
}

/** One summary row: count, median, lower quartile, minimum, links under the floor. */
function summary(label: string, xs: number[], checkMedian: boolean): string {
  const med = median(xs);
  const bad = checkMedian && med < STEP_MEDIAN;
  return `${pad(label, 18)}${pad(`n ${xs.length}`, 7)}${pad(`median ${pct(med)}`, 15)}${pad(`q1 ${pct(lowerQuartile(xs))}`, 11)}${pad(`min ${pct(Math.min(...xs))}`, 11)}under floor ${xs.filter((x) => x < STEP_FLOOR).length}${bad ? '  <- median under target' : ''}`;
}

let medianOff = 0;
if (links.length) {
  console.log('\nBy star level (support casts left out)');
  const levels = [...new Set(links.map(levelOf))].sort();
  for (const lv of levels) {
    const xs = links
      .filter((l) => levelOf(l) === lv && !supportCast(ctx, l.evolved))
      .map((l) => steps.get(l) ?? 0);
    if (median(xs) < STEP_MEDIAN) medianOff++;
    console.log(summary(lv, xs, true));
  }
  console.log('\nBy faction and star level');
  const keys = [...new Set(links.map((l) => `${l.base.faction} ${levelOf(l)}`))].sort();
  for (const k of keys) {
    const xs = links
      .filter((l) => `${l.base.faction} ${levelOf(l)}` === k && !supportCast(ctx, l.evolved))
      .map((l) => steps.get(l) ?? 0);
    console.log(summary(k, xs, false));
  }
}

// Peer scores: every unit of the filter, measured against its whole group.
const db = ctx.content.db;
const targets = Object.values(db.units)
  .filter((u) => u.pool === 'player')
  .filter((u) => (!faction || u.faction === faction) && (!unit || u.id === unit))
  .map((u) => u.id);
const peers = peerScores(ctx, SEEDS, targets);
console.log(`\nPeer scores: average margin against units with the same stars and cost (band ±${PEER_BAND})`);
let outliers = 0;
const groupOf = (id: string): string => {
  const u = db.units[id];
  return u ? peerGroup(u) : '';
};
const scoreOf = (id: string): number => peers.get(id) ?? 0;
const groups = [...new Set(targets.map(groupOf))].sort();
for (const g of groups) {
  const ids = targets.filter((id) => groupOf(id) === g).sort((a, b) => scoreOf(a) - scoreOf(b));
  const xs = ids.map((id) => peers.get(id) ?? 0);
  console.log(`\n${g} (${ids.length} shown): ${sgn(Math.min(...xs))} to ${sgn(Math.max(...xs))}`);
  for (const id of ids) {
    const s = peers.get(id) ?? 0;
    const flag = s < -PEER_BAND ? '  <- weak' : s > PEER_BAND ? '  <- strong' : '';
    if (flag) outliers++;
    console.log(`  ${pad(id, 32)}${sgn(s)}${flag}`);
  }
}

// Rarity ladder: every player unit on one power scale (needs the whole roster, so not with a filter).
let breaks: string[] = [];
if (!faction && !unit) {
  const powers = new Map(
    Object.values(db.units)
      .filter((u) => u.pool === 'player')
      .map((u) => [u.id, power(ctx, u.id, Math.max(16, SEEDS / 2))] as const),
  );
  const rarityGroupsList = rarityGroups(powers, ctx);
  console.log(
    `\nRarity ladder: power is the boost (%) a 2★ reference (${POWER_REFS.join(', ')}) needs to tie the unit, ±10`,
  );
  for (const g of rarityGroupsList) {
    const ids = [...g.ids].sort((a, b) => (powers.get(a) ?? 0) - (powers.get(b) ?? 0));
    console.log(
      `${pad(`${g.stars}★ ${RARITY_NAMES[g.rarity - 1] ?? g.rarity}`, 14)}${pad(`min ${pct(g.min)}`, 11)}${pad(`mean ${pct(g.mean)}`, 12)}${pad(`max ${pct(g.max)}`, 11)}${ids.map((id) => `${id} ${pct(powers.get(id) ?? 0)}`).join(', ')}`,
    );
  }
  breaks = rarityBreaks(rarityGroupsList);
  for (const b of breaks) console.log(`  <- ${b}`);
}

console.log(
  `\n${under} link(s) under the ${pct(STEP_FLOOR)} floor, ${medianOff} star level(s) with a median under ${pct(STEP_MEDIAN)}, ${outliers} peer outlier(s), ${breaks.length} rarity break(s). (${((performance.now() - t0) / 1000).toFixed(0)}s)`,
);
