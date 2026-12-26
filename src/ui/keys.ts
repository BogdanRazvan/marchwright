/**
 * Keyboard shortcuts (spec 0080): every game key is an action with a default key, rebindable on the
 * settings screen and kept in the platform's store. Esc is not an action: it always goes back.
 */
import { useEffect, useState } from 'react';
import { getPlatform, setShared } from '../platform';

export type KeyAction =
  | 'library'
  | 'mute'
  | 'warband'
  | 'recipes'
  | 'fight'
  | 'speedNormal'
  | 'speedFast'
  | 'pause'
  | 'skip'
  | 'continue'
  | 'damage'
  | 'again';

export interface KeyActionDef {
  readonly id: KeyAction;
  readonly label: string;
  readonly group: KeyGroup;
  readonly key: string;
}

export type KeyGroup = 'Anywhere' | 'On a run' | 'Battle' | 'Testing area';
export const KEY_GROUPS: readonly KeyGroup[] = ['Anywhere', 'On a run', 'Battle', 'Testing area'];

/** The actions in settings order; `key` is the default, as `KeyboardEvent.key` in lower case. */
export const KEY_ACTIONS: readonly KeyActionDef[] = [
  { id: 'library', label: 'Character library', group: 'Anywhere', key: 'l' },
  { id: 'mute', label: 'Mute and unmute', group: 'Anywhere', key: 'm' },
  { id: 'warband', label: 'Warband, or your army inside a place', group: 'On a run', key: 'w' },
  { id: 'recipes', label: 'Item recipes', group: 'On a run', key: 'r' },
  { id: 'fight', label: 'Fight (when your line is ready)', group: 'On a run', key: 'enter' },
  { id: 'speedNormal', label: 'Normal speed (1×)', group: 'Battle', key: '1' },
  { id: 'speedFast', label: 'Fast speed (4×)', group: 'Battle', key: '4' },
  { id: 'pause', label: 'Pause and resume', group: 'Battle', key: ' ' },
  { id: 'skip', label: 'Skip to the end', group: 'Battle', key: 's' },
  { id: 'continue', label: 'Continue after the fight', group: 'Battle', key: 'enter' },
  { id: 'damage', label: 'Damage report', group: 'Battle', key: 'd' },
  { id: 'again', label: 'Fight again', group: 'Testing area', key: 'r' },
];

export type KeyBindings = Readonly<Record<KeyAction, string>>;

export const DEFAULT_KEYS: KeyBindings = Object.fromEntries(KEY_ACTIONS.map((a) => [a.id, a.key])) as Record<
  KeyAction,
  string
>;

/**
 * A second key for each action that never changes (spec 0165): the Steam Deck's buttons press these, so a player's own
 * keys can't break the shipped layout. The settings don't show them. Steam's editor has no F13 to F24, F11 and F12 are
 * taken (fullscreen, Steam's screenshots), and F5 reloads a browser, so it may not start a fight.
 */
export const FIXED_KEYS: Readonly<Record<KeyAction, string>> = {
  library: 'f1',
  mute: 'f2',
  warband: 'f3',
  recipes: 'f4',
  again: 'f5',
  fight: 'f6',
  speedNormal: 'f7',
  speedFast: 'f8',
  pause: 'f9',
  skip: 'f10',
  continue: 'insert',
  damage: 'delete',
};

/** Keys that can't be bound: Esc goes back, Tab moves focus, lone modifiers, and the fixed keys. */
const RESERVED = new Set([
  ...Object.values(FIXED_KEYS),
  'escape',
  'tab',
  'shift',
  'control',
  'alt',
  'meta',
  'capslock',
  'dead',
  'unidentified',
]);

/** A key as `KeyboardEvent.key` in lower case, or null if it can't be bound. */
export function keyOf(e: Pick<KeyboardEvent, 'key'>): string | null {
  const k = e.key.toLowerCase();
  return RESERVED.has(k) ? null : k;
}

/** Bindings read back from storage: unknown actions dropped, bad or reserved keys back to the default. */
export function parseKeys(raw: unknown): KeyBindings {
  const out: Record<KeyAction, string> = { ...DEFAULT_KEYS };
  if (raw && typeof raw === 'object')
    for (const a of KEY_ACTIONS) {
      const v = (raw as Record<string, unknown>)[a.id];
      if (typeof v === 'string' && v.length > 0 && !RESERVED.has(v)) out[a.id] = v;
    }
  return out;
}

function read(raw: string | null): KeyBindings {
  try {
    return raw ? parseKeys(JSON.parse(raw)) : DEFAULT_KEYS;
  } catch {
    return DEFAULT_KEYS;
  }
}

let current = read(getPlatform().store.get('keys'));
const listeners = new Set<(k: KeyBindings) => void>();

function save(next: KeyBindings): void {
  current = next;
  setShared(getPlatform().store, 'keys', read, current);
  for (const fn of listeners) fn(current);
}

export function getKeys(): KeyBindings {
  return current;
}

/** Whether a key press is this action's key, the player's or the fixed one (no Ctrl, Alt or Cmd held). */
export function pressed(e: KeyboardEvent, action: KeyAction): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  const key = e.key.toLowerCase();
  return key === current[action] || key === FIXED_KEYS[action];
}

/** The other actions in the same group already on this key (they would both fire). */
export function clashes(action: KeyAction, key: string, keys: KeyBindings = current): KeyAction[] {
  const group = KEY_ACTIONS.find((a) => a.id === action)?.group;
  const shared = (g: KeyGroup | undefined): boolean =>
    g === group || g === 'Anywhere' || group === 'Anywhere';
  return KEY_ACTIONS.filter((a) => a.id !== action && keys[a.id] === key && shared(a.group)).map((a) => a.id);
}

/** Bind an action to a key; an action in the same group on that key takes this action's old key. */
export function bindKey(action: KeyAction, key: string): void {
  if (RESERVED.has(key)) return;
  const next: Record<KeyAction, string> = { ...current };
  for (const other of clashes(action, key)) next[other] = current[action];
  next[action] = key;
  save(next);
}

export function resetKeys(): void {
  save(DEFAULT_KEYS);
}

/** How a key reads on screen. */
export function keyLabel(key: string): string {
  const names: Record<string, string> = {
    ' ': 'Space',
    enter: 'Enter',
    backspace: 'Backspace',
    arrowup: '↑',
    arrowdown: '↓',
    arrowleft: '←',
    arrowright: '→',
    home: 'Home',
    end: 'End',
    pageup: 'Page Up',
    pagedown: 'Page Down',
  };
  return names[key] ?? (key.length === 1 ? key.toUpperCase() : key.charAt(0).toUpperCase() + key.slice(1));
}

/** The bindings, re-rendering when they change. */
export function useKeys(): KeyBindings {
  const [k, setK] = useState(current);
  useEffect(() => {
    listeners.add(setK);
    return () => {
      listeners.delete(setK);
    };
  }, []);
  return k;
}
