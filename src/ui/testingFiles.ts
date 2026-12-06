/**
 * Where the testing area keeps what it learns (spec 0078): the repo's docs/playtest files through the dev
 * server (src/tools/testingSaves.ts), with this browser's storage as the fallback in a built game.
 */
import {
  EMPTY_BANK,
  parseBank,
  parseModel,
  DEFAULT_MODEL,
  type MatchBank,
  type MatchModel,
} from './matchModel';

const store = {
  get(key: string): unknown {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  },
  set(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Full or blocked storage: the file copy (dev) still has it.
    }
  },
};

async function getJson(url: string): Promise<unknown> {
  try {
    const r = await fetch(url);
    return r.ok ? ((await r.json()) as unknown) : null;
  } catch {
    return null;
  }
}

async function putJson(url: string, value: unknown): Promise<boolean> {
  try {
    const r = await fetch(url, { method: 'PUT', body: JSON.stringify(value, null, 2) });
    return r.ok;
  } catch {
    return false;
  }
}

/** The repo's model when the dev server has one, else this browser's, else the default. */
export async function loadModel(): Promise<MatchModel> {
  const file = parseModel(await getJson('/__testing/model'));
  const local = parseModel(store.get('marchwright.matchModel'));
  return file.learned >= local.learned && file !== DEFAULT_MODEL ? file : local;
}

export function saveModel(m: MatchModel): void {
  store.set('marchwright.matchModel', m);
  void putJson('/__testing/model', m);
}

export async function loadBank(): Promise<MatchBank> {
  const file = parseBank(await getJson('/__testing/bank'));
  return file.matches.length > 0 ? file : parseBank(store.get('marchwright.matchBank') ?? EMPTY_BANK);
}

export function saveBank(b: MatchBank): void {
  store.set('marchwright.matchBank', b);
  void putJson('/__testing/bank', b);
}

/** Appends one batch's entry to docs/playtest/fight-stats.md; resolves to the file, or null without the dev server. */
export async function saveFightStats(markdown: string): Promise<string | null> {
  try {
    const r = await fetch('/__testing/fight-stats', { method: 'POST', body: markdown });
    return r.ok ? await r.text() : null;
  } catch {
    return null;
  }
}
