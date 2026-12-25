/**
 * The save files by name (spec 0165), as the page and the desktop shell both know them. The page says only a
 * name; the shell picks the folder and refuses any other name.
 */

/** Files that stay on the machine. The others belong to the player and follow the account. */
const MACHINE = ['graphics.json', 'testing.json'];
const PLAYER = [
  'trial.json',
  'daily-scores.json',
  'history.json',
  'settings.json',
  'keys.json',
  'audio.json',
];

/** Written by the shell alone, when something is unlocked. */
export const ACHIEVEMENTS = 'achievements.json';

/** The ids in the list. Also what a newer version may have put there, so that it is written back. */
export function readAchievements(text: string | null): unknown[] {
  try {
    const list: unknown = JSON.parse(text ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** The list with `id` in it, or null when it was there. */
export function withAchievement(text: string | null, id: string): string | null {
  const list = readAchievements(text);
  return list.includes(id) ? null : JSON.stringify([...list, id]);
}

/** A run's file carries its save version, so a newer game leaves an older run alone. */
const RUNS = /^(run|daily)\.v\d{1,6}\.json$/;
/** A run that couldn't be loaded, kept aside. A second one gets a number. */
const BROKEN = /^(run|daily)\.v\d{1,6}\.broken\d{0,3}\.json$/;

export const isMachineFile = (file: string): boolean => MACHINE.includes(file);
export const isPlayerFile = (file: string): boolean =>
  PLAYER.includes(file) || file === ACHIEVEMENTS || RUNS.test(file) || BROKEN.test(file);
export const isRunFile = (file: string): boolean => RUNS.test(file);
export const isBrokenRun = (file: string): boolean => BROKEN.test(file);

export const pageMayWrite = (file: unknown): file is string =>
  typeof file === 'string' && file !== ACHIEVEMENTS && (isMachineFile(file) || isPlayerFile(file));
