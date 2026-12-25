/**
 * The desktop shell (spec 0165): one window that shows the built game. The page is locked down; whatever
 * touches the computer happens here, and the page asks for it through `preload.ts`.
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  ipcMain,
  Menu,
  net,
  protocol,
  screen,
  session,
  shell,
  type IpcMainInvokeEvent,
} from 'electron';
import {
  WINDOW_MODES,
  type DesktopBoot,
  type DesktopChannels,
  type WindowMode,
} from '../src/platform/desktop';
import { achievements as known } from '../src/content/achievements';
import { isScore, isTable } from '../src/platform/board';
import { ACHIEVEMENTS, pageMayWrite } from '../src/platform/files';
import { openAccount } from './account';
import { keepAchievements, type Achievements } from './achievements';
import { codeOf, SaveFiles } from './files';
import { logConsole, openLog, reportText, type Log } from './log';
import { fileFor, PAGE, POLICY, SCHEME } from './page';
import { statusOf } from './presence';
import { smokeTest } from './smoke';
import { connectSteam, loadSteam, relaunches, type Steam } from './steam';
import {
  isSwitchKey,
  MIN_HEIGHT,
  MIN_WIDTH,
  parseWindowState,
  placeWindow,
  type Box,
  type WindowState,
} from './windowState';

const CHANNELS: DesktopChannels = {
  boot: 'desktop:boot',
  write: 'desktop:write',
  flush: 'desktop:flush',
  unlock: 'desktop:unlock',
  presence: 'desktop:presence',
  boardSubmit: 'desktop:board.submit',
  boardRead: 'desktop:board.read',
  report: 'desktop:report',
  window: 'desktop:window',
  windowChanged: 'desktop:windowChanged',
  log: 'desktop:log',
};

/** `npm run desktop` shows the dev server instead of the built files. A packaged game never does. */
const devServer = app.isPackaged ? undefined : process.env['MARCHWRIGHT_DEV_URL'];
const page = devServer ?? PAGE;

/** The build's own check: it starts hidden, in an empty folder, and says with its exit code whether the game opens. */
const smoke = process.argv.includes('--smoke');

/** Put in by `vite.electron.config.ts`. */
declare const __STEAM_APP_ID__: number;

// Runs from the repo keep their own folder (and so their own lock), apart from an installed game's saves.
if (smoke) app.setPath('userData', mkdtempSync(join(tmpdir(), 'marchwright-smoke-')));
else if (!app.isPackaged) app.setPath('userData', `${app.getPath('userData')}-dev`);

const log = openLog(join(app.getPath('userData'), 'logs'));
logConsole(log);
// Only listens: Electron still shows its own dialog.
process.on('uncaughtExceptionMonitor', (e) => log.write(`main error: ${e.stack ?? e.message}`));
process.on('unhandledRejection', (e) => console.error('main rejection:', e));

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

let win: BrowserWindow | null = null;

function serveGame(): void {
  const root = join(app.getAppPath(), 'dist');
  protocol.handle(SCHEME, async (request) => {
    const file = fileFor(root, request.url);
    if (file === null) return new Response(null, { status: 403 });
    try {
      const found = await net.fetch(pathToFileURL(file).toString());
      const headers = new Headers(found.headers);
      headers.set('Content-Security-Policy', POLICY);
      return new Response(found.body, { status: found.status, headers });
    } catch {
      return new Response(null, { status: 404 });
    }
  });
}

function lockDown(): void {
  const allowed = (permission: string): boolean => permission === 'clipboard-sanitized-write';
  session.defaultSession.setPermissionRequestHandler((_page, permission, answer) =>
    answer(allowed(permission)),
  );
  session.defaultSession.setPermissionCheckHandler((_page, permission) => allowed(permission));
  app.on('web-contents-created', (_e, contents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-navigate', (e) => {
      // The dev server reloads the page by itself; nothing else may move it.
      if (devServer === undefined || !e.url.startsWith(devServer)) e.preventDefault();
    });
  });
}

const stateFile = (): string => join(app.getPath('userData'), 'local', 'window.json');

function readState(): WindowState {
  try {
    return parseWindowState(readFileSync(stateFile(), 'utf8'));
  } catch {
    return parseWindowState(null);
  }
}

function writeState(state: WindowState): void {
  try {
    mkdirSync(dirname(stateFile()), { recursive: true });
    writeFileSync(stateFile(), JSON.stringify(state));
  } catch (e) {
    console.error('could not save the window state', e);
  }
}

/** How long closing waits for the last saves. */
const FLUSH_MS = 2000;

/** Once the game closes: when to stop waiting. */
let closeBy: number | null = null;

const beforeClosing = async (saved: Promise<unknown>): Promise<void> => {
  closeBy ??= Date.now() + FLUSH_MS;
  await Promise.race([saved.catch(() => undefined), wait(Math.max(0, closeBy - Date.now()))]);
};

function openWindow(): BrowserWindow {
  const state = readState();
  const place = placeWindow(
    state.box,
    screen.getAllDisplays().map((d) => d.workArea),
    screen.getPrimaryDisplay().workArea,
  );
  let mode: WindowMode = state.mode;
  let box: Box = place;

  const w = new BrowserWindow({
    ...place,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT,
    fullscreen: mode === 'fullscreen' && !smoke,
    show: false,
    title: 'Marchwright',
    icon: join(app.getAppPath(), 'electron', 'icon.png'),
    backgroundColor: '#0c0b08',
    webPreferences: {
      preload: join(app.getAppPath(), 'dist-electron', 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });

  // The size and place are the window's own, so nothing is noted while it is fullscreen or on its way there or back.
  let settle: NodeJS.Timeout | undefined;
  const save = (): void => {
    clearTimeout(settle);
    if (mode === 'windowed' && !w.isFullScreen() && !w.isMinimized()) box = w.getNormalBounds();
    writeState({ mode, box });
  };
  const saveSoon = (): void => {
    clearTimeout(settle);
    settle = setTimeout(save, 500);
  };
  const changed = (to: WindowMode): void => {
    mode = to;
    w.webContents.send(CHANNELS.windowChanged, mode);
    saveSoon();
  };
  w.on('enter-full-screen', () => changed('fullscreen'));
  w.on('leave-full-screen', () => changed('windowed'));
  w.on('resize', saveSoon);
  w.on('move', saveSoon);
  let closing = false;
  w.on('close', (e) => {
    e.preventDefault();
    if (closing) return;
    closing = true;
    save();
    // Asked through the page, so that what it still has to send comes first.
    void beforeClosing(w.webContents.executeJavaScript('window.desktop.flush()')).then(() => w.destroy());
  });
  w.on('closed', () => {
    win = null;
  });
  if (!smoke) w.once('ready-to-show', () => w.show());

  w.webContents.on('before-input-event', (e, input) => {
    if (isSwitchKey(input)) {
      e.preventDefault();
      w.setFullScreen(!w.isFullScreen());
    } else if (devServer !== undefined && input.type === 'keyDown' && input.key === 'F12') {
      w.webContents.toggleDevTools();
    }
  });
  return w;
}

/** A call counts only from the game's own page. */
function fromGame(e: IpcMainInvokeEvent): boolean {
  return (
    e.senderFrame !== null &&
    e.senderFrame === win?.webContents.mainFrame &&
    e.senderFrame.url.startsWith(page)
  );
}

/** "Report a problem": what we need to know goes on the clipboard, and the log's folder opens. Nothing is sent. */
async function report({ dir }: Log): Promise<void> {
  const gpu = await app.getGPUInfo('basic').catch(() => null);
  await clipboard.writeText(reportText(app.getVersion(), gpu));
  mkdirSync(dir, { recursive: true });
  const failed = await shell.openPath(dir);
  if (failed === '') return;
  console.error(`could not open the log folder: ${failed}`);
  throw new Error('not opened');
}

function answerPage(
  files: SaveFiles,
  achievements: Achievements,
  leftRun: boolean,
  steam: Steam | null,
): void {
  ipcMain.handle(CHANNELS.boot, (e): DesktopBoot => {
    if (!fromGame(e) || !win) throw new Error('refused');
    return {
      version: app.getVersion(),
      platform: process.platform,
      steam: steam !== null,
      testing: process.argv.includes('--testing'),
      windowMode: win.isFullScreen() ? 'fullscreen' : 'windowed',
      files: files.all(),
      leftRun,
    };
  });
  ipcMain.handle(CHANNELS.write, async (e, file: unknown, text: unknown) => {
    if (!fromGame(e) || !pageMayWrite(file) || (text !== null && typeof text !== 'string')) {
      console.error('refused to write a file');
      throw new Error('refused');
    }
    const failed = await files.write(file, text).then(() => null, codeOf);
    if (failed === null) return;
    // Only the code: the full error names the player's folders and Steam ID.
    console.error(`could not save ${file} (${failed})`);
    throw new Error('not saved');
  });
  ipcMain.handle(CHANNELS.flush, async (e) => {
    if (!fromGame(e)) throw new Error('refused');
    await files.flush();
  });
  ipcMain.handle(CHANNELS.unlock, async (e, id: unknown) => {
    const def = fromGame(e) ? known.find((a) => a.id === id) : undefined;
    if (!def) {
      console.error('refused to unlock an achievement');
      throw new Error('refused');
    }
    const failed = await achievements.unlock(def.id).then(() => null, codeOf);
    if (failed === null) return;
    console.error(`could not save ${ACHIEVEMENTS} (${failed})`);
    throw new Error('not saved');
  });
  ipcMain.handle(CHANNELS.presence, (e, now: unknown) => {
    const status = fromGame(e) ? statusOf(now) : null;
    if (!status) {
      console.error('refused a friend status');
      throw new Error('refused');
    }
    steam?.show(status);
  });
  const offline = (e: unknown): 'offline' => {
    console.error(`the daily table failed: ${e instanceof Error ? e.message : String(e)}`);
    return 'offline';
  };
  ipcMain.handle(CHANNELS.boardSubmit, (e, table: unknown, score: unknown) => {
    if (!fromGame(e) || !isTable(table) || !isScore(score)) {
      console.error('refused a daily score');
      throw new Error('refused');
    }
    return steam ? steam.board.submit(table, score).catch(offline) : 'offline';
  });
  ipcMain.handle(CHANNELS.boardRead, (e, table: unknown) => {
    if (!fromGame(e) || !isTable(table)) {
      console.error('refused to read a table');
      throw new Error('refused');
    }
    return steam ? steam.board.read(table).catch(offline) : 'offline';
  });
  ipcMain.handle(CHANNELS.report, async (e) => {
    if (!fromGame(e)) throw new Error('refused');
    await report(log);
  });
  ipcMain.handle(CHANNELS.log, (e, text: unknown) => {
    if (!fromGame(e) || typeof text !== 'string') throw new Error('refused');
    log.write(text);
  });
  ipcMain.handle(CHANNELS.window, (e, command: unknown) => {
    if (!fromGame(e) || !win) throw new Error('refused');
    if (command === 'quit') win.close();
    else if (WINDOW_MODES.some((m) => m === command)) win.setFullScreen(command === 'fullscreen');
    else throw new Error('refused');
  });
}

async function start(steam: Steam | null): Promise<void> {
  await app.whenReady();
  Menu.setApplicationMenu(null);
  if (devServer === undefined) serveGame();
  lockDown();
  const root = app.getPath('userData');
  const account = await openAccount(root, steam?.id ?? null);
  const local = join(root, 'local');
  const files = await SaveFiles.open(account.dir, local);
  const achievements = keepAchievements(files, steam);
  answerPage(files, achievements, account.leftRun, steam);
  // Once more here, for a window that went without asking.
  app.on('window-all-closed', () => void beforeClosing(files.flush()).then(() => app.quit()));
  win = openWindow();
  win.webContents.on('render-process-gone', (_e, gone) => console.error(`the page is gone: ${gone.reason}`));
  let reloaded = false;
  app.on('child-process-gone', (_e, gone) => {
    if (gone.reason !== 'clean-exit') console.error(`the ${gone.type} process is gone: ${gone.reason}`);
    if (gone.type !== 'GPU' || gone.reason === 'clean-exit' || reloaded) return;
    reloaded = true;
    win?.webContents.reload();
  });
  await win.loadURL(page);
  achievements.sendAll();
  if (smoke) {
    await smokeTest(win.webContents, async () => (await SaveFiles.open(account.dir, local)).all());
    console.log(`Marchwright ${app.getVersion()} opens and saves`);
    app.exit(0);
  }
}

async function launch(): Promise<void> {
  const alone = smoke || process.argv.includes('--no-steam');
  const folder = app.isPackaged
    ? join(process.resourcesPath, 'steam')
    : join(app.getAppPath(), 'vendor', 'steam');
  const sdk = alone ? null : await loadSteam(folder);
  // Before the lock, or the copy Steam starts would find it taken and go as well.
  if (sdk && app.isPackaged && relaunches(sdk, __STEAM_APP_ID__)) return app.exit(0);
  if (!app.requestSingleInstanceLock()) return app.quit();
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  });
  const steam = sdk && connectSteam(sdk, __STEAM_APP_ID__);
  // The last thing before the game goes, once the saves are on disk.
  app.on('quit', () => steam?.close());
  await start(steam);
}

launch().catch((e: unknown) => {
  const why = e instanceof Error ? e.message : String(e);
  console.error(smoke ? 'smoke test failed:' : 'could not start:', e);
  if (!smoke) dialog.showErrorBox('Marchwright could not start', why);
  app.exit(1);
});
