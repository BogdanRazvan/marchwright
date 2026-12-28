import { describe, expect, it } from 'vitest';
import { spoilsText } from '../src/ui/spoils';

const name = (id: string): string => (id === 'whetstone' ? 'Whetstone' : id);

describe('the message after a won fight (spec 0153, AC-19)', () => {
  it('shows a beaten traveler and a found item together', () => {
    expect(spoilsText({ traveler: 6, item: 'whetstone' }, name)).toBe(
      'You beat the traveler: +6 gold. The enemy left an item: Whetstone',
    );
  });

  it('shows either one alone, and nothing when there is nothing', () => {
    expect(spoilsText({ traveler: 6, item: null }, name)).toBe('You beat the traveler: +6 gold');
    expect(spoilsText({ item: 'whetstone' }, name)).toBe('The enemy left an item: Whetstone');
    expect(spoilsText({ item: 'whetstone', promised: 'whetstone' }, name)).toContain(
      'As promised: Whetstone',
    );
    expect(spoilsText({ item: null }, name)).toBeNull();
  });

  it('says whether the hired traveler stayed', () => {
    expect(spoilsText({ item: null }, name, { name: 'Pawn', joined: true })).toBe('Pawn joins your warband');
    expect(spoilsText({ item: null }, name, { name: 'Pawn', joined: false })).toBe(
      'Pawn moves on: your bench has no room',
    );
  });
});
