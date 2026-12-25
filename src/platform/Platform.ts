/**
 * Everything platform-specific goes through here. Today: BrowserPlatform (localStorage).
 * The desktop window and Quit are in `desktop.ts`. Later: ElectronPlatform (fs saves + Steamworks achievements / cloud) with the same interface.
 */
export interface Platform {
  readonly id: 'browser' | 'electron';
  readonly saves: {
    load(slot: string): Promise<string | null>;
    save(slot: string, data: string): Promise<void>;
    remove(slot: string): Promise<void>;
  };
  readonly achievements: {
    unlock(id: string): Promise<void>;
  };
  /** Wall clock for save timestamps; the core never calls this. */
  now(): number;
}
