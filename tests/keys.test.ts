import { beforeEach, describe, expect, it } from 'vitest';
import {
  bindKey,
  clashes,
  DEFAULT_KEYS,
  getKeys,
  KEY_ACTIONS,
  keyLabel,
  keyOf,
  parseKeys,
  pressed,
  resetKeys,
} from '../src/ui/keys';

const press = (key: string, mods: Partial<KeyboardEvent> = {}): KeyboardEvent =>
  ({ key, ctrlKey: false, metaKey: false, altKey: false, ...mods }) as KeyboardEvent;

describe('keyboard shortcuts (spec 0080)', () => {
  beforeEach(() => resetKeys());

  it('has no clashing defaults', () => {
    for (const a of KEY_ACTIONS) expect(clashes(a.id, DEFAULT_KEYS[a.id], DEFAULT_KEYS)).toEqual([]);
  });

  it('matches a press against the bound key, ignoring case and modifier combos', () => {
    expect(pressed(press('L'), 'library')).toBe(true);
    expect(pressed(press('l', { ctrlKey: true }), 'library')).toBe(false);
    expect(pressed(press(' '), 'pause')).toBe(true);
  });

  it('rebinds a key and swaps with an action in the same place', () => {
    bindKey('library', 'k');
    expect(pressed(press('k'), 'library')).toBe(true);
    expect(pressed(press('l'), 'library')).toBe(false);
    // Library works everywhere: binding it to R moves Recipes to library's old key.
    bindKey('library', 'r');
    expect(getKeys().library).toBe('r');
    expect(getKeys().recipes).toBe('k');
    // Library works everywhere, so the testing area's Again (also on R) moves too.
    expect(getKeys().again).toBe('k');
  });

  it('refuses Esc, Tab and lone modifiers', () => {
    expect(keyOf(press('Escape'))).toBeNull();
    expect(keyOf(press('Shift'))).toBeNull();
    bindKey('skip', 'escape');
    expect(getKeys().skip).toBe('s');
  });

  it('reads stored keys back safely', () => {
    expect(parseKeys({ library: 'k', skip: 'escape', nope: 'x', mute: 3 })).toEqual({
      ...DEFAULT_KEYS,
      library: 'k',
    });
    expect(parseKeys(null)).toEqual(DEFAULT_KEYS);
  });

  it('names keys for the screen', () => {
    expect(keyLabel(' ')).toBe('Space');
    expect(keyLabel('enter')).toBe('Enter');
    expect(keyLabel('l')).toBe('L');
  });
});
