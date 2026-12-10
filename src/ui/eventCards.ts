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
  if (has('sellPicked')) return { kind: 'Sell', icon: 'coin' };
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
