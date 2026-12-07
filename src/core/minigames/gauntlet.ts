/**
 * The gauntlet (spec 0059 step 5): one unit of yours against waves of 2, 3 and 4 enemies (spec 0092), carrying its
 * health from wave to wave. Each won wave banks gold; after each you go on or stop with it. If the unit
 * falls you keep what is banked, and it is wounded.
 */
import type { GameCtx } from '../context';
import type { ActDef } from '../defs';
import type { MapNode } from '../map/types';
import { fail, type Draft } from '../run/draft';
import { autoPlace, generateEnemies } from '../run/enemies';
import { unitPower } from '../run/power';
import { mut, stream } from '../run/stream';
import type { MinigamePhase, MinigameSetup, Phase } from '../run/types';
import { endHealth, fightOut, soloSetup, toBattle } from './common';

export function rollGauntlet(ctx: GameCtx, s: Draft, act: ActDef, node: MapNode): MinigameSetup {
  const g = ctx.config.places.minigame.gauntlet;
  const waves = stream(s, 'enemies', (r) =>
    g.counts.map((n, i) => {
      const team = generateEnemies(ctx, act, node, r, undefined, { budgetMult: g.budget[i] ?? 1 })
        .map((u, k) => ({ u, k }))
        .sort((a, b) => unitPower(ctx, b.u) - unitPower(ctx, a.u) || a.k - b.k)
        .slice(0, n)
        .map((x) => x.u);
      // A small budget may field fewer than the wave's count: its weakest steps in again, so a wave is never
      // one on one (spec 0092).
      const weakest = team[team.length - 1];
      while (weakest && team.length < n) team.push(weakest);
      const cells = autoPlace(
        ctx,
        team.map((u) => u.def),
        'enemy',
      );
      return team.map((u, k) => ({ ...u, cell: cells[k] ?? u.cell }));
    }),
  );
  return { game: 'gauntlet', waves };
}

/** Fight the next wave with the unit (picked on `play`). */
export function gauntletWave(ctx: GameCtx, s: Draft, ph: MinigamePhase, uid?: number): void {
  if (ph.setup.game !== 'gauntlet') fail('Not a gauntlet');
  const g = ctx.config.places.minigame.gauntlet;
  const st = ph.state;
  const pick = st.unit ?? uid;
  const u = s.units.find((x) => x.uid === pick);
  if (!u) fail('Pick a unit');
  const wave = st.wave ?? 0;
  const enemy = ph.setup.waves[wave];
  if (!enemy) fail('The gauntlet is over');
  const { input, result } = fightOut(
    ctx,
    s,
    ph.node,
    `gauntlet${wave}`,
    [soloSetup(ctx, u, st.hp ?? 100)],
    enemy,
  );
  const won = result.winner === 'player';
  const banked = (st.banked ?? 0) + (won ? (g.gold[wave] ?? 0) : 0);
  const last = wave + 1 >= ph.setup.waves.length;
  const over = !won || last;
  const gold = over ? banked : 0;
  toBattle(
    s,
    ph.node,
    'gauntlet',
    input,
    won,
    { gold, item: null },
    {
      ...ph,
      state: {
        stage: over ? 'done' : 'between',
        unit: u.uid,
        wave: won ? wave + 1 : wave,
        banked,
        hp: endHealth(result, 0),
        ...(over ? { outcome: won ? 'won' : 'lost', paid: { gold, item: null } } : {}),
      },
    },
    [u.uid],
  );
}

/** Stop between waves: take what is banked. */
export function stopGauntlet(s: Draft, ph: MinigamePhase): void {
  if (ph.state.stage !== 'between') fail('Nothing to stop');
  const gold = ph.state.banked ?? 0;
  s.gold += gold;
  s.phase = mut<Phase>({
    ...ph,
    state: { ...ph.state, stage: 'done', outcome: 'stopped', paid: { gold, item: null } },
  });
}
