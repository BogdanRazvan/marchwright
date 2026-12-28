import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ArenaLibrary } from './ArenaLibrary';
import { BATTLE_STYLES, type BattleStyle, type UnitDef, type UnitId } from '../../core';
import { UnitViewer, type ViewerClip } from '../../render3d/UnitViewer';
import type { SpriteRole } from '../../art/sprites/types';
import { attachSprite, buildAhead, hasSprite, type SpriteFigure } from '../spriteStage';
import { StarTag, StyleTags, UnitPortrait, UnitTooltip } from '../components/info';
import { neverAttacks, styleLabel } from '../format';
import { useGame } from '../store';
import { FactionLibrary } from './FactionLibrary';
import { factionColors, rarityColors } from '../theme';
import { assetUrl } from '../../assets/manifest';
import { WOLF_FORMS } from '../../art/sprites/units/moonbound';

type Form = 'man' | 'wolf';

type RarityFilter = 'all' | number | 'foes';
type StarFilter = 'all' | 1 | 2 | 3 | 4;
type StyleFilter = 'all' | BattleStyle;
/** Cards on one page: four rows at the usual width, so a page needs no scrolling. */
const PAGE_SIZE = 20;
/** Sort key for a unit's main job: its first style's place in BATTLE_STYLES. */
const mainStyle = (u: UnitDef): number => BATTLE_STYLES.indexOf(u.styles[0] ?? 'dps');
const byOrder = (a: UnitDef, b: UnitDef): number =>
  a.stars - b.stars ||
  a.rarity - b.rarity ||
  a.faction.localeCompare(b.faction) ||
  mainStyle(a) - mainStyle(b) ||
  a.name.localeCompare(b.name);
const CLIPS: readonly { clip: ViewerClip; label: string }[] = [
  { clip: 'idle', label: 'Idle' },
  { clip: 'attack', label: 'Attack 1' },
  { clip: 'attack2', label: 'Attack 2' },
  { clip: 'attack3', label: 'Attack 3' },
  { clip: 'cast', label: 'Ability' },
  { clip: 'hit', label: 'Hit' },
  { clip: 'dodge', label: 'Dodge' },
  { clip: 'victory', label: 'Cheer' },
  { clip: 'death', label: 'Death' },
];

const SPRITE_CLIPS: readonly { role: SpriteRole; label: string }[] = [
  { role: 'idle', label: 'Idle' },
  { role: 'run', label: 'Run' },
  { role: 'attack', label: 'Attack' },
  { role: 'cast', label: 'Ability' },
  { role: 'hit', label: 'Hit' },
  { role: 'guard', label: 'Guard' },
  { role: 'dodge', label: 'Dodge' },
  { role: 'victory', label: 'Cheer' },
  { role: 'stunned', label: 'Stunned' },
  { role: 'death', label: 'Death' },
];

/** The selected unit's pixel sprite, large, with its animations on buttons. */
function SpriteStage({ def, form, onForm }: { def: UnitDef; form: Form; onForm: (f: Form) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fig = useRef<SpriteFigure | null>(null);
  const wolf = WOLF_FORMS[def.id];
  useEffect(() => {
    if (!ref.current) return;
    const f = attachSprite(ref.current, def.id, {
      fill: 0.62,
      ...(form === 'wolf' && wolf ? { def: wolf, whole: true } : {}),
    });
    fig.current = f;
    return () => {
      f.dispose();
      fig.current = null;
    };
  }, [def, form, wolf]);
  return (
    <div className="lib-stage">
      {wolf && (
        <div className="lib-forms speed-group" role="group" aria-label="Form">
          {(['man', 'wolf'] as const).map((f) => (
            <button key={f} className={`seg ${form === f ? 'on' : ''}`} onClick={() => onForm(f)}>
              {f === 'man' ? 'Man' : 'Wolf'}
            </button>
          ))}
        </div>
      )}
      <div className="lib-canvas">
        <canvas
          ref={ref}
          className="lib-sprite"
          role="img"
          aria-label={form === 'wolf' && wolf ? `${def.name}, as a wolf` : def.name}
        />
      </div>
      <div className="lib-anims speed-group" role="group" aria-label="Animations">
        {SPRITE_CLIPS.filter((c) => (c.role !== 'attack' && c.role !== 'run') || !neverAttacks(def)).map(
          (c) => (
            <button key={c.role} className="seg" onClick={() => fig.current?.play(c.role)}>
              {c.label}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

/** The live 3D turntable for the selected unit (units not drawn as sprites yet). */
function Turntable({ def }: { def: UnitDef }) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<UnitViewer | null>(null);
  useEffect(() => {
    if (!host.current) return;
    const v = new UnitViewer(host.current);
    viewer.current = v;
    return () => {
      v.dispose();
      viewer.current = null;
    };
  }, []);
  useEffect(() => {
    void viewer.current?.show(def);
  }, [def]);
  return (
    <div className="lib-stage">
      <div ref={host} className="lib-canvas" />
      <div className="lib-anims speed-group" role="group" aria-label="Animations">
        {CLIPS.filter((c) => !c.clip.startsWith('attack') || !neverAttacks(def)).map((c) => (
          <button key={c.clip} className="seg" onClick={() => viewer.current?.play(c.clip)}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="lib-hint dim small">Drag to turn</div>
    </div>
  );
}

/**
 * Character library: every unit in the game, filterable by faction and rarity, with a 3D
 * turntable, full stats and ability, and the evolution tree around the selected unit.
 */
export function Library() {
  const { ctx, run, setOverlay } = useGame();
  const all = useMemo(() => Object.values(ctx.content.db.units), [ctx]);
  // Spec 0032: during a run, show only the lines its pool holds (player units; foes stay as they are).
  const pool = run?.pool.lines;
  const [inRun, setInRun] = useState(pool !== undefined);
  const factions = useMemo(
    () =>
      Object.values(ctx.content.db.traits)
        .filter((t) => t.kind === 'faction')
        .map((t) => t.id),
    [ctx],
  );
  const [faction, setFaction] = useState<string>('all');
  const [rarity, setRarity] = useState<RarityFilter>('all');
  const [stars, setStars] = useState<StarFilter>('all');
  const [style, setStyle] = useState<StyleFilter>('all');
  // Rarities some character has (there may be none of the rarest yet).
  const rarities = useMemo(
    () =>
      ctx.config.units.rarities
        .map((_, i) => i + 1)
        .filter((r) => all.some((u) => u.pool === 'player' && u.rarity === r)),
    [ctx, all],
  );
  const [tab, setTab] = useState<'units' | 'factions' | 'arenas'>('units');
  const [sel, setSel] = useState<UnitId>(
    () => pool?.[0] ?? all.find((u) => u.pool === 'player')?.id ?? all[0]!.id,
  );

  // Kept while browsing: on Wolf, every Moonbound picked shows its wolf; others have no other form.
  const [form, setForm] = useState<Form>('man');

  const shown = all
    .filter((u) => (rarity === 'foes' ? u.pool === 'enemy' : u.pool === 'player'))
    .filter((u) => rarity === 'all' || rarity === 'foes' || u.rarity === rarity)
    .filter((u) => stars === 'all' || u.stars === stars)
    .filter((u) => faction === 'all' || u.faction === faction)
    .filter((u) => style === 'all' || u.styles.includes(style))
    .filter(
      (u) => !inRun || !pool || u.pool !== 'player' || pool.includes(ctx.content.lineRoot.get(u.id) ?? u.id),
    )
    .sort(byOrder);
  // A page belongs to the filters it was turned under: other filters start at their first page.
  const filters = [rarity, stars, faction, style, inRun].join('|');
  const [turned, setTurned] = useState({ filters, page: 0 });
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const page = turned.filters === filters ? Math.min(turned.page, pages - 1) : 0;
  const turnTo = (to: number): void => setTurned({ filters, page: to });

  // The other pages' portraits are built in the background, the next page first, so turning to one is instant.
  const others = [...shown.slice((page + 1) * PAGE_SIZE), ...shown.slice(0, page * PAGE_SIZE).reverse()]
    .map((u) => u.id)
    .join(' ');
  useEffect(() => {
    buildAhead(tab === 'units' && others ? others.split(' ') : []);
    return () => buildAhead([]);
  }, [tab, others]);

  const def = ctx.content.db.units[sel];
  const parents = all.filter((u) => u.evolvesInto.includes(sel));
  const rarityLabel = (r: number): string => ctx.config.units.rarities[r - 1] ?? `Rarity ${r}`;

  return (
    <div className="overlay library-overlay">
      <div className="screen-head">
        <h2>Library</h2>
        <div className="speed-group lib-tabs" role="tablist" aria-label="Library section">
          <button
            role="tab"
            aria-selected={tab === 'units'}
            className={`seg ${tab === 'units' ? 'on' : ''}`}
            onClick={() => setTab('units')}
          >
            Characters
          </button>
          <button
            role="tab"
            aria-selected={tab === 'factions'}
            className={`seg ${tab === 'factions' ? 'on' : ''}`}
            onClick={() => setTab('factions')}
          >
            Factions
          </button>
          <button
            role="tab"
            aria-selected={tab === 'arenas'}
            className={`seg ${tab === 'arenas' ? 'on' : ''}`}
            onClick={() => setTab('arenas')}
          >
            Arenas
          </button>
        </div>
        {tab === 'units' && (
          <span className="head-note">
            Every unit in the Marches. You recruit 1-star units, and rarer ones turn up more often later in a
            run. Three copies evolve into the unit one star higher
            {ctx.config.units.firstMergeCount === 2 ? ', or two of a 1-star unit' : ''}.
          </span>
        )}
        <div className="spacer" />
        <button className="btn primary" onClick={() => setOverlay(null)}>
          Close
        </button>
      </div>
      {tab === 'arenas' && <ArenaLibrary />}
      {tab === 'factions' && (
        <FactionLibrary
          onPickUnit={(id) => {
            setSel(id);
            setRarity('all');
            setStars('all');
            setFaction('all');
            setStyle('all');
            setInRun(false);
            // Open on the page that holds it.
            const at = all
              .filter((u) => u.pool === 'player')
              .sort(byOrder)
              .findIndex((u) => u.id === id);
            setTurned({
              filters: ['all', 'all', 'all', 'all', false].join('|'),
              page: Math.max(0, Math.floor(at / PAGE_SIZE)),
            });
            setTab('units');
          }}
        />
      )}
      {tab === 'units' && (
        <>
          <div className="lib-filters">
            {pool && (
              <div className="speed-group" role="group" aria-label="Run">
                <button className={`seg ${inRun ? 'on' : ''}`} onClick={() => setInRun(true)}>
                  In this run
                </button>
                <button className={`seg ${inRun ? '' : 'on'}`} onClick={() => setInRun(false)}>
                  Every unit
                </button>
              </div>
            )}
            <div className="lib-faction-chips" role="group" aria-label="Faction">
              {['all', ...factions].map((f) => {
                const name = f === 'all' ? 'All factions' : (ctx.content.db.traits[f]?.name ?? f);
                const color = factionColors[f];
                return (
                  <button
                    key={f}
                    className={`lib-chip ${faction === f ? 'on' : ''}`}
                    style={color ? ({ '--fc': color } as React.CSSProperties) : undefined}
                    title={name}
                    aria-pressed={faction === f}
                    onClick={() => setFaction(f)}
                  >
                    {f !== 'all' && (
                      <img src={assetUrl('trait', f)} width={20} height={20} alt="" draggable={false} />
                    )}
                    {name.replace(/^The /, '')}
                  </button>
                );
              })}
            </div>
            <div className="speed-group" role="group" aria-label="Rarity">
              {(['all', ...rarities, 'foes'] as const).map((r) => (
                <button key={r} className={`seg ${rarity === r ? 'on' : ''}`} onClick={() => setRarity(r)}>
                  {r === 'all' ? 'All' : r === 'foes' ? 'Foes' : rarityLabel(r)}
                </button>
              ))}
            </div>
            <div className="speed-group" role="group" aria-label="Stars">
              {(['all', 1, 2, 3, 4] as const).map((n) => (
                <button
                  key={n}
                  className={`seg ${stars === n ? 'on' : ''}`}
                  onClick={() => setStars(n)}
                  aria-label={n === 'all' ? 'Any stars' : `${n} stars`}
                >
                  {n === 'all' ? 'Any ★' : '★'.repeat(n)}
                </button>
              ))}
            </div>
            <div className="speed-group" role="group" aria-label="Style">
              {(['all', ...BATTLE_STYLES] as const).map((s) => (
                <button key={s} className={`seg ${style === s ? 'on' : ''}`} onClick={() => setStyle(s)}>
                  {s === 'all' ? 'All' : styleLabel[s]}
                </button>
              ))}
            </div>
            <span className="dim">
              {shown.length} unit{shown.length === 1 ? '' : 's'}
            </span>
            {pages > 1 && (
              <nav className="lib-pages" aria-label="Pages">
                <button
                  className="btn"
                  aria-label="Previous page"
                  disabled={page === 0}
                  onClick={() => turnTo(page - 1)}
                >
                  ‹
                </button>
                <span aria-live="polite">
                  Page {page + 1} of {pages}
                </span>
                <button
                  className="btn"
                  aria-label="Next page"
                  disabled={page === pages - 1}
                  onClick={() => turnTo(page + 1)}
                >
                  ›
                </button>
              </nav>
            )}
          </div>
          <div className="lib-layout">
            <div className="lib-grid" key={`${filters}|${page}`}>
              {shown.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((u) => (
                <LibCard key={u.id} u={u} selected={u.id === sel} onPick={setSel} />
              ))}
              {shown.length === 0 && <div className="dim">No units match these filters.</div>}
            </div>
            {def && (
              <div className="lib-detail plate">
                {hasSprite(def.id) ? (
                  <SpriteStage def={def} form={form} onForm={setForm} />
                ) : (
                  <Turntable def={def} />
                )}
                <div className="lib-info">
                  <UnitTooltip
                    def={def.id}
                    inline
                    wolf={form === 'wolf' && def.passive?.wolf !== undefined}
                    lineage={
                      <div className="lib-tree lib-lineage" aria-label="Evolution">
                        <div className="lib-lineage-title">Evolution</div>
                        {parents.length > 0 && (
                          <div className="lib-tree-row">
                            <span className="dim">Evolves from</span>
                            {parents.map((p) => (
                              <TreeChip key={p.id} u={p} onPick={setSel} />
                            ))}
                          </div>
                        )}
                        {def.evolvesInto.length > 0 ? (
                          <div className="lib-tree-row">
                            <span className="dim">Evolves into</span>
                            {def.evolvesInto.map((id) => {
                              const e = ctx.content.db.units[id];
                              return e ? <TreeChip key={id} u={e} onPick={setSel} /> : null;
                            })}
                          </div>
                        ) : (
                          <div className="dim small">
                            {def.pool === 'enemy' ? 'Only met as a foe.' : 'The end of its line.'}
                          </div>
                        )}
                      </div>
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** One grid card. Memoised: picking a unit re-renders only the two cards whose selection changed. */
const LibCard = memo(function LibCard({
  u,
  selected,
  onPick,
}: {
  u: UnitDef;
  selected: boolean;
  onPick: (id: UnitId) => void;
}) {
  const { ctx } = useGame();
  return (
    <button
      className={`lib-card ${selected ? 'on' : ''}`}
      style={{ '--rc': rarityColors[u.rarity - 1] ?? '#fff' } as React.CSSProperties}
      onClick={() => onPick(u.id)}
    >
      {WOLF_FORMS[u.id] ? (
        <span className="lib-pair" aria-label={`${u.name}, man and werewolf`}>
          <UnitPortrait def={u.id} size={56} animate={false} atOnce />
          <span className="lib-pair-arrow" aria-hidden="true">
            →
          </span>
          <UnitPortrait def={u.id} size={56} animate={false} atOnce wolf />
        </span>
      ) : (
        <UnitPortrait def={u.id} size={76} animate={false} atOnce />
      )}
      <span className="lib-name">
        {u.name} <StarTag stars={u.stars} />
      </span>
      <span className="lib-sub">
        <span className="dim">{ctx.content.db.traits[u.faction]?.name}</span>
        <StyleTags styles={u.styles} />
      </span>
    </button>
  );
});

function TreeChip({ u, onPick }: { u: UnitDef; onPick: (id: UnitId) => void }) {
  return (
    <button className="lib-chip" onClick={() => onPick(u.id)}>
      <UnitPortrait def={u.id} size={40} animate={false} atOnce />
      <span style={{ color: rarityColors[u.rarity - 1] }}>{u.name}</span>
      <StarTag stars={u.stars} />
      <StyleTags styles={u.styles} />
    </button>
  );
}
