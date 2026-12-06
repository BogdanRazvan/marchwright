/**
 * Fight! as one continuous scene (spec 0070 E): the placement panels slide off the board first, then
 * the fight starts on the same view (the battle opens on the lineup's camera and eases its framing
 * to the battle's). Reduced motion starts at once.
 */
import { calmMotion } from '../render3d/graphics';
import { useGame } from './store';

/** How long the panels take to slide away (ms). */
export const HANDOFF_MS = 240;

/** How long the Fight flag's swords take to swing in and strike before the handoff (ms, spec 0074). */
export const CLASH_MS = 380;

let leaving = false;
let clashing = false;

/**
 * Fight with the flag's clash first (spec 0074): the swords swing in and strike, then `startFight`.
 * Reduced motion skips the clash.
 */
export function fightWithClash(): void {
  if (clashing || leaving) return;
  if (calmMotion() || typeof document === 'undefined') return startFight();
  clashing = true;
  document.documentElement.classList.add('clashing');
  window.setTimeout(() => {
    clashing = false;
    document.documentElement.classList.remove('clashing');
    startFight();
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
