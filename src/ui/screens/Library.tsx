import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { UnitDef, UnitId } from '../../core';
import { UnitViewer, type ViewerClip } from '../../render3d/UnitViewer';
import { UnitPortrait, UnitTooltip } from '../components/info';
import { roleLabel } from '../format';
import { useGame } from '../store';
import { FactionLibrary } from './FactionLibrary';
import { rarityColors } from '../theme';

type RarityFilter = 'all' | 1 | 2 | 3 | 4 | 'foes';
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

/** The live 3D turntable for the selected unit. */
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
        {CLIPS.map((c) => (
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
  const { ctx, setOverlay } = useGame();
  const all = useMemo(() => Object.values(ctx.content.db.units), [ctx]);
  const factions = useMemo(
    () =>
      Object.values(ctx.content.db.traits)
        .filter((t) => t.kind === 'faction')
        .map((t) => t.id),
    [ctx],
  );
  const [faction, setFaction] = useState<string>('all');
  const [rarity, setRarity] = useState<RarityFilter>('all');
  const [tab, setTab] = useState<'units' | 'factions'>('units');
  const [sel, setSel] = useState<UnitId>(() => all.find((u) => u.pool === 'player')?.id ?? all[0]!.id);

  const shown = all
    .filter((u) => (rarity === 'foes' ? u.pool === 'enemy' : u.pool === 'player'))
    .filter((u) => rarity === 'all' || rarity === 'foes' || u.rarity === rarity)
    .filter((u) => faction === 'all' || u.faction === faction)
    .sort(
      (a, b) => a.rarity - b.rarity || a.faction.localeCompare(b.faction) || a.role.localeCompare(b.role),
    );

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
        </div>
        {tab === 'units' && (
          <span className="head-note">
            Every unit in the Marches. Commons are recruited; three copies evolve into a rarer unit.
          </span>
        )}
        <div className="spacer" />
        <button className="btn primary" onClick={() => setOverlay(null)}>
          Close <kbd>Esc</kbd>
        </button>
      </div>
      {tab === 'factions' && (
        <FactionLibrary
          onPickUnit={(id) => {
            setSel(id);
            setRarity('all');
            setFaction('all');
            setTab('units');
          }}
        />
      )}
      {tab === 'units' && (
        <>
          <div className="lib-filters">
            <div className="speed-group" role="group" aria-label="Faction">
              {['all', ...factions].map((f) => (
                <button key={f} className={`seg ${faction === f ? 'on' : ''}`} onClick={() => setFaction(f)}>
                  {f === 'all' ? 'All factions' : (ctx.content.db.traits[f]?.name ?? f)}
                </button>
              ))}
            </div>
            <div className="speed-group" role="group" aria-label="Rarity">
              {(['all', 1, 2, 3, 4, 'foes'] as const).map((r) => (
                <button key={r} className={`seg ${rarity === r ? 'on' : ''}`} onClick={() => setRarity(r)}>
                  {r === 'all' ? 'All' : r === 'foes' ? 'Foes' : rarityLabel(r)}
                </button>
              ))}
            </div>
            <span className="dim">{shown.length} units</span>
          </div>
          <div className="lib-layout">
            <div className="lib-grid">
              {shown.map((u) => (
                <LibCard key={u.id} u={u} selected={u.id === sel} onPick={setSel} />
              ))}
              {shown.length === 0 && <div className="dim">No units match these filters.</div>}
            </div>
            {def && (
              <div className="lib-detail plate">
                <Turntable def={def} />
                <div className="lib-info">
                  <UnitTooltip def={def.id} />
                  <div className="lib-tree">
                    <div className="panel-title">Evolution</div>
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
                        <span className="dim">{ctx.config.units.mergeCount} copies evolve into one of</span>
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
      <UnitPortrait def={u.id} size={76} animate={false} />
      <span className="lib-name">{u.name}</span>
      <span className="lib-sub dim">
        {ctx.content.db.traits[u.faction]?.name} {roleLabel[u.role]}
      </span>
    </button>
  );
});

function TreeChip({ u, onPick }: { u: UnitDef; onPick: (id: UnitId) => void }) {
  return (
    <button className="lib-chip" onClick={() => onPick(u.id)}>
      <UnitPortrait def={u.id} size={40} animate={false} />
      <span style={{ color: rarityColors[u.rarity - 1] }}>{u.name}</span>
      <span className="role-tag">{roleLabel[u.role]}</span>
    </button>
  );
}
