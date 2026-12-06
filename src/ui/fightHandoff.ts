/**
 * Fight! as one continuous scene (spec 0070 E): the placement panels slide off the board first, then
 * the fight starts on the same view (the battle opens on the lineup's camera and eases its framing
 * to the battle's). Reduced motion starts at once.
 */
import { calmMotion } from '../render3d/graphics';
import { useGame } from './store';

/** How long the panels take to slide away (ms). */
export const HANDOFF_MS = 240;

let leaving = false;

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
