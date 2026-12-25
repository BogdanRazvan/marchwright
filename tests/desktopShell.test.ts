import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fileFor } from '../electron/page';
import {
  FIRST_START,
  isSwitchKey,
  MIN_HEIGHT,
  MIN_WIDTH,
  parseWindowState,
  placeWindow,
} from '../electron/windowState';

const root = resolve('/games/marchwright/dist');

describe('app://game/ addresses', () => {
  it('finds the game page and its files', () => {
    expect(fileFor(root, 'app://game/')).toBe(resolve(root, 'index.html'));
    expect(fileFor(root, 'app://game/audio/a%20b.ogg?x=1')).toBe(resolve(root, 'audio/a b.ogg'));
  });

  it('refuses anything outside the build folder', () => {
    for (const bad of [
      'app://game/%2e%2e%2fpackage.json',
      'app://game/..%2f..%2fetc/passwd',
      'app://game/..%5cpackage.json',
      'app://game/..%2fdist-electron/main.cjs',
      'app://game/%00',
      'app://game/%zz',
      'app://other/index.html',
      'file:///etc/passwd',
      'nonsense',
    ])
      expect(fileFor(root, bad), bad).toBeNull();
  });
});

describe('window state', () => {
  const main = { x: 2560, y: 0, width: 2560, height: 1400 };
  const left = { x: 0, y: 0, width: 2560, height: 1440 };

  it('starts fullscreen the first time and after a broken file', () => {
    for (const text of [null, '', '{', 'null', '7', '{"mode":"sideways"}'])
      expect(parseWindowState(text)).toEqual(FIRST_START);
  });

  it('reads back what was saved, without a broken box', () => {
    const box = { x: 40, y: 50, width: 1500, height: 900 };
    expect(parseWindowState(JSON.stringify({ mode: 'windowed', box }))).toEqual({ mode: 'windowed', box });
    expect(parseWindowState('{"mode":"windowed","box":{"x":1}}')).toEqual({ mode: 'windowed', box: null });
  });

  it('keeps the saved place on any screen that is still there', () => {
    const box = { x: 40, y: 50, width: 1500, height: 900 };
    expect(placeWindow(box, [main, left], main)).toEqual(box);
  });

  it('comes back to the main screen when the saved one is gone', () => {
    const box = { x: 40, y: 50, width: 1500, height: 900 };
    expect(placeWindow(box, [main], main)).toEqual({ x: 3090, y: 250, width: 1500, height: 900 });
    // Its title bar above the screen can't be grabbed either.
    expect(placeWindow({ ...box, x: 2600, y: -400 }, [main], main).y).toBe(250);
  });

  it('is never smaller than the least size', () => {
    const small = placeWindow({ x: 10, y: 10, width: 300, height: 200 }, [left], left);
    expect([small.width, small.height]).toEqual([MIN_WIDTH, MIN_HEIGHT]);
    const deck = { x: 0, y: 0, width: 1280, height: 800 };
    expect(placeWindow(null, [deck], deck)).toEqual({ x: 0, y: 40, width: 1280, height: 720 });
  });

  it('switches on F11 and Alt+Enter, once a press', () => {
    const key = { type: 'keyDown', key: 'F11', alt: false, isAutoRepeat: false };
    expect(isSwitchKey(key)).toBe(true);
    expect(isSwitchKey({ ...key, key: 'Enter', alt: true })).toBe(true);
    expect(isSwitchKey({ ...key, key: 'Enter' })).toBe(false);
    expect(isSwitchKey({ ...key, isAutoRepeat: true })).toBe(false);
    expect(isSwitchKey({ ...key, type: 'keyUp' })).toBe(false);
  });
});
