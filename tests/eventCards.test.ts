import { describe, expect, it } from 'vitest';
import type { EventChoice } from '../src/core/defs';
import { choiceCard, choiceLedger, notePaid } from '../src/ui/eventCards';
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

describe('a card says what you pay and what you get (2026-12-13)', () => {
  const names = {
    item: (id: string) => id,
    trait: (id: string) => (id === 'barrow' ? 'Barrow Host' : id),
    unit: (id: string) => id,
  };
  it('a hire: gold paid, a unit got, and no detail line repeating it', () => {
    const l = choiceLedger(
      choice('Hire a risen (6 gold): gain a random 2-cost Barrow Host unit', [
        { kind: 'gold', amount: -6 },
        { kind: 'randomUnit', cost: 2, trait: 'barrow' },
      ]),
      names,
    );
    expect(l.pays).toEqual([{ text: '6 gold', icon: 'coin' }]);
    expect(l.gets).toEqual([{ text: 'A random 2-cost Barrow Host unit' }]);
    expect(l.said).toBe(true);
  });

  it('a fight: what a win brings in green, what a loss costs in red (2026-12-14)', () => {
    const l = choiceLedger(
      choice('Fight through: a fight now. Win, and take their loot, 10 gold and a component', [
        {
          kind: 'challenge',
          budgetMult: 0.8,
          win: [
            { kind: 'gold', amount: 10 },
            { kind: 'randomItem', tier: 1 },
          ],
        },
      ]),
      names,
      { min: 7, max: 25 },
    );
    expect(l.gets).toEqual([]);
    expect(l.wins).toEqual([{ text: '10 gold', icon: 'coin' }, { text: 'A random component' }]);
    expect(l.loses).toEqual([{ text: '7 to 25 health', icon: 'heart' }]);
    expect(l.said).toBe(true);
  });

  it('a quest: the unit you send in red, what it brings back in green (2026-12-14)', () => {
    const l = choiceLedger(
      choice('Settle a border feud: a combined item, 6 gold. Needs 2 Eastern Dynasty on the board', [
        { kind: 'sendAway', quest: 'border_feud' },
      ]),
      { ...names, quest: () => ['a combined item', '6 gold'] },
    );
    expect(l.pays).toEqual([{ text: 'The unit you send: away until the camp ahead' }]);
    expect(l.gets).toEqual([{ text: 'A combined item' }, { text: '6 gold', icon: 'coin' }]);
    expect(l.said).toBe(true);
  });

  it('a blessing and an omen say what they give in green (2026-12-14)', () => {
    const l = choiceLedger(
      choice('Pay for a lesson (4 gold): your Blades gain 15% attack speed', [
        { kind: 'gold', amount: -4 },
        { kind: 'bless', stats: { pct: { attackSpeed: 15 } }, trait: 'blade' },
        { kind: 'omen', omen: { kind: 'bossHp', pct: 15 } },
      ]),
      { ...names, trait: () => 'Blade', fights: 5 },
    );
    expect(l.pays).toEqual([{ text: '4 gold', icon: 'coin' }]);
    expect(l.gets.map((g) => g.text)).toEqual([
      'Your Blades: +15% attack speed for the next 5 fights',
      "The act's boss fights with 15% less health",
    ]);
    expect(l.said).toBe(true);
  });

  it('melting an item says it once, and gives both parts', () => {
    const c = choice('Melt it down (your Maul): back into Plate and Whetstone', [
      { kind: 'replaceItem', take: 'Maul', give: ['Plate', 'Whetstone'] },
    ]);
    const l = choiceLedger(c, names);
    expect(l.pays).toEqual([{ text: 'The Maul' }]);
    expect(l.gets).toEqual([{ text: 'The Plate and the Whetstone' }]);
    expect(notePaid(choiceCard(c).note!, l.pays)).toBe(true);
    expect(notePaid('2 Vanguard on your board', l.pays)).toBe(false);
  });

  it('a catch the card does not say in a risk box goes in red', () => {
    const l = choiceLedger(
      choice('Rob the bowl: gain 8 gold', [
        { kind: 'gold', amount: 8 },
        { kind: 'omen', omen: { kind: 'tithe', health: -3, fights: 3 } },
      ]),
      names,
    );
    expect(l.pays).toEqual([{ text: '3 health after each of your next 3 fights', icon: 'heart' }]);
  });

  it('a gamble with a prize and a price: the odds go with them, and no detail repeats them (2026-12-27)', () => {
    const l = choiceLedger(
      choice('Shelter in the cave: a 1 in 2 chance of a random component, else a bear takes 10 health', [
        {
          kind: 'gamble',
          chance: 0.5,
          win: [{ kind: 'randomItem', tier: 1 }],
          lose: [{ kind: 'health', amount: -10 }],
        },
      ]),
      names,
    );
    expect(l.wins).toEqual([{ text: 'A random component' }]);
    expect(l.loses).toEqual([{ text: '10 health', icon: 'heart' }]);
    expect(l.odds).toEqual({ win: '1 in 2', lose: '1 in 2' });
    expect(l.said).toBe(true);
  });

  it('a blessing won in a gamble says how many fights it lasts (2026-12-27)', () => {
    const l = choiceLedger(
      choice('Drink the red vial: x', [
        {
          kind: 'gamble',
          chance: 1 / 3,
          win: [{ kind: 'boardStats', stats: { pct: { attackDamage: 15 } } }],
          lose: [{ kind: 'health', amount: -10 }],
        },
      ]),
      { ...names, fights: 5 },
    );
    expect(l.wins.map((w) => w.text)).toEqual(['Your units: +15% attack damage for the next 5 fights']);
    expect(l.odds).toEqual({ win: '1 in 3', lose: '2 in 3' });
  });

  it('a transfer: the picked unit goes, its cost plus the bonus comes back', () => {
    const l = choiceLedger(choice('Transfer a recruit: x', [{ kind: 'sellPicked', bonus: 4 }]), names);
    expect(l.pays.map((p) => p.text)).toEqual(['The unit you pick']);
    expect(l.gets.map((p) => p.text)).toEqual(['Its cost plus 4 gold (the exact price shows when you pick)']);
  });

  it('a gamble shows its stake but not its prize, and keeps its detail', () => {
    const l = choiceLedger(
      choice('Bet (6 gold): double it', [
        { kind: 'gold', amount: -6 },
        { kind: 'gamble', chance: 0.5, win: [{ kind: 'gold', amount: 12 }], lose: [] },
      ]),
      names,
    );
    expect(l.pays.map((p) => p.text)).toEqual(['6 gold']);
    expect(l.gets).toEqual([]);
    expect(l.said).toBe(false);
  });

  it('a fight with its own win and loss text (the Fighting Pit) shows no wound (2026-12-14)', () => {
    const l = choiceLedger(
      {
        ...choice('Join the draft', [{ kind: 'fight', context: 'duel' }]),
        reward: { gold: 4 },
        risk: 'If you lose: your bet is gone, but you still get 2 gold for the fight',
      },
      names,
    );
    expect(l.loses).toEqual([]);
    expect(l.wins).toEqual([]);
  });

  it('an item of one tier taken says which tier (2026-12-27)', () => {
    const l = choiceLedger(
      choice('Sell her your spares: lose a random common item, gain 8 gold', [
        { kind: 'loseRandomItem', tier: 1 },
        { kind: 'gold', amount: 8 },
      ]),
      names,
    );
    expect(l.pays.map((p) => p.text)).toEqual(['A random common item']);
  });

  it('a sealed crate hides what it holds, and shows it once looked into (2026-12-28)', () => {
    const wolf = choice('Open the long crate: something rattles inside', [{ kind: 'health', amount: -12 }]);
    const shut = { ...wolf, sealed: true };
    expect(choiceLedger(shut, names)).toEqual({ pays: [], gets: [], wins: [], loses: [], said: false });
    expect(choiceCard(shut)).toMatchObject({ kind: 'Crate', detail: 'Something rattles inside' });
    expect(choiceCard(shut).icon).not.toBe('lock');
    expect(choiceLedger({ ...wolf, sealed: false }, names).pays.map((l) => l.text)).toEqual(['12 health']);
  });
});
