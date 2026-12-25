/** The only door between the page and the computer (spec 0165). The page is sandboxed: this file may import types only. */
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type { BoardRows, Submitted } from '../src/platform/board';
import type { DesktopBoot, DesktopBridge, DesktopChannels, WindowMode } from '../src/platform/desktop';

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

const bridge: DesktopBridge = {
  boot: () => ipcRenderer.invoke(CHANNELS.boot) as Promise<DesktopBoot>,
  write: (file, text) => ipcRenderer.invoke(CHANNELS.write, file, text) as Promise<void>,
  flush: () => ipcRenderer.invoke(CHANNELS.flush) as Promise<void>,
  unlock: (id) => ipcRenderer.invoke(CHANNELS.unlock, id) as Promise<void>,
  presence: (now) => ipcRenderer.invoke(CHANNELS.presence, now) as Promise<void>,
  boardSubmit: (table, score) => ipcRenderer.invoke(CHANNELS.boardSubmit, table, score) as Promise<Submitted>,
  boardRead: (table) => ipcRenderer.invoke(CHANNELS.boardRead, table) as Promise<BoardRows | 'offline'>,
  report: () => ipcRenderer.invoke(CHANNELS.report) as Promise<void>,
  window: (command) => ipcRenderer.invoke(CHANNELS.window, command) as Promise<void>,
  log: (text) => ipcRenderer.invoke(CHANNELS.log, text) as Promise<void>,
  onWindowChanged: (fn) => {
    const on = (_e: IpcRendererEvent, mode: WindowMode): void => fn(mode);
    ipcRenderer.on(CHANNELS.windowChanged, on);
    return () => ipcRenderer.off(CHANNELS.windowChanged, on);
  },
};

contextBridge.exposeInMainWorld('desktop', bridge);
