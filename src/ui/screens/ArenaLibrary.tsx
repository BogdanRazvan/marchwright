/**
 * The library's arenas (2026-12-03): every battle board theme, shown live as the battle draws it.
 */
import { useEffect, useRef, useState } from 'react';
import { BattleView3D } from '../../render3d/BattleView3D';
import { ARENA_THEMES, ARENA_THEME_IDS, type ArenaThemeId } from '../../render3d/arenaThemes';
import { landSample, type LandSeason } from '../../render3d/landSpot';
import { useGame } from '../store';

function ArenaView({ theme }: { theme: ArenaThemeId }) {
  const { ctx } = useGame();
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let alive = true;
    let v: BattleView3D | null = null;
    const obs = new ResizeObserver(() => v?.resize(el.clientWidth, el.clientHeight));
    void BattleView3D.create(el, {
      ctx,
      width: el.clientWidth,
      height: el.clientHeight,
      mode: 'lineup',
      focus: 'board',
      benchSize: 0,
      zoomOut: 2,
      theme,
      // A land arena shows a sample place (spec 0072): in a run, its own map land.
      // The siege's castle stands in summer land, with its ladders (spec 0104).
      ...(ARENA_THEMES[theme].decor === 'land'
        ? {
            land: landSample(
              ARENA_THEMES[theme].raise ? 'summer' : (ARENA_THEMES[theme].id.slice(5) as LandSeason),
            ),
          }
        : {}),
      ...(ARENA_THEMES[theme].raise ? { ladders: ctx.config.places.siege.ladders } : {}),
    }).then((bv) => {
      if (!alive) return bv.destroy();
      v = bv;
      obs.observe(el);
    });
    return () => {
      alive = false;
      obs.disconnect();
      v?.destroy();
    };
  }, [ctx, theme]);
  return <div ref={host} className="arena-view" aria-label={`${ARENA_THEMES[theme].name} board`} />;
}

export function ArenaLibrary() {
  const { ctx } = useGame();
  const [theme, setTheme] = useState<ArenaThemeId>('dungeon');
  /** Which acts show a theme (each act picks one of its three per run). */
  const actsOf = (id: ArenaThemeId): string =>
    ctx.content.db.acts
      .map((a, i) => (a.arenas?.includes(id) ? `Act ${i + 1}` : null))
      .filter((x): x is string => x !== null)
      .join(', ') || 'Not in an act yet';
  const t = ARENA_THEMES[theme];
  return (
    <div className="arena-lib">
      <div className="arena-list" role="listbox" aria-label="Arena themes">
        {ARENA_THEME_IDS.map((id) => (
          <button
            key={id}
            role="option"
            aria-selected={id === theme}
            className={`arena-pick ${id === theme ? 'on' : ''}`}
            onClick={() => setTheme(id)}
          >
            <span
              className="arena-swatch"
              style={{ background: ARENA_THEMES[id].background }}
              aria-hidden="true"
            >
              <i
                style={{
                  background: `rgb(${ARENA_THEMES[id].tiles.light.map((c) => Math.round(c * 255)).join(',')})`,
                }}
              />
            </span>
            <b>
              {ARENA_THEMES[id].name} <span className="arena-act">{actsOf(id)}</span>
            </b>
            <span className="dim small">{ARENA_THEMES[id].blurb}</span>
          </button>
        ))}
      </div>
      <div className="arena-stage plate">
        <ArenaView key={theme} theme={theme} />
        <div className="arena-caption">
          <b>{t.name}</b>
          <div className="dim small">{t.blurb}</div>
        </div>
      </div>
    </div>
  );
}
