import { describe, expect, it } from 'vitest';
import type { EventChoice } from '../src/core/defs';
import { choiceCard } from '../src/ui/eventCards';
import { ctx } from './helpers';

const choice = (label: string, outcomes: EventChoice['outcomes'] = [{ kind: 'nothing' }]): EventChoice => ({
  label,
  result: '',
  outcomes,
});

describe('event choices as cards (spec 0090)', () => {
  it('splits the act, its cost and what happens', () => {
    const c = choiceCard(
      choice('Leave an offering (5 gold): gain a random component', [{ kind: 'randomItem', tier: 1 }]),
    );
    expect(c).toMatchObject({
      title: 'Leave an offering',
      note: '5 gold',
      detail: 'Gain a random component',
    });
  });

  it('keeps a duel’s act short and moves who fights into the detail', () => {
    const c = choiceCard(
      choice('Duel their champion, the Frostbane, with the Whaler: 2 of yours against 2', [
        { kind: 'fight', context: 'duel' },
      ]),
    );
    expect(c).toMatchObject({
      title: 'Duel their champion',
      detail: 'The Frostbane, with the Whaler: 2 of yours against 2',
      kind: 'Fight',
    });
  });

  it('names the kind of each choice', () => {
    expect(choiceCard(choice('Leave')).kind).toBe('Leave');
    expect(
      choiceCard(choice('Offer blood (lose 15 health): gain', [{ kind: 'health', amount: -15 }])).kind,
    ).toBe('Blood');
    expect(choiceCard({ ...choice('Pay them off (4 gold)'), pay: 4 }).kind).toBe('Pay');
  });

  it('gives every event in the game a short title', () => {
    for (const ev of Object.values(ctx.content.db.events))
      for (const c of ev.choices) {
        const card = choiceCard(c);
        expect(card.title.length, c.label).toBeGreaterThan(0);
        expect(card.title.length, c.label).toBeLessThanOrEqual(32);
        expect(card.detail, c.label).not.toMatch(/^[\s:,(]/);
      }
  });
});
