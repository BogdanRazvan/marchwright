/** `--smoke` (spec 0165): start, open the title, write a save and read it back, then exit with 0 or 1. */
import type { WebContents } from 'electron';

const TIME_LIMIT_MS = 60_000;

/** Runs in the page: resolves once the title's menu is there and a save survives a round trip. */
const CHECK = `new Promise((done, fail) => {
  const look = () => {
    if (!document.querySelector('.title-place')) return setTimeout(look, 100);
    const key = 'marchwright:save:smoke';
    localStorage.setItem(key, 'ok');
    const kept = localStorage.getItem(key) === 'ok';
    localStorage.removeItem(key);
    kept ? done() : fail(new Error('the save was not kept'));
  };
  look();
})`;

export async function smokeTest(page: WebContents): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_done, fail) => {
    timer = setTimeout(() => fail(new Error('the title did not open in time')), TIME_LIMIT_MS);
  });
  try {
    await Promise.race([page.executeJavaScript(CHECK), late]);
  } finally {
    clearTimeout(timer);
  }
}
