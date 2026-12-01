import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, getSettings, setSettings } from '../src/ui/settings';

/** Spec 0042: the menu's settings start at their defaults and take a change at once. */
describe('settings', () => {
  it('start at the defaults and keep a change', () => {
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
    setSettings({ battleSpeed: 4, screenShake: false });
    expect(getSettings()).toMatchObject({ battleSpeed: 4, screenShake: false, damageNumbers: true });
    setSettings(DEFAULT_SETTINGS);
  });
});
