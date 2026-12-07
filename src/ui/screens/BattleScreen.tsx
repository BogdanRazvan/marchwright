import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSimulation } from '../simulation';
import { battleEndsRun, teamTraits, type BattleResult, type HealthLoss } from '../../core';
import { useFightArena } from '../mapLand';
import { landKey } from '../../render3d/landSpot';
import { arenaTheme } from '../../render3d/arenaThemes';
import { BattleView3D } from '../../render3d/BattleView3D';
import type { BattleSpeed } from '../../render3d/types';
import { DamageMeter } from '../components/DamageMeter';
import { Gold, Icon } from '../components/Icon';
import { ItemIcon, TraitChips } from '../components/info';
import { UnitInspector } from '../components/UnitInspector';
import { useStage, useWindowFrame } from '../Stage';
import { useGame } from '../store';
import { getSettings, useSettings } from '../settings';
import { pressed } from '../keys';
import { music, playBattleEvent } from '../../audio';

/** Battle titles for the minigames' fights (spec 0059 step 5). */
const MINIGAME_TITLES: Record<string, string> = {
  wager: 'The wager pit',
  puzzle: 'The puzzle board',
  gauntlet: 'The gauntlet',
  brawl: 'The tavern brawl',
};
/**
 * Plays back the battle stored in the run. The outcome is already decided by the core; the
 * events are re-simulated from the stored input (deterministic) and handed to the renderer.
 * The fight fills the window; the title, strength bars, synergies and controls float over its
 * edges, clear of the board.
 */
export function BattleScreen() {
  const { ctx, run, dispatch } = useGame();
  const { scale } = useStage();
  const frame = useWindowFrame();
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<BattleView3D | null>(null);
  const settings = useSettings();
  const [speed, setSpeed] = useState<BattleSpeed>(() => getSettings().battleSpeed);
  const [paused, setPaused] = useState(false);
  const [done, setDone] = useState(false);
  /** The unit picked on the field, whose stats show in the side panel. */
  const [picked, setPicked] = useState<number | null>(null);
  const readUnit = useCallback((uid: number) => view.current?.inspect(uid) ?? null, []);
  const closeInspector = useCallback(() => {
    view.current?.select(null);
    setPicked(null);
  }, []);
  // Team strength changes many times a second: it is written straight to the DOM through a ref, so
  // the screen (and its synergy chips) doesn't re-render on every tick.
  const teamBars = useRef<HTMLDivElement>(null);
  // The damage report follows the playback tick through its own listeners (it re-renders a few times
  // a second, not the whole screen every tick).
  const [showMeter, setShowMeter] = useState(() => getSettings().showDamageReport);
  const meterListeners = useRef(new Set<(tick: number) => void>());
  const subscribeTick = useCallback((fn: (tick: number) => void) => {
    meterListeners.current.add(fn);
    return () => {
      meterListeners.current.delete(fn);
    };
  }, []);
  const phase = run?.phase.kind === 'battle' ? run.phase : null;

  // Simulated off the render path (spec 0070 A): the arena loads while the battle is computed.
  const result: BattleResult | null = useSimulation(phase?.input ?? null, ctx);
  const battleTerrain = phase?.input.terrain;
  // The fight's arena (spec 0072): the land around its place on the map, or the act's arena for a boss or elite.
  const fight = useFightArena(ctx, run);
  const arena = fight?.theme ?? null;
  const land = fight?.land;
  const landK = land ? landKey(land) : '';
  const landRef = useRef(land);
  // Kept current before the view effect below reads it.
  useEffect(() => {
    landRef.current = land;
  });
  /** Bumped when the view is made, so the battle starts once both the view and the result are ready. */
  const [viewKey, setViewKey] = useState(0);
  const inputRef = useRef(phase?.input);
  useEffect(() => {
    inputRef.current = phase?.input;
  });

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let alive = true;
    let v: BattleView3D | null = null;
    // The canvas follows its container (the window): layout size in stage units.
    const fit = (): void => v?.resize(el.clientWidth, el.clientHeight);
    const obs = new ResizeObserver(fit);
    void BattleView3D.create(el, {
      ctx,
      width: el.clientWidth,
      height: el.clientHeight,
      ...(arena ? { theme: arena } : {}),
      ...(landRef.current ? { land: landRef.current } : {}),
    }).then((bv) => {
      if (!alive) return bv.destroy();
      v = bv;
      view.current = bv;
      fit();
      obs.observe(el);
      bv.onEnd = () => setDone(true);
      bv.onCue = playBattleEvent;
      const st = getSettings();
      bv.shakeScale = st.screenShake ? 1 : 0;
      bv.showNumbers = st.damageNumbers;
      bv.setSpeed(st.battleSpeed);
      bv.onTeams = (player, enemy) => updateTeamBars(teamBars.current, player, enemy);
      bv.onSelect = setPicked;
      // The lineups stand on the board while the fight is simulated (spec 0070 E).
      const input = inputRef.current;
      if (input) {
        bv.setTerrain(input.terrain);
        bv.preview(input);
      }
      setViewKey((k) => k + 1);
    });
    return () => {
      alive = false;
      obs.disconnect();
      v?.destroy();
      view.current = null;
    };
  }, [ctx, arena, landK]);

  useEffect(() => {
    const bv = view.current;
    if (!bv || !result) return;
    bv.onProgress = (t) => {
      for (const fn of meterListeners.current) fn(t);
    };
    bv.setTerrain(battleTerrain);
    // Playing clears any picked unit (the view reports it through onSelect).
    bv.play(result);
  }, [viewKey, result, ctx, battleTerrain]);

  // A new stage scale changes the canvas's size on screen, not its layout size: refit the resolution.
  useEffect(() => {
    const el = host.current;
    if (el) view.current?.resize(el.clientWidth, el.clientHeight);
  }, [scale]);

  useEffect(() => view.current?.setSpeed(speed), [speed]);
  // The game menu pauses the fight (spec 0042).
  const overlay = useGame((g) => g.overlay);
  const menuOpen = overlay === 'menu' || overlay === 'settings';
  useEffect(() => view.current?.setPaused(paused || menuOpen), [paused, menuOpen]);
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    v.shakeScale = settings.screenShake ? 1 : 0;
    v.showNumbers = settings.damageNumbers;
  }, [settings]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      // The game menu holds the battle's keys while it is open (spec 0042).
      const ov = useGame.getState().overlay;
      if (ov === 'menu' || ov === 'settings') return;
      if (e.key === 'Escape') closeInspector();
      else if (pressed(e, 'speedNormal')) setSpeed(1);
      else if (pressed(e, 'speedFast')) setSpeed(4);
      else if (pressed(e, 'pause')) {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (pressed(e, 'damage')) {
        setShowMeter((m) => !m);
      } else if (pressed(e, 'continue') || pressed(e, 'skip')) {
        if (done) dispatch({ type: 'finishBattle' });
        else view.current?.skipToEnd();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, dispatch, closeInspector]);

  const traits = useMemo(
    () =>
      phase
        ? {
            player: teamTraits(
              ctx.content,
              phase.input.player.map((u) => u.def),
            ),
            enemy: teamTraits(
              ctx.content,
              phase.input.enemy.map((u) => u.def),
            ),
          }
        : null,
    [phase, ctx],
  );

  // The fight is over (spec 0037): the gains stay on screen a few seconds, then the run moves on.
  const [left, setLeft] = useState(() => getSettings().autoContinueSec);
  useEffect(() => {
    if (!done || !settings.autoContinue || menuOpen) return;
    // The screen unmounts with its battle, so the count starts fresh each time.
    const t = window.setInterval(() => setLeft((n) => n - 1), 1000);
    return () => window.clearInterval(t);
  }, [done, settings.autoContinue, menuOpen]);
  useEffect(() => {
    if (done && settings.autoContinue && left <= 0) dispatch({ type: 'finishBattle' });
  }, [done, left, dispatch, settings.autoContinue]);
  // The fight's sting (spec 0041): the battle music gives way to victory or defeat.
  const won = phase?.won;
  useEffect(() => {
    if (done) music.sting(won ? 'victory' : 'defeat');
  }, [done, won]);

  if (!run || !phase || !traits) return null;

  const node = run.map.nodes[phase.node];
  const kind = node?.type === 'boss' ? 'boss' : node?.type === 'elite' ? 'elite' : 'normal';
  const siege = phase.siege;
  const label =
    kind === 'boss'
      ? 'Boss battle'
      : kind === 'elite'
        ? 'Elite battle'
        : siege
          ? `Siege: wave ${Math.min(siege.waves.length, siege.wave + (siege.lost ? 1 : 0))} of ${siege.waves.length}`
          : phase.minigame
            ? MINIGAME_TITLES[phase.minigame.game]
            : 'Battle';

  // Lost with the last health: the run is over, said plainly.
  const outcome = phase.won ? 'won' : battleEndsRun(ctx, run) ? 'over' : 'lost';
  const title = outcome === 'won' ? 'Victory' : outcome === 'over' ? 'You lost' : 'Defeat';

  return (
    // The arena's own colour behind the canvas while it opens: no dark flash between the board and the fight.
    <div
      className="battle-screen"
      style={{ ...frame, background: arenaTheme(arena ?? undefined).background }}
    >
      <div ref={host} className="battle-canvas" />
      <div className="battle-hud">
        <div className={`battle-title ${kind}`}>
          <span className="bt-kind">{label}</span>
          <span className="bt-floor">Floor {node?.floor}</span>
        </div>
        <TeamBars ref={teamBars} />
        <div className="battle-synergies player">
          <TraitChips traits={traits.player} label="Your synergies" side="player" />
        </div>
        <div className="battle-synergies enemy">
          <TraitChips traits={traits.enemy} label="Enemy synergies" side="enemy" />
          {/* The damage board (spec 0073) hangs under the enemy synergies, so it never covers a chip. */}
          {!showMeter && result && (
            <button className="dm-show" onClick={() => setShowMeter(true)} title="Damage report (D)">
              Damage
            </button>
          )}
          {showMeter && result && (
            <DamageMeter
              key={`${phase.node}:${phase.attempt}`}
              result={result}
              subscribe={subscribeTick}
              done={done}
              onClose={() => setShowMeter(false)}
            />
          )}
        </div>
        {/* The fight is over: one card in the middle, the outcome and Continue (the damage board stays usable). */}
        {done && (
          <div className={`battle-outcome ${outcome}`}>
            <div className="bo-card plate" role="dialog" aria-label={title}>
              <h2 className="bo-title">{title}</h2>
              <div className="battle-gains">
                {phase.minigame?.state.stage === 'between' ? (
                  <span className="bg-banked">
                    Banked <Gold amount={phase.minigame.state.banked ?? 0} size={20} />
                  </span>
                ) : siege ? (
                  <span className="bg-banked">
                    Banked <Gold amount={siege.banked.gold} size={20} />
                    {siege.banked.item ? ' and a combined item' : ''}
                  </span>
                ) : (
                  <Gold amount={`+${phase.reward.gold}`} size={22} />
                )}
                {phase.reward.bounty && (
                  <span className="bg-bounty">
                    Bounty <Gold amount={`+${phase.reward.bounty.gold}`} size={20} />
                    {phase.reward.bounty.item && (
                      <>
                        <ItemIcon id={phase.reward.bounty.item} size={26} />
                        {ctx.content.db.items[phase.reward.bounty.item]?.name}
                      </>
                    )}
                  </span>
                )}
                {phase.loss && phase.loss.total > 0 && (
                  <span className="bg-loss">
                    <Icon name="heart" size={20} className="heart" />−{phase.loss.total} health
                    <span className="bg-loss-sum">
                      {kind === 'boss' && ctx.config.run.loss.boss === 'endRun'
                        ? 'the boss ends the run'
                        : lossSum(phase.loss)}
                    </span>
                  </span>
                )}
                {phase.reward.item && (
                  <span className="bg-item">
                    <ItemIcon id={phase.reward.item} size={30} />
                    {ctx.content.db.items[phase.reward.item]?.name}
                  </span>
                )}
              </div>
              <button
                className={`btn primary outcome bo-continue ${phase.won ? 'won' : 'lost'}`}
                onClick={() => dispatch({ type: 'finishBattle' })}
                autoFocus
              >
                Continue
                {settings.autoContinue ? ` (${Math.max(0, left)})` : ''}
              </button>
            </div>
          </div>
        )}
        {picked !== null && result && (
          <UnitInspector
            uid={picked}
            read={readUnit}
            result={result}
            input={phase.input}
            onClose={closeInspector}
          />
        )}
        {/* Spec 0076: the playback controls along the top right: 1× or 4×, pause, and Skip (Continue
            once it is over). */}
        <div className="battle-controls battle-top plate">
          <div className="speed-group" role="group" aria-label="Speed">
            {([1, 4] as const).map((s) => (
              <button
                key={s}
                className={`seg ${speed === s ? 'on' : ''}`}
                aria-pressed={speed === s}
                onClick={() => setSpeed(s)}
                title={`Speed ${s}× (key ${s === 1 ? 1 : 4})`}
              >
                {s}×
              </button>
            ))}
          </div>
          <button
            className={`bc-pause ${paused ? 'on' : ''}`}
            onClick={() => setPaused((p) => !p)}
            title={paused ? 'Resume' : 'Pause'}
            aria-label={paused ? 'Resume' : 'Pause'}
          >
            <PauseGlyph paused={paused} />
          </button>
          {!done && (
            <button className="btn bc-skip" onClick={() => view.current?.skipToEnd()}>
              Skip
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PauseGlyph({ paused }: { paused: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      {paused ? (
        <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" />
      ) : (
        <>
          <rect x="5.5" y="4.5" width="4.5" height="15" rx="1" fill="currentColor" />
          <rect x="14" y="4.5" width="4.5" height="15" rx="1" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

function updateTeamBars(el: HTMLDivElement | null, player: number, enemy: number): void {
  if (!el) return;
  const pct = (x: number): string => `${Math.round(x * 100)}%`;
  el.hidden = false;
  el.setAttribute('aria-label', `Your warband ${pct(player)}, enemy ${pct(enemy)}`);
  const [p, e] = el.querySelectorAll<HTMLElement>('.tb-fill');
  if (p) p.style.width = pct(player);
  if (e) e.style.width = pct(enemy);
}

/** Who is winning: each side's remaining health (and shields), meeting in the middle. */
function TeamBars({ ref }: { ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="team-bars" role="img" aria-label="Team strength" hidden>
      <span className="tb-name player">Your warband</span>
      <div className="tb-track player">
        <div className="tb-fill" style={{ width: '100%' }} />
      </div>
      <span className="tb-vs">vs</span>
      <div className="tb-track enemy">
        <div className="tb-fill" style={{ width: '100%' }} />
      </div>
      <span className="tb-name enemy">Enemy</span>
    </div>
  );
}

/** How a loss's health cost adds up: "4 base + 3★ × 2", with the elite multiplier when there is one. */
function lossSum(l: HealthLoss): string {
  const sum = l.stars > 0 ? `${l.base} base + ${l.stars}★ × ${l.perStar}` : `${l.base} base`;
  return l.mult !== 1 ? `(${sum}) × ${l.mult} elite` : sum;
}
