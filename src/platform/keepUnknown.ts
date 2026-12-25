import type { Store, StoreName } from './Platform';

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * `next` with everything in `raw` that this version doesn't understand (spec 0165). `was` is how this version read
 * `raw`: where `next` still says the same, nobody changed it, so the raw value stays, known or not.
 */
function merge(raw: unknown, was: unknown, next: unknown): unknown {
  if (!isObj(raw) || !isObj(next)) return was === next ? raw : next;
  const known = isObj(was) ? was : {};
  const out: Record<string, unknown> = {};
  // Read before and gone now: taken out on purpose.
  for (const [k, v] of Object.entries(raw)) if (k in next || !(k in known)) out[k] = v;
  for (const [k, v] of Object.entries(next)) out[k] = k in raw ? merge(raw[k], known[k], v) : v;
  return out;
}

/**
 * Writes a file that players on other versions share through Steam Cloud: fields and values of a newer version stay
 * in it. `read` is the file's own reader.
 */
export function setShared<T extends object>(
  store: Store,
  name: StoreName,
  read: (raw: string | null) => T,
  next: T,
): void {
  const text = store.get(name);
  let raw: unknown = null;
  try {
    raw = JSON.parse(text ?? 'null');
  } catch {
    // Unreadable: written anew.
  }
  store.set(name, JSON.stringify(isObj(raw) ? merge(raw, read(text), next) : next));
}
