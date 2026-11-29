import { useEffect } from 'react';
import { EvolutionModal } from './components/EvolutionModal';
import { TipLayer } from './components/Tip';
import { TopBar } from './components/TopBar';
import { BattleScreen } from './screens/BattleScreen';
import { MapScreen } from './screens/MapScreen';
import { RecipeBook, WarbandOverlay } from './screens/Overlays';
import {
  ActClearedScreen,
  DraftScreen,
  EventScreen,
  PrepareScreen,
  RestScreen,
  RewardScreen,
  ShopScreen,
  SummaryScreen,
  TreasureScreen,
} from './screens/Screens';
import { Library } from './screens/Library';
import { TitleScreen } from './screens/TitleScreen';
import { Stage } from './Stage';
import { isTyping } from './look';
import { useGame } from './store';

function PhaseScreen() {
  const kind = useGame((s) => s.run?.phase.kind);
  switch (kind) {
    case 'draft':
      return <DraftScreen />;
    case 'map':
      return <MapScreen />;
    case 'prepare':
      return <PrepareScreen />;
    case 'battle':
      return <BattleScreen />;
    case 'reward':
      return <RewardScreen />;
    case 'shop':
      return <ShopScreen />;
    case 'event':
      return <EventScreen />;
    case 'rest':
      return <RestScreen />;
    case 'treasure':
      return <TreasureScreen />;
    case 'actCleared':
      return <ActClearedScreen />;
    case 'ended':
      return <SummaryScreen />;
    default:
      return null;
  }
}

function useHotkeys(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (isTyping(e.target)) return;
      const g = useGame.getState();
      const k = e.key.toLowerCase();
      // P switches between the ink and the pixel look (spec 0025), on any screen.
      if (k === 'p' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        g.toggleLook();
        return;
      }
      if (!g.run) {
        if (e.key === 'Escape' && g.overlay) g.setOverlay(null);
        else if (k === 'l') g.setOverlay(g.overlay === 'library' ? null : 'library');
        return;
      }
      if (e.key === 'Escape') {
        if (g.pendingFuse) g.setPendingFuse(null);
        else if (g.selection) g.select(null);
        else if (g.overlay) g.setOverlay(null);
      } else if (k === 'w' && g.run.phase.kind === 'map')
        g.setOverlay(g.overlay === 'warband' ? null : 'warband');
      else if (k === 'l' && g.run.phase.kind !== 'battle')
        g.setOverlay(g.overlay === 'library' ? null : 'library');
      else if (k === 'r' && g.run.phase.kind !== 'battle')
        g.setOverlay(g.overlay === 'recipes' ? null : 'recipes');
      else if (e.key === 'Enter' && g.run.phase.kind === 'prepare' && !g.overlay && !g.pendingFuse)
        g.dispatch({ type: 'startBattle' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export function App() {
  const hasRun = useGame((s) => s.run !== null);
  // The fight, the board before it and the shop fill the window: no top bar on those screens.
  const inBattle = useGame((s) => {
    const kind = s.run?.phase.kind;
    return kind === 'battle' || kind === 'prepare' || kind === 'shop';
  });
  const overlay = useGame((s) => s.overlay);
  const toast = useGame((s) => s.toast);
  const init = useGame((s) => s.init);
  useHotkeys();
  useEffect(() => {
    void init();
  }, [init]);

  return (
    <Stage>
      {hasRun ? (
        <div className="game">
          {!inBattle && <TopBar />}
          <div className="game-body">
            <PhaseScreen />
            {overlay === 'warband' && <WarbandOverlay />}
            {overlay === 'recipes' && <RecipeBook />}
            {overlay === 'library' && <Library />}
            <EvolutionModal />
          </div>
        </div>
      ) : (
        <>
          <TitleScreen />
          {overlay === 'library' && <Library />}
        </>
      )}
      {toast && <div className="toast">{toast}</div>}
      <TipLayer />
    </Stage>
  );
}
