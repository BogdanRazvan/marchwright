/** The achievements on disk and on Steam (spec 0165). The file comes first, so one earned without Steam is never lost. */
import { ACHIEVEMENTS, readAchievements, withAchievement } from '../src/platform/files';
import type { SaveFiles } from './files';
import type { Steam } from './steam';

export interface Achievements {
  /** Fails when the list didn't reach the disk; Steam is told all the same. */
  unlock(id: string): Promise<void>;
  /** Everything earned so far, for what Steam missed. It ignores what it already has. */
  sendAll(): void;
}

export function keepAchievements(
  files: Pick<SaveFiles, 'all' | 'write'>,
  steam: Pick<Steam, 'unlock'> | null,
): Achievements {
  const list = (): string | null => files.all()[ACHIEVEMENTS] ?? null;
  return {
    async unlock(id) {
      const text = withAchievement(list(), id);
      try {
        if (text !== null) await files.write(ACHIEVEMENTS, text);
      } finally {
        steam?.unlock(id);
      }
    },
    sendAll() {
      if (steam) for (const id of readAchievements(list())) if (typeof id === 'string') steam.unlock(id);
    },
  };
}
