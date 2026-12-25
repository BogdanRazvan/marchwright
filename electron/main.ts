/**
 * The desktop shell (spec 0165): one window that shows the built game. The page is locked down; whatever
 * touches the computer happens here, and the page asks for it through `preload.ts`.
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  net,
  protocol,
  screen,
  session,
  type IpcMainInvokeEvent,
} from 'electron';
import {
  WINDOW_MODES,
  type DesktopBoot,
  type DesktopChannels,
  type WindowMode,
} from '../src/platform/desktop';
import { fileFor, PAGE, POLICY, SCHEME } from './page';
import { smokeTest } from './smoke';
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
  window: 'desktop:window',
  windowChanged: 'desktop:windowChanged',
};

/** `npm run desktop` shows the dev server instead of the built files. A packaged game never does. */
const devServer = app.isPackaged ? undefined : process.env['MARCHWRIGHT_DEV_URL'];
const page = devServer ?? PAGE;

/** The build's own check: it starts hidden, in an empty folder, and says with its exit code whether the game opens. */
const smoke = process.argv.includes('--smoke');

// Runs from the repo keep their own folder (and so their own lock), apart from an installed game's saves.
if (smoke) app.setPath('userData', mkdtempSync(join(tmpdir(), 'marchwright-smoke-')));
else if (!app.isPackaged) app.setPath('userData', `${app.getPath('userData')}-dev`);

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
  w.on('close', save);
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

function answerPage(): void {
  ipcMain.handle(CHANNELS.boot, (e): DesktopBoot => {
    if (!fromGame(e) || !win) throw new Error('refused');
    return {
      version: app.getVersion(),
      platform: process.platform,
      windowMode: win.isFullScreen() ? 'fullscreen' : 'windowed',
    };
  });
  ipcMain.handle(CHANNELS.window, (e, command: unknown) => {
    if (!fromGame(e) || !win) throw new Error('refused');
    if (command === 'quit') win.close();
    else if (WINDOW_MODES.some((m) => m === command)) win.setFullScreen(command === 'fullscreen');
    else throw new Error('refused');
  });
}

async function start(): Promise<void> {
  await app.whenReady();
  Menu.setApplicationMenu(null);
  if (devServer === undefined) serveGame();
  lockDown();
  answerPage();
  win = openWindow();
  let reloaded = false;
  app.on('child-process-gone', (_e, gone) => {
    if (gone.type !== 'GPU' || gone.reason === 'clean-exit' || reloaded) return;
    reloaded = true;
    win?.webContents.reload();
  });
  await win.loadURL(page);
  if (smoke) {
    await smokeTest(win.webContents);
    console.log(`Marchwright ${app.getVersion()} opens and saves`);
    app.exit(0);
  }
}

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  });
  app.on('window-all-closed', () => app.quit());
  start().catch((e: unknown) => {
    const why = e instanceof Error ? e.message : String(e);
    if (smoke) console.error(`smoke test failed: ${why}`);
    else dialog.showErrorBox('Marchwright could not start', why);
    app.exit(1);
  });
} else {
  app.quit();
}
