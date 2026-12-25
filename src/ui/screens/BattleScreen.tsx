import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FightEventChip } from '../components/FightEventDialog';
import { useSimulation } from '../simulation';
import { hoardAtStake, teamTraits, warlordDef, type BattleResult, type SiegeStage } from '../../core';
import { placeFightLabel, SIEGE_FIGHTS } from '../format';
import { useFightArena } from '../mapLand';
import { landKey } from '../../render3d/landSpot';
import { arenaTheme } from '../../render3d/arenaThemes';
import { BattleView3D } from '../../render3d/BattleView3D';
import type { BattleSpeed } from '../../render3d/types';
import { BossBanner, BossBar, bossOfFight, updateBossBar, useBanners } from '../components/BossBar';
import { DamageMeter } from '../components/DamageMeter';
import { MenuButton } from '../components/MenuButton';
import { SoundControl } from '../components/SoundControl';
import { TraitChips } from '../components/info';
import { UnitInspector } from '../components/UnitInspector';
import { useStage, useWindowFrame } from '../Stage';
import { useGame } from '../store';
import { getSettings, useSettings } from '../settings';
import { pressed } from '../keys';
import { music, playBattleEvent } from '../../audio';

/** How long the finished fight stays on screen before the game moves on (spec 0086). */
const END_WAIT_MS = 2000;
/** Long enough to read that the detour's hoard is lost (spec 0107). */
const HOARD_LOST_WAIT_MS = 4000;

/** Battle titles for the minigames' fights (spec 0059 step 5). */
const MINIGAME_TITLES: Record<string, string> = {
  wager: 'The wager pit',
};
/**
 * Plays back the battle stored in the run. The outcome is already decided by the core; the
 * events are re-simulated from the stored input (deterministic) and handed to the renderer.
 * The fight fills the window; the title, strength bars, synergies and controls float over its
 * edges, clear of the board.
 */
/** The battle bar on a siege fight (spec 0104): "Siege: the wall (1 of 3)". */
export function siegeLabel(stage: SiegeStage | undefined, total: number): string {
  if (!stage) return 'Siege';
  const n = (['wall', 'courtyard', 'keep'] as const).indexOf(stage) + 1;
  return `Siege: ${SIEGE_FIGHTS[stage].name.toLowerCase()} (${n} of ${total})`;
}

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
  const bossBar = useRef<HTMLDivElement>(null);
  const { shown: banner, push: pushBanner, clear: clearBanners } = useBanners();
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
  const ladderKey = fight?.ladders?.join(',') ?? '';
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
      ...(ladderKey ? { ladders: ladderKey.split(',').map(Number) } : {}),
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
      bv.onBoss = (hp, max, shield) => updateBossBar(bossBar.current, hp, max, shield);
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
  }, [ctx, arena, landK, ladderKey]);

  useEffect(() => {
    const bv = view.current;
    if (!bv || !result) return;
    bv.onProgress = (t) => {
      for (const fn of meterListeners.current) fn(t);
    };
    bv.onBossSkill = (_uid, id) => {
      const name = bossOfFight(result)?.bossSkills?.find((k) => k.id === id)?.name;
      if (name) pushBanner(name);
    };
    bv.setTerrain(battleTerrain);
    // Playing clears any picked unit (the view reports it through onSelect).
    bv.play(result);
  }, [viewKey, result, ctx, battleTerrain, pushBanner]);

  // A new stage scale changes the canvas's size on screen, not its layout size: refit the resolution.
  useEffect(() => {
    const el = host.current;
    if (el) view.current?.resize(el.clientWidth, el.clientHeight);
  }, [scale]);

  /** To the end at once: no banner of a skill joining along the way (spec 0153). */
  const skip = useCallback(() => {
    clearBanners();
    view.current?.skipToEnd();
  }, [clearBanners]);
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
        else skip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, dispatch, closeInspector, skip]);

  const traits = useMemo(
    () =>
      phase
        ? {
            player: teamTraits(
              ctx.content,
              phase.input.player.map((u) => u.def),
              phase.input.warlord === undefined
                ? undefined
                : warlordDef(ctx.config, phase.input.warlord)?.traits,
            ),
            enemy: teamTraits(
              ctx.content,
              phase.input.enemy.map((u) => u.def),
            ),
          }
        : null,
    [phase, ctx],
  );

  // The fight's sting (spec 0041): the battle music gives way to victory or defeat.
  const won = phase?.won;
  useEffect(() => {
    if (done) music.sting(won ? 'victory' : 'defeat');
  }, [done, won]);

  // Spec 0107: a fight lost on a risky detour empties its hoard; the screen says so and waits longer.
  const hoardLost =
    !!done && !!phase && !phase.won && !phase.minigame && !!run && hoardAtStake(run, phase.node);

  // Spec 0086: no end card. Two seconds after the fight ends the game moves on by itself, with no
  // countdown; the wait holds while the game menu is open and starts over when it closes.
  useEffect(() => {
    if (!done || menuOpen) return;
    const t = window.setTimeout(
      () => dispatch({ type: 'finishBattle' }),
      hoardLost ? HOARD_LOST_WAIT_MS : END_WAIT_MS,
    );
    return () => window.clearTimeout(t);
  }, [done, menuOpen, dispatch, hoardLost]);

  const boss = useMemo(() => bossOfFight(result), [result]);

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
          ? siegeLabel(phase.input.siege?.stage, siege.fights.length)
          : phase.minigame
            ? MINIGAME_TITLES[phase.minigame.game]
            : (placeFightLabel(phase.context) ?? 'Battle');

  return (
    // The arena's own colour behind the canvas while it opens: no dark flash between the board and the fight.
    <div
      className="battle-screen"
      style={{ ...frame, background: arenaTheme(arena ?? undefined).background }}
    >
      <div ref={host} className="battle-canvas" />
      {hoardLost && (
        <div className="hoard-lost plate" role="status">
          <b>The hoard is lost</b>
          <span>
            You lost a fight on this detour. The guards will carry the hoard off before you get there.
          </span>
        </div>
      )}
      {phase.input.weather && <div className={`weather-layer ${phase.input.weather}`} aria-hidden="true" />}
      <div className="battle-hud">
        {/* Spec 0086: one rail along the top: the fight, who is winning, and every control. */}
        <div className="battle-rail plate">
          <div className={`battle-title ${kind}`}>
            <span className="bt-kind">{label}</span>
            <span className="bt-floor">Floor {node?.floor}</span>
          </div>
          {phase.fightEvent && <FightEventChip ev={phase.fightEvent} />}
          <TeamBars ref={teamBars} />
          <div className="battle-controls">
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
              <button className="btn bc-skip" onClick={skip}>
                Skip
              </button>
            )}
          </div>
          <span className="br-sep" aria-hidden="true" />
          <MenuButton />
          <SoundControl />
        </div>
        {boss && <BossBar ref={bossBar} def={boss} />}
        {banner && <BossBanner key={banner.id} text={banner.text} />}
        <div className="battle-synergies player">
          <TraitChips traits={traits.player} label="Your synergies" side="player" named />
        </div>
        {/* The right column: the enemy's synergies, then the damage board (spec 0073) to the bottom. */}
        <div className="battle-side">
          <div className="battle-synergies enemy plate">
            <TraitChips traits={traits.enemy} label="Enemy synergies" side="enemy" />
          </div>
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
        {picked !== null && result && (
          <UnitInspector
            uid={picked}
            read={readUnit}
            result={result}
            input={phase.input}
            onClose={closeInspector}
          />
        )}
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
