import type { EventChoice } from '../core';
import type { IconName } from './components/Icon';

/**
 * An event choice as a card in the hand (spec 0090). Choice labels read "Act (cost or need): what
 * happens"; the card shows the act as its title, the cost or need as a tag, and the rest below.
 */
export interface ChoiceCard {
  readonly title: string;
  readonly detail: string;
  /** The bracketed cost or need, without its brackets ("5 gold", "2 Northmen on your board"). */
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
  if (c.sealed !== undefined) return { kind: 'Crate', icon: c.sealed ? 'lock' : 'unlock' };
  if (has('gamble')) return { kind: 'Gamble', icon: 'reroll' };
  if (has('peek') || has('scoutBoss')) return { kind: 'Scout', icon: 'book' };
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

/** The names a ledger needs from the content. */
export interface LedgerNames {
  readonly item: (id: string) => string;
  readonly trait: (id: string) => string;
  readonly unit: (id: string) => string;
  /** A quest's rewards, one phrase each (2026-12-14). */
  readonly quest?: (id: string) => readonly string[];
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
]);

const itemKind = (tier: number): string =>
  tier === 1 ? 'component' : tier === 2 ? 'combined item' : `tier ${tier} item`;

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

/** Sorts `outcomes` into what they take (`pays`) and give (`gets`). */
function sortOutcomes(
  outcomes: readonly EventChoice['outcomes'][number][],
  names: LedgerNames,
  pays: LedgerLine[],
  gets: LedgerLine[],
): void {
  for (const o of outcomes) {
    switch (o.kind) {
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
        gets.push({ text: `Its cost + ${o.bonus} gold (each price shows when you pick)`, icon: 'coin' });
        break;
      case 'losePicked':
        pays.push({ text: 'The unit you pick' });
        break;
      case 'copyPicked':
        gets.push({ text: 'A copy of the unit you pick' });
        break;
      case 'loseRandomItem':
        pays.push({ text: 'A random item' });
        break;
      case 'loseRandomBenchUnit':
        pays.push({ text: 'A random bench unit' });
        break;
      case 'recruit':
      case 'trade':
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
            .join(' or ')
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
): { pays: LedgerLine[]; gets: LedgerLine[]; wins: LedgerLine[]; loses: LedgerLine[]; said: boolean } {
  const pays: LedgerLine[] = [];
  const gets: LedgerLine[] = [];
  const wins: LedgerLine[] = [];
  const loses: LedgerLine[] = [];
  if (c.pay) pays.push({ text: `${c.pay} gold`, icon: 'coin' });
  sortOutcomes(c.outcomes, names, pays, gets);
  const lostHealth = (): void => {
    if (!fightLoss) return;
    const { min, max } = fightLoss;
    loses.push({ text: min === max ? `${max} health` : `${min} to ${max} health`, icon: 'heart' });
  };
  // A nested prize is "said" when the ledger can name all of it.
  let nestedSaid = true;
  for (const o of c.outcomes) {
    if (o.kind === 'gamble') {
      sortOutcomes(o.win, names, loses, wins);
      sortOutcomes(o.lose, names, loses, wins);
      nestedSaid = false; // its odds live in the detail line
    } else if (o.kind === 'challenge') {
      sortOutcomes(o.win, names, loses, wins);
      if (!o.win.every((w) => SAID.has(w.kind))) nestedSaid = false;
      if (o.foe === undefined) lostHealth();
      else loses.push({ text: 'Your unit is wounded: less health in its next battle' });
    } else if (o.kind === 'fight') {
      if (o.context === 'duel') loses.push({ text: 'Your unit is wounded: less health in its next battle' });
      else lostHealth();
      nestedSaid = false;
    } else if (o.kind === 'markTarget') {
      nestedSaid = false;
    }
  }
  const authored = c.reward !== undefined;
  const risked = c.risk !== undefined && /^If you lose/i.test(c.risk);
  const fought = (k: string): boolean =>
    k === 'challenge' || k === 'gamble' || k === 'fight' || k === 'markTarget';
  return {
    pays: merge(pays),
    gets: authored ? [] : merge(gets),
    wins: authored ? [] : merge(wins),
    loses: risked ? [] : merge(loses),
    // An omen is the catch, said in the risk box when the choice has one.
    said:
      !authored &&
      nestedSaid &&
      c.outcomes.length > 0 &&
      c.outcomes.every(
        (o) => SAID.has(o.kind) || fought(o.kind) || (o.kind === 'omen' && c.risk !== undefined),
      ),
  };
}
