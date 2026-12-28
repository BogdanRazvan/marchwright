import type { EventChoice } from '../core';
import type { IconName } from './components/Icon';
import { formatMods } from './format';
import { tierNames } from './theme';

/**
 * An event choice as a card in the hand (spec 0090). Choice labels read "Act (cost or need): what
 * happens"; the card shows the act as its title, the cost or need as a tag, and the rest below.
 */
export interface ChoiceCard {
  readonly title: string;
  readonly detail: string;
  /** The bracketed cost or need, without its brackets ("5 gold", "2 Frostborn on your board"). */
  readonly note: string | null;
  readonly kind: string;
  readonly icon: IconName;
}

const cap = (s: string): string => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/** The kind word and icon at the top of the card, from what the choice does. */
export function choiceKind(c: EventChoice): { kind: string; icon: IconName } {
  const has = (k: EventChoice['outcomes'][number]['kind']) => c.outcomes.some((o) => o.kind === k);
  if (has('fight') || has('challenge')) return { kind: 'Fight', icon: 'swords' };
  // Spec 0109.
  // No padlock: it reads as a card you can't play, and a crate can always be opened.
  if (c.sealed !== undefined) return { kind: 'Crate', icon: 'token' };
  if (has('blessGod')) return { kind: 'Altar', icon: 'banner' };
  if (has('gamble')) return { kind: 'Gamble', icon: 'reroll' };
  if (has('peek')) return { kind: 'Scout', icon: 'book' };
  if (has('sellPicked')) return { kind: 'Transfer', icon: 'coin' };
  if (has('copyPicked') || has('randomUnit')) return { kind: 'Join', icon: 'banner' };
  if (has('replaceItem')) return { kind: 'Forge', icon: 'token' };
  if (c.outcomes.some((o) => o.kind === 'omen' && o.omen.kind === 'skip'))
    return { kind: 'Pass', icon: 'unlock' };
  if (has('bless') || has('boardStats')) {
    if (c.outcomes.some((o) => o.kind === 'health' && o.amount < 0)) return { kind: 'Blood', icon: 'heart' };
    return { kind: 'Bless', icon: 'banner' };
  }
  if (has('sendAway')) return { kind: 'Quest', icon: 'banner' };
  if (has('markTarget')) return { kind: 'Bounty', icon: 'banner' };
  if (has('recruit') || has('trade')) return { kind: 'Join', icon: 'banner' };
  if (c.outcomes.some((o) => o.kind === 'health' && o.amount < 0)) return { kind: 'Blood', icon: 'heart' };
  if (c.pay || c.outcomes.some((o) => o.kind === 'gold' && o.amount < 0))
    return { kind: 'Pay', icon: 'coin' };
  if (c.outcomes.every((o) => o.kind === 'nothing')) return { kind: 'Leave', icon: 'close' };
  return { kind: 'Take', icon: 'token' };
}

export function choiceCard(c: EventChoice): ChoiceCard {
  const colon = c.label.indexOf(': ');
  let head = colon < 0 ? c.label : c.label.slice(0, colon);
  let rest = colon < 0 ? '' : c.label.slice(colon + 2);
  let note: string | null = null;
  const paren = /\s*\(([^)]*)\)/.exec(head);
  if (paren) {
    note = paren[1] ?? null;
    head = (head.slice(0, paren.index) + head.slice(paren.index + paren[0].length)).trim();
  }
  // "Duel their champion, the Frostbane, with ...": the act is the first clause.
  const comma = head.indexOf(', ');
  if (comma > 0) {
    const tail = head.slice(comma + 2);
    head = head.slice(0, comma);
    rest = rest ? `${tail}: ${rest}` : tail;
  }
  const kind = choiceKind(c);
  // A bare Leave says what leaving means, rather than an empty card.
  if (!rest && head === 'Leave') rest = 'Nothing won, nothing lost.';
  return { title: head, detail: cap(rest), note, ...kind };
}

/** One line of a card's ledger: what you pay or get, with its icon. */
export interface LedgerLine {
  readonly text: string;
  readonly icon?: 'coin' | 'heart';
}

/** Whether the "You pay" lines already say the label's bracketed note: "your Whetstone" is "The Whetstone". */
export function notePaid(note: string, pays: readonly LedgerLine[]): boolean {
  const bare = (s: string): string => s.replace(/^(the|your) /i, '');
  return pays.some((p) => note.includes(bare(p.text)));
}

/** The names a ledger needs from the content. */
export interface LedgerNames {
  readonly item: (id: string) => string;
  readonly trait: (id: string) => string;
  readonly unit: (id: string) => string;
  /** A quest's rewards, one phrase each (2026-12-14). */
  readonly quest?: (id: string) => readonly string[];
  /** Fights a blessing lasts, said in the line of what it gives. */
  readonly fights?: number;
}

/** "1 in 2", "2 in 3": a chance in words. */
function oddsText(chance: number): string {
  for (let d = 2; d <= 10; d++) {
    const n = Math.round(chance * d);
    if (Math.abs(chance * d - n) < 1e-6) return `${n} in ${d}`;
  }
  return `${Math.round(chance * 100)}%`;
}

/** Outcomes the ledger says in full: a card made only of these needs no detail line under its title. */
const SAID = new Set([
  'gold',
  'health',
  'item',
  'randomItem',
  'randomUnit',
  'sellPicked',
  'losePicked',
  'copyPicked',
  'loseRandomItem',
  'loseRandomBenchUnit',
  'recruit',
  'trade',
  'replaceItem',
  'sendAway',
  'boardStats',
  'bless',
  'peek',
  'omen',
]);

const itemKind = (tier: number): string =>
  ['component', 'combined item', 'unique item', 'legendary item'][tier - 1] ?? 'item';

/** The same line twice reads once, counted: "A random component" twice is "2 random components". */
function merge(lines: readonly LedgerLine[]): LedgerLine[] {
  const out: { line: LedgerLine; n: number }[] = [];
  for (const l of lines) {
    const had = out.find((o) => o.line.text === l.text && o.line.icon === l.icon);
    if (had) had.n++;
    else out.push({ line: l, n: 1 });
  }
  return out.map(({ line, n }) => {
    if (n === 1) return line;
    const amount = /^(\d+) (gold|health)$/.exec(line.text);
    if (amount) return { ...line, text: `${Number(amount[1]) * n} ${amount[2]}` };
    if (line.text.startsWith('A random ')) return { ...line, text: `${n} random ${line.text.slice(9)}s` };
    return { ...line, text: `${n} × ${line.text}` };
  });
}

/** What a lost fight costs, as the card shows it (null: no fight, or no run to work it out from). */
export interface FightLoss {
  readonly min: number;
  readonly max: number;
}

type Outcome = EventChoice['outcomes'][number];

/** "+8% health, +8% attack damage" for a blessing's stats. */
const modsText = (stats: Extract<Outcome, { kind: 'bless' }>['stats']): string =>
  formatMods(stats)
    .map((m) => (m === '+100 Starting mana' ? 'full mana at the start of each fight' : m))
    .map((m) => m.replace(/ (\S)/, (x) => x.toLowerCase()))
    .join(', ');

/** A class reads plural ("your Blades", "your Marksmen"); a faction's name already does. */
const CLASSES = new Set(['vanguard', 'blade', 'mystic', 'herald', 'marksman']);
const plural = (id: string, name: string): string =>
  !CLASSES.has(id) ? name : name.endsWith('man') ? `${name.slice(0, -3)}men` : `${name}s`;

const SKIP_TEXT = 'Sail past your next battle';

/** An omen's line: what it gives (`gets`) or, when no authored risk says it, what it takes (`pays`). */
function omenLine(
  o: Extract<Outcome, { kind: 'omen' }>['omen'],
  names: LedgerNames,
  risked: boolean,
  pays: LedgerLine[],
  gets: LedgerLine[],
): void {
  switch (o.kind) {
    case 'skip':
      gets.push({ text: SKIP_TEXT });
      return;
    case 'bossHp':
      gets.push({ text: `The act's boss fights with ${o.pct}% less health` });
      return;
    case 'harder': {
      const next = o.on === 'elite' ? 'elite' : 'battle';
      const prize = [o.gold ? `${o.gold} gold` : '', o.itemTier ? `a random ${itemKind(o.itemTier)}` : '']
        .filter(Boolean)
        .join(' and ');
      if (prize)
        gets.push({
          text: `${cap(prize)}, if you win your next ${next}`,
          ...(o.gold ? { icon: 'coin' as const } : {}),
        });
      if (!risked) pays.push({ text: `Your next ${next} fields a better armed team` });
      return;
    }
    case 'tithe': {
      const each = `after each of your next ${o.fights} fights`;
      if (o.gold && o.gold > 0) gets.push({ text: `${o.gold} gold ${each}`, icon: 'coin' });
      if (risked) return;
      if (o.gold && o.gold < 0) pays.push({ text: `${-o.gold} gold ${each}`, icon: 'coin' });
      if (o.health && o.health < 0) pays.push({ text: `${-o.health} health ${each}`, icon: 'heart' });
      return;
    }
    case 'foeJoins':
      if (!risked) pays.push({ text: `A ${names.unit(o.unit)} joins the enemy in your next fight` });
      return;
    case 'shopTax':
      if (!risked)
        pays.push({
          text: `Recruits cost ${o.gold} gold more at your next ${o.visits === 1 ? 'recruit row' : `${o.visits} recruit rows`}`,
        });
      return;
  }
}

/** Sorts `outcomes` into what they take (`pays`) and give (`gets`). */
function sortOutcomes(
  outcomes: readonly Outcome[],
  names: LedgerNames,
  pays: LedgerLine[],
  gets: LedgerLine[],
  risked = false,
  fights?: number,
): void {
  const lasts = (n = fights): string => (fights === undefined ? '' : ` for the next ${n} fights`);
  for (const o of outcomes) {
    switch (o.kind) {
      case 'boardStats':
        gets.push({ text: `Your units: ${modsText(o.stats)}${lasts()}` });
        break;
      case 'bless': {
        const who = o.picked
          ? 'The unit you pick'
          : o.trait
            ? `Your ${plural(o.trait, names.trait(o.trait).replace(/^The /, ''))}`
            : 'Your units';
        gets.push({ text: `${who}: ${modsText(o.stats)}${lasts(o.fights)}` });
        break;
      }
      case 'blessGod':
        gets.push({
          text: `The mark of ${names.trait(o.god).replace(/,.*/, '')} on a 3★ unit you pick. It keeps its faction and class`,
        });
        break;
      case 'peek':
        gets.push({ text: 'A look inside one crate' });
        break;
      case 'omen':
        omenLine(o.omen, names, risked, pays, gets);
        break;
      case 'gold':
        (o.amount < 0 ? pays : gets).push({ text: `${Math.abs(o.amount)} gold`, icon: 'coin' });
        break;
      case 'health':
        (o.amount < 0 ? pays : gets).push({ text: `${Math.abs(o.amount)} health`, icon: 'heart' });
        break;
      case 'item':
        gets.push({ text: `The ${names.item(o.item)}` });
        break;
      case 'randomItem':
        gets.push({ text: `A random ${itemKind(o.tier)}` });
        break;
      case 'randomUnit':
        gets.push({
          text: `A random ${o.cost}-cost ${o.trait ? `${names.trait(o.trait).replace(/^The /, '')} ` : ''}unit`,
        });
        break;
      case 'sellPicked':
        pays.push({ text: 'The unit you pick' });
        gets.push({
          text: `Its cost plus ${o.bonus} gold (the exact price shows when you pick)`,
          icon: 'coin',
        });
        break;
      case 'losePicked':
        pays.push({ text: 'The unit you pick' });
        break;
      case 'copyPicked':
        gets.push({ text: 'A copy of the unit you pick' });
        break;
      case 'loseRandomItem':
        pays.push({
          text:
            o.tier === undefined ? 'A random item' : `A random ${tierNames[o.tier - 1]?.toLowerCase()} item`,
        });
        break;
      case 'loseRandomBenchUnit':
        pays.push({ text: 'A random bench unit' });
        break;
      case 'recruit':
        gets.push({ text: names.unit(o.unit) });
        break;
      case 'trade':
        pays.push({ text: 'The unit you pick' });
        gets.push({ text: names.unit(o.unit) });
        break;
      case 'sendAway':
        pays.push({ text: 'The unit you send: away until the camp ahead' });
        for (const t of names.quest?.(o.quest) ?? [])
          gets.push({ text: cap(t), ...(/gold$/.test(t) ? { icon: 'coin' as const } : {}) });
        break;
      case 'replaceItem':
        pays.push({ text: `The ${names.item(o.take)}` });
        gets.push({
          text: o.give
            .map((g) => `the ${names.item(g)}`)
            .join(' and ')
            .replace(/^t/, 'T'),
        });
        break;
      default:
        break;
    }
  }
}

/**
 * What a choice takes from you (red) and gives you (green), worked out from its outcomes (2026-12-13):
 * every card says both plainly. A fight's or gamble's prize goes in `wins` and its price in `loses`
 * (2026-12-14), so the card shows "If you win" in green and "If you lose" in red. An authored `reward`
 * replaces the worked out gains and wins; an authored "If you lose" risk replaces `loses`.
 */
export function choiceLedger(
  c: EventChoice,
  names: LedgerNames,
  fightLoss: FightLoss | null = null,
): {
  pays: LedgerLine[];
  gets: LedgerLine[];
  wins: LedgerLine[];
  loses: LedgerLine[];
  said: boolean;
  odds?: { win: string; lose: string };
} {
  const pays: LedgerLine[] = [];
  const gets: LedgerLine[] = [];
  const wins: LedgerLine[] = [];
  const loses: LedgerLine[] = [];
  // A sealed crate keeps what it holds to itself: the card shows only its hint.
  if (c.sealed) return { pays, gets, wins, loses, said: false };
  if (c.pay) pays.push({ text: `${c.pay} gold`, icon: 'coin' });
  const risked = c.risk !== undefined;
  sortOutcomes(c.outcomes, names, pays, gets, risked, names.fights);
  const lostHealth = (): void => {
    if (!fightLoss) return;
    const { min, max } = fightLoss;
    loses.push({ text: min === max ? `${max} health` : `${min} to ${max} health`, icon: 'heart' });
  };
  // A nested prize is "said" when the ledger can name all of it.
  let nestedSaid = true;
  let odds: { win: string; lose: string } | undefined;
  for (const o of c.outcomes) {
    if (o.kind === 'gamble') {
      sortOutcomes(o.win, names, loses, wins, risked, names.fights);
      sortOutcomes(o.lose, names, loses, wins, risked, names.fights);
      // With both a win and a lose box, their titles carry the odds; else the detail line says them.
      if (wins.length && loses.length && [...o.win, ...o.lose].every((x) => SAID.has(x.kind)))
        odds = { win: oddsText(o.chance), lose: oddsText(1 - o.chance) };
      else nestedSaid = false;
    } else if (o.kind === 'challenge') {
      sortOutcomes(o.win, names, loses, wins, false, names.fights);
      if (!o.win.every((w) => SAID.has(w.kind))) nestedSaid = false;
      if (o.foe === undefined) lostHealth();
      else loses.push({ text: 'Your unit is wounded and fights its next battle with less health' });
    } else if (o.kind === 'fight') {
      if (o.context === 'duel')
        loses.push({ text: 'Your unit is wounded and fights its next battle with less health' });
      else lostHealth();
      nestedSaid = false;
    } else if (o.kind === 'markTarget') {
      nestedSaid = false;
    }
  }
  const authored = c.reward !== undefined;
  const riskLose = c.risk !== undefined && /^If you lose/i.test(c.risk);
  const fought = (k: string): boolean =>
    k === 'challenge' || k === 'gamble' || k === 'fight' || k === 'markTarget';
  return {
    pays: merge(pays),
    gets: authored ? [] : merge(gets),
    wins: authored ? [] : merge(wins),
    loses: riskLose ? [] : merge(loses),
    // An omen is said in its own line, or in the risk box when the choice has one.
    said:
      !authored &&
      nestedSaid &&
      c.outcomes.length > 0 &&
      c.outcomes.every((o) => SAID.has(o.kind) || fought(o.kind)),
    ...(odds ? { odds } : {}),
  };
}
