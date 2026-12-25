/** Sends the page's errors to the desktop log (spec 0165). */

/** An error in every frame must not fill the log: each is sent once a visit, up to this many. */
const MOST = 100;

const textOf = (v: unknown): string =>
  v instanceof Error ? (v.stack ?? `${v.name}: ${v.message}`) : String(v);

export function watchErrors(page: Pick<Window, 'addEventListener'>, send: (text: string) => void): void {
  const sent = new Set<string>();
  const once = (text: string): void => {
    if (sent.has(text) || sent.size >= MOST) return;
    sent.add(text);
    send(text);
  };
  page.addEventListener('error', (e) =>
    once(`page error: ${e.error ? textOf(e.error) : `${e.message} (${e.filename}:${e.lineno})`}`),
  );
  page.addEventListener('unhandledrejection', (e) => once(`page rejection: ${textOf(e.reason)}`));
  const say = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    say(...args);
    once(`page: ${args.map(textOf).join(' ')}`);
  };
}
