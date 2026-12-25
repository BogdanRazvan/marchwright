/** Fullscreen, on the desktop through the shell and in the browser through the page (spec 0165). */
import { useSyncExternalStore } from 'react';
import { desktopWindow, desktopWindowMode, onDesktop, watchWindowMode } from '../platform/desktop';

function watch(fn: () => void): () => void {
  if (onDesktop()) return watchWindowMode(fn);
  document.addEventListener('fullscreenchange', fn);
  return () => document.removeEventListener('fullscreenchange', fn);
}

function isFull(): boolean {
  return onDesktop() ? desktopWindowMode() === 'fullscreen' : document.fullscreenElement !== null;
}

export function setFullscreen(on: boolean): void {
  if (onDesktop()) desktopWindow(on ? 'fullscreen' : 'windowed');
  else if (on) void document.documentElement.requestFullscreen?.();
  else if (document.fullscreenElement) void document.exitFullscreen();
}

export function useFullscreen(): boolean {
  return useSyncExternalStore(watch, isFull);
}
