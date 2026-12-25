/** `--smoke` (spec 0165): start, open the title, write a save and read it back from disk, then exit with 0 or 1. */
import type { WebContents } from 'electron';

const TIME_LIMIT_MS = 60_000;

/** A run no version of the game has. */
const FILE = 'run.v0.json';
const TEXT = '{"smoke":true}';

/** Runs in the page: resolves once the title's menu is there and a save is on disk. */
const CHECK = `new Promise((done, fail) => {
  const look = () => {
    if (!document.querySelector('.title-place')) return setTimeout(look, 100);
    window.desktop.write('${FILE}', '${TEXT}').then(done, fail);
  };
  look();
})`;

export async function smokeTest(
  page: WebContents,
  readSaves: () => Promise<Readonly<Record<string, string>>>,
): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_done, fail) => {
    timer = setTimeout(() => fail(new Error('the title did not open in time')), TIME_LIMIT_MS);
  });
  try {
    await Promise.race([page.executeJavaScript(CHECK), late]);
  } finally {
    clearTimeout(timer);
  }
  if ((await readSaves())[FILE] !== TEXT) throw new Error('the save was not kept');
}
