import { InnScreen } from './screens/InnScreen';
import { SmithyScreen } from './screens/SmithyScreen';
import { PitChooseScreen } from './screens/PitScreen';
import { useEffect, type ReactNode } from 'react';
import { audio, music, type TrackId } from '../audio';
import { SoundControl } from './components/SoundControl';
import { MenuButton } from './components/MenuButton';
import { GameMenu, SettingsScreen } from './screens/Menu';
import { HistoryScreen } from './screens/History';
import { EvolutionModal } from './components/EvolutionModal';
import { TipLayer } from './components/Tip';
import { HeldUnit } from './components/HeldUnit';
import { ScreenWipe } from './components/ScreenWipe';
import { fightWithClash } from './fightHandoff';
import './held.css';
import { MapMargin, TopBar } from './components/TopBar';
import { BattleScreen } from './screens/BattleScreen';
import { MapScreen } from './screens/MapScreen';
import { RecipeBook, WarbandOverlay } from './screens/Overlays';
import { EventScreen } from './screens/EventScreen';
import { BossPrizeScreen, SiegePrizeScreen, SiegeScreen } from './screens/SiegeScreen';
import { DetourDialog } from './components/DetourDialog';
import { MinigameScreen } from './screens/MinigameScreen';
import {
  ActClearedScreen,
  PrepareScreen,
  RestScreen,
  SummaryScreen,
  SpoilsScreen,
  TreasureScreen,
} from './screens/Screens';
import { Library } from './screens/Library';
import { TestingArea } from './screens/TestingArea';
import { TitleScreen } from './screens/TitleScreen';
import { WarlordScreen } from './screens/WarlordScreen';
import { Stage, useWindowFrame } from './Stage';
import { watchPresence } from './presence';
import { onSaveTrouble } from '../platform/desktop';
import { isTyping } from './typing';
import { pressed } from './keys';
import { useGame } from './store';
import { pickScene } from './mapScenery';
import { prewarmArenas } from '../render3d/arena';
import { BattleView3D } from '../render3d/BattleView3D';
import { ARENA_THEME_IDS } from '../render3d/arenaThemes';
import { prebakeSculpted } from '../render3d/models';
import { look3d } from '../art/look3d';
import { SCULPT_PILOT } from '../art/sculpt';

/** A place's dialog over the act map (spec 0090): the map behind can't be used, its status can. */
function overMap(dialog: ReactNode) {
  return (
    <>
      <div className="event-behind" inert>
        <MapScreen />
      </div>
      {dialog}
      {/* Health, gold and the panels stay readable and usable over the dimmed map. */}
      <MapMargin />
    </>
  );
}

function PhaseScreen() {
  const kind = useGame((s) => s.run?.phase.kind);
  switch (kind) {
    case 'map':
      return <MapScreen />;
    case 'prepare':
      return <PrepareScreen />;
    case 'battle':
      return <BattleScreen />;
    case 'pit':
      return overMap(<PitChooseScreen />);
    case 'event':
      return overMap(<EventScreen />);
    case 'detour':
      // A detour's event shows over the act map like an event (spec 0096).
      return overMap(<DetourDialog />);
    case 'siege':
      // Between a siege's fights, and its prize (spec 0104): dialogs over the act map.
      return overMap(<SiegeScreen />);
    case 'siegePrize':
      return overMap(<SiegePrizeScreen />);
    case 'bossPrize':
      return overMap(<BossPrizeScreen />);
    case 'minigame':
      return overMap(<MinigameScreen />);
    case 'rest':
      return overMap(<RestScreen />);
    case 'inn':
      return overMap(<InnScreen />);
    case 'smithy':
      return overMap(<SmithyScreen />);
    case 'spoils':
      return overMap(<SpoilsScreen />);
    case 'treasure':
      return overMap(<TreasureScreen />);
    case 'actCleared':
      return overMap(<ActClearedScreen />);
    case 'ended':
      return <SummaryScreen />;
    default:
      return null;
  }
}

/**
 * Builds the arenas in idle time (2026-12-03): the run's season land first (spec 0072: its own place's
 * land is laid when the fight opens), then the act's boss and elite arenas, then the rest, so a battle or
 * the library opens on a board that is already made.
 */
function usePrewarmArenas(): void {
  const ctx = useGame((s) => s.ctx);
  const seed = useGame((s) => s.run?.seed);
  const act = useGame((s) => s.run?.act);
  // The sculpted figures bake in a worker from the start: their first fight no longer waits on the bake.
  useEffect(() => {
    const defs = Object.values(ctx.content.db.units).filter((d) => SCULPT_PILOT.has(d.id));
    prebakeSculpted(defs.map((d) => look3d(d)));
  }, [ctx]);
  useEffect(() => {
    const first = seed !== undefined && act !== undefined ? `land_${pickScene(seed, act).season}` : null;
    const acts = ctx.content.db.acts.flatMap((a) => a.arenas ?? []);
    prewarmArenas([...(first ? [first] : []), ...acts, ...ARENA_THEME_IDS]);
    // Warm a renderer's shaders once, off screen, when the browser is idle.
    const warm = (): void => {
      void BattleView3D.warmUp(ctx, first ?? 'dungeon')
        .catch(() => undefined)
        // Then every other arena, one at a time while nothing is on screen (spec 0070 A).
        .then(() => BattleView3D.warmArenas(ctx, [first ?? 'dungeon', ...acts, ...ARENA_THEME_IDS]));
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(warm, { timeout: 3000 });
    else setTimeout(warm, 500);
  }, [ctx, seed, act]);
}

function useHotkeys(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (isTyping(e.target)) return;
      const g = useGame.getState();
      if (!g.run) {
        // The testing area handles its own keys (spec 0078).
        if (g.overlay === 'testing') return;
        if (e.key === 'Escape' && g.overlay) g.setOverlay(null);
        else if (pressed(e, 'library') && g.overlay !== 'settings')
          g.setOverlay(g.overlay === 'library' ? null : 'library');
        return;
      }
      if (e.key === 'Escape') {
        // Esc puts down what is held, then closes what is open, then opens the game menu (spec 0042).
        if (g.pendingFuse) g.setPendingFuse(null);
        else if (g.selection) g.select(null);
        else if (g.overlay === 'settings' || g.overlay === 'history') g.setOverlay('menu');
        else if (g.overlay) g.setOverlay(null);
        else g.setOverlay('menu');
      } else if (g.overlay === 'menu' || g.overlay === 'settings' || g.overlay === 'history') {
        // The menu holds the game: no other hotkeys behind it.
      } else if (pressed(e, 'warband') && g.run.phase.kind === 'map')
        g.setOverlay(g.overlay === 'warband' ? null : 'warband');
      // Inside a place the board can't change: the army drops down to be read instead.
      else if (pressed(e, 'warband') && g.run.phase.kind !== 'battle' && g.run.phase.kind !== 'prepare')
        g.setOverlay(g.overlay === 'army' ? null : 'army');
      else if (pressed(e, 'library') && g.run.phase.kind !== 'battle')
        g.setOverlay(g.overlay === 'library' ? null : 'library');
      else if (pressed(e, 'recipes') && g.run.phase.kind !== 'battle')
        g.setOverlay(g.overlay === 'recipes' ? null : 'recipes');
      else if (pressed(e, 'fight') && g.run.phase.kind === 'prepare' && !g.overlay && !g.pendingFuse)
        fightWithClash();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/**
 * Sound (spec 0041): audio starts on the first click or key; the music follows the screen (the march,
 * a fight, the boss); buttons click; M mutes.
 */
function useSound(): void {
  const track = useGame((s): TrackId => {
    const ph = s.run?.phase;
    if (!s.run || !ph) return 'map';
    const node = 'node' in ph ? s.run.map.nodes[ph.node] : undefined;
    if (ph.kind === 'battle') return node?.type === 'boss' ? 'boss' : 'battle';
    return 'map';
  });
  useEffect(() => {
    audio.installUnlock();
    const onClick = (e: MouseEvent): void => {
      const b = (e.target as Element | null)?.closest('button');
      if (b && !b.disabled) audio.play('click', { gain: 0.6 });
    };
    const onKey = (e: KeyboardEvent): void => {
      if (!isTyping(e.target) && pressed(e, 'mute')) audio.set({ muted: !audio.settings.muted });
    };
    window.addEventListener('click', onClick, { capture: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', onClick, { capture: true });
      window.removeEventListener('keydown', onKey);
    };
  }, []);
  useEffect(() => music.play(track), [track]);
}

/**
 * The menu and sound buttons. Screens that fill the window (map, fight, prep) reach past the
 * letterboxed stage, so the buttons follow the window's corner there, like those screens' controls.
 */
function CornerButtons({ fill, children }: { fill: boolean; children: ReactNode }) {
  const frame = useWindowFrame();
  if (!fill) return <>{children}</>;
  return (
    <div className="corner-frame" style={frame}>
      {children}
    </div>
  );
}

/** The run's screens; the map fills the whole window (inside the stage, so the frame is scaled). */
function GameFrame({ fill, children }: { fill: boolean; children: ReactNode }) {
  const frame = useWindowFrame();
  return (
    <div className="game" style={fill ? frame : undefined}>
      {children}
    </div>
  );
}

export function App() {
  const hasRun = useGame((s) => s.run !== null);
  const mustering = useGame((s) => s.muster !== null);
  // The fight, the board before it, its result fill the window: no top bar on those.
  const inBattle = useGame((s) => {
    const kind = s.run?.phase.kind;
    return kind === 'battle' || kind === 'prepare';
  });
  // The fight carries menu and sound in its command rail (spec 0086): no corner buttons there.
  const inFight = useGame((s) => s.run?.phase.kind === 'battle');
  // The map fills the window too, its status in the margins instead of a top bar (spec 0062).
  // Every place is a dialog over the map (spec 0090): the map fills the window behind it.
  const onMap = useGame((s) => {
    const kind = s.run?.phase.kind;
    return kind !== undefined && kind !== 'battle' && kind !== 'prepare' && kind !== 'ended';
  });
  const overlay = useGame((s) => s.overlay);
  const toast = useGame((s) => s.toast);
  const init = useGame((s) => s.init);
  useHotkeys();
  usePrewarmArenas();
  useSound();
  useEffect(() => {
    init();
    void useGame.getState().sendScores();
    onSaveTrouble(() =>
      useGame.getState().showToast('Could not save your game. Check that your disk is not full.'),
    );
  }, [init]);
  useEffect(watchPresence, []);

  return (
    <Stage>
      {hasRun ? (
        <GameFrame fill={onMap}>
          {!inBattle && !onMap && <TopBar />}
          <div className="game-body">
            <PhaseScreen />
            {overlay === 'warband' && <WarbandOverlay />}
            {overlay === 'recipes' && <RecipeBook />}
            {overlay === 'library' && <Library />}
            <EvolutionModal />
          </div>
        </GameFrame>
      ) : mustering ? (
        <WarlordScreen />
      ) : (
        <>
          <TitleScreen />
          {overlay === 'library' && <Library />}
          {overlay === 'testing' && <TestingArea />}
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
      {/* The menu sits over everything, the full window too (screens that fill it reach past the stage). */}
      {hasRun && overlay === 'menu' && <GameMenu />}
      {overlay === 'settings' && <SettingsScreen />}
      {overlay === 'history' && <HistoryScreen />}
      {!inFight && (
        <CornerButtons fill={inBattle || onMap}>
          {hasRun && <MenuButton />}
          <SoundControl />
        </CornerButtons>
      )}
      <TipLayer />
      <HeldUnit />
      <ScreenWipe />
    </Stage>
  );
}
