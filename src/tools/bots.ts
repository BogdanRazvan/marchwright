/** The bots by name, for the tools' `--bot`. */
import { botStep } from './bot';
import { playerStep } from './playerBot';

export { playRun, type BotLog } from './bot';

const BOTS: Readonly<Record<string, typeof botStep>> = { player: playerStep, plain: botStep };

export function botNamed(name: string): typeof botStep {
  const step = BOTS[name];
  if (!step) throw new Error(`no bot called ${name}: ${Object.keys(BOTS).join(' or ')}`);
  return step;
}
