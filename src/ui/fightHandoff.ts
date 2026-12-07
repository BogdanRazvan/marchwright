/**
 * Fight! as one continuous scene (spec 0070 E): the placement panels slide off the board first, then
 * the fight starts on the same view (the battle opens on the lineup's camera and eases its framing
 * to the battle's). Reduced motion starts at once.
 */
import { calmMotion } from '../render3d/graphics';
import { useGame } from './store';

/** How long the panels take to slide away (ms). */
export const HANDOFF_MS = 240;

/** How long the gust runs through the Fight flag before the handoff (ms, spec 0074). The
 * CSS animation reads it as `--clash-ms`. */
export const CLASH_MS = 520;

let leaving = false;
let clashing = false;

/** A fight may start: the prepare screen, with no overlay or fuse choice open and no traveler waiting
 * for an answer (spec 0095). */
export function canFight(): boolean {
  const g = useGame.getState();
  const ph = g.run?.phase;
  if (ph?.kind !== 'prepare' || g.overlay || g.pendingFuse) return false;
  return !(ph.fightEvent?.kind === 'traveler' && ph.fightEvent.side === 'ask');
}

/**
 * Fight with the flag's gust first (spec 0074): a gust runs through the cloth, then `startFight`.
 * Reduced motion skips the gust. If an overlay or a fuse choice opened during the gust, the fight
 * does not start.
 */
export function fightWithClash(): void {
  if (clashing || leaving || !canFight()) return;
  if (calmMotion() || typeof document === 'undefined') return startFight();
  clashing = true;
  const root = document.documentElement;
  root.style.setProperty('--clash-ms', `${CLASH_MS}ms`);
  root.classList.add('clashing');
  window.setTimeout(() => {
    clashing = false;
    root.classList.remove('clashing');
    if (canFight()) startFight();
  }, CLASH_MS);
}

export function startFight(): void {
  if (leaving) return;
  const go = (): void => {
    leaving = false;
    document.documentElement.classList.remove('to-battle');
    const g = useGame.getState();
    if (g.run?.phase.kind === 'prepare') g.dispatch({ type: 'startBattle' });
  };
  if (calmMotion() || typeof document === 'undefined') return go();
  leaving = true;
  document.documentElement.classList.add('to-battle');
  window.setTimeout(go, HANDOFF_MS);
}
