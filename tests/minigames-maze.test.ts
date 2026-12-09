/** Spec 0111: The Tilt Maze. */
import { describe, expect, it } from 'vitest';
import {
  MAZE_FALLBACK,
  MAZE_TIME_UP,
  STOP,
  TILT_LEFT,
  TILT_RIGHT,
  maze,
  replay,
  rollMaze,
  solveMaze,
  type MazeSetup,
} from '../src/core/minigames/maze';
import { createRng } from '../src/core/rng';
import { loadSave, serializeSave } from '../src/core/run/save';
import type { RunState } from '../src/core/run/types';
import { botStep } from '../src/tools/bot';
import { ctx } from './helpers';
import { err, ok, phaseOf, play, setupFor, withSetup } from './minigameHelpers';

const cfg = ctx.config.places.minigame.maze;

/** The shortest tilts to the exit from the start, by trying each one in turn. */
function route(su: MazeSetup): number[] {
  const moves: number[] = [];
  for (let i = 0; i < 20; i++) {
    const { at, turn, out } = replay(su, moves);
    if (out) return moves;
    moves.push(solveMaze(su, at, turn)!.first);
  }
  throw new Error('no route');
}

function checkLayout(su: MazeSetup): void {
  expect(su.rows).toHaveLength(cfg.size);
  expect(su.rows.join('').split('#').length - 1).toBe(cfg.walls);
  expect(su.coins).toHaveLength(cfg.coins);
  const best = solveMaze(su, su.start, 0);
  expect(best).not.toBeNull();
  expect(best!.tilts).toBeGreaterThanOrEqual(cfg.minTilts);
  expect(best!.tilts).toBeLessThanOrEqual(cfg.maxTilts);
  expect(su.tilts).toBe(best!.tilts + cfg.spare);
  expect(route(su)).toHaveLength(best!.tilts);
  // The marble rests where it starts: the upright box does not move it.
  expect(replay(su, [4]).at).toBe(su.start);
  expect(maze.setupOk(su as unknown as Record<string, unknown>, ctx)).toBe(true);
}

describe('the tilt maze: layouts', () => {
  it('every layout reaches the exit in the set tilts, quickly', () => {
    let slowest = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const t0 = performance.now();
      const su = rollMaze(createRng(seed), cfg);
      slowest = Math.max(slowest, performance.now() - t0);
      checkLayout(su);
    }
    expect(slowest).toBeLessThan(50);
  });

  it('the fallback layout keeps the rules', () => {
    checkLayout(MAZE_FALLBACK);
  });

  it('the marble falls until a wall or the side stops it, through the exit', () => {
    const su: MazeSetup = {
      game: 'maze',
      rows: ['...', '.#.', '...'],
      start: 6,
      exit: -1,
      coins: [0],
      tilts: 4,
    };
    // Tilt right: down is the board's right, so it rolls along the bottom row to the corner.
    expect(replay(su, [TILT_RIGHT]).at).toBe(8);
    // Then right again: down is up; it climbs the right column to the top.
    expect(replay(su, [TILT_RIGHT, TILT_RIGHT]).at).toBe(2);
    // Then left: down is right again, and it stays.
    expect(replay(su, [TILT_RIGHT, TILT_RIGHT, TILT_LEFT]).at).toBe(2);
    // Tilt left from the start: down is the board's left, it is at the side already.
    expect(replay(su, [TILT_LEFT]).at).toBe(6);
    // Twice left: down is up, it climbs the left column and takes the coin.
    expect(replay(su, [TILT_LEFT, TILT_LEFT])).toMatchObject({ at: 0, got: [0] });
    expect(replay({ ...su, exit: 3 }, [TILT_LEFT, TILT_LEFT])).toMatchObject({ at: 3, out: true });
  });

  it('is the same layout from the same seed', () => {
    expect(rollMaze(createRng(3), cfg)).toEqual(rollMaze(createRng(3), cfg));
  });
});

describe('the tilt maze: play', () => {
  it('the exit pays its gold and the coins on the way, and ends it', () => {
    let s = withSetup(play('maze'), MAZE_FALLBACK);
    const gold0 = s.gold;
    const way = route(MAZE_FALLBACK);
    for (const m of way) s = ok(s, { type: 'minigameMove', move: m });
    const st = phaseOf(s).state;
    expect(st.stage).toBe('done');
    expect(st.outcome).toBe('won');
    const coins = replay(MAZE_FALLBACK, way).got.length;
    expect(s.gold - gold0).toBe(cfg.exitGold + coins * cfg.coinGold);
    expect(maze.maxGold(ctx)).toBe(cfg.coins * cfg.coinGold + cfg.exitGold);
    expect(maze.maxGold(ctx)).toBeLessThanOrEqual(ctx.config.places.minigame.maxGold);
  });

  it('when the clock runs out the maze ends with the coins so far, no exit gold', () => {
    const s = withSetup(play('maze'), MAZE_FALLBACK);
    const done = ok(s, { type: 'minigameMove', move: MAZE_TIME_UP });
    expect(phaseOf(done).state).toMatchObject({ stage: 'done', score: 0 });
    expect(done.gold).toBe(s.gold);
    expect(ctx.config.places.minigame.maze.seconds).toBe(30);
  });

  it('stopping keeps the coins; running out of tilts ends it; a bad tilt is refused', () => {
    let s = withSetup(play('maze'), MAZE_FALLBACK);
    expect(err(s, { type: 'minigameMove', move: 2 })).toMatch(/tilt/);
    const stopped = ok(s, { type: 'minigameMove', move: STOP });
    expect(phaseOf(stopped).state.outcome).toBe('stopped');
    expect(stopped.gold).toBe(s.gold);
    // Rocking left and right never reaches this exit.
    for (let i = 0; i < MAZE_FALLBACK.tilts && phaseOf(s).state.stage === 'playing'; i++)
      s = ok(s, { type: 'minigameMove', move: i % 2 === 0 ? TILT_LEFT : TILT_RIGHT });
    expect(phaseOf(s).state.stage).toBe('done');
    expect(err(s, { type: 'minigameMove', move: TILT_LEFT })).toBeTruthy();
  });

  it('leave is barred while playing', () => {
    const s = play('maze');
    expect(err(s, { type: 'minigameChoose', choice: 'leave' })).toMatch(/Finish/);
  });

  it('a truncated save is refused, a whole one loads', () => {
    const s = play('maze');
    expect(loadSave(ctx, serializeSave(s, 0)).ok).toBe(true);
    const { rows: _gone, ...rest } = setupFor(s, 'maze');
    const broken = { ...s, phase: { ...phaseOf(s), setup: rest } } as unknown as RunState;
    expect(loadSave(ctx, serializeSave(broken, 0)).ok).toBe(false);
  });

  it('the bot finishes the game, usually through the exit', () => {
    let out = 0;
    for (let seed = 1; seed <= 20; seed++) {
      let s = play('maze', { seed });
      for (let i = 0; i < 30 && phaseOf(s).state.stage === 'playing'; i++) s = botStep(ctx, s, { picks: [] });
      expect(phaseOf(s).state.stage).toBe('done');
      if (phaseOf(s).state.outcome === 'won') out++;
    }
    expect(out).toBeGreaterThan(10);
  });
});
