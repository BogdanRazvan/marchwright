/** The only door between the page and the computer (spec 0165). The page is sandboxed: this file may import types only. */
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type { DesktopBoot, DesktopBridge, DesktopChannels, WindowMode } from '../src/platform/desktop';

const CHANNELS: DesktopChannels = {
  boot: 'desktop:boot',
  window: 'desktop:window',
  windowChanged: 'desktop:windowChanged',
};

const bridge: DesktopBridge = {
  boot: () => ipcRenderer.invoke(CHANNELS.boot) as Promise<DesktopBoot>,
  window: (command) => ipcRenderer.invoke(CHANNELS.window, command) as Promise<void>,
  onWindowChanged: (fn) => {
    const on = (_e: IpcRendererEvent, mode: WindowMode): void => fn(mode);
    ipcRenderer.on(CHANNELS.windowChanged, on);
    return () => ipcRenderer.off(CHANNELS.windowChanged, on);
  },
};

contextBridge.exposeInMainWorld('desktop', bridge);
