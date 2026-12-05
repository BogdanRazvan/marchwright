import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react';
import {
  HALF,
  boardTraits,
  fusionTargets,
  nextSlotPrice,
  placeable,
  terrainAt,
  previewEquip,
  recipeFor,
  sellValue,
  teamSize,
  teamTraits,
  type BattleUnitSetup,
  type LayoutDef,
  type TerrainGrid,
  type OwnedUnit,
  type Slot,
} from '../../core';
import { useWindowFrame } from '../Stage';
import { gameCtx, useGame } from '../store';
import { factionColors } from '../theme';
import { Gold, Icon } from './Icon';
import {
  ItemIcon,
  ItemTooltip,
  RarityTag,
  StarPips,
  StarTag,
  StyleTags,
  TraitBadge,
  TraitChips,
  TraitPanel,
  UnitFigure,
  UnitTooltip,
  rarityColor,
} from './info';
import type { LineupSpot } from '../../render3d/types';
import { Board3D, type Board3DUnit } from './Board3D';
import { Modal } from './Modal';
import { Tip } from './Tip';
import { terrainInfo } from '../format';
import { runArena } from '../devArena';

const INV_SLOTS = 8;
/** Keys for enemy units in the 3D lineup (player units use their uid). */
const ENEMY_KEY = 1_000_000;
/** Size of the 3D view: both halves when the enemy lineup is shown, else just the player's (both with the bench). */
const BOARD_VIEW = { enemy: { w: 960, h: 700 }, own: { w: 960, h: 540 } } as const;

const chipClass = (def: string): string => `r${gameCtx.content.db.units[def]?.rarity ?? 1}`;

function chipStyle(def: string): CSSProperties {
  const d = gameCtx.content.db.units[def];
  return {
    '--rc': rarityColor(d?.rarity ?? 1),
    '--fc': (d && factionColors[d.faction]) ?? '#8f8a80',
  } as CSSProperties;
}

const toSlot = (s: LineupSpot): Slot =>
  s.kind === 'board' ? { kind: 'board', x: s.x, y: s.y } : { kind: 'bench', index: s.index };

type DragPayload =
  { kind: 'unit'; uid: number } | { kind: 'item'; index: number } | { kind: 'offer'; index: number };

function readDrag(e: DragEvent): DragPayload | null {
  const raw = e.dataTransfer.getData('text/plain');
  const [kind, v] = raw.split(':');
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  if (kind === 'unit') return { kind: 'unit', uid: n };
  if (kind === 'item') return { kind: 'item', index: n };
  if (kind === 'offer') return { kind: 'offer', index: n };
  return null;
}

/**
 * Board + bench + inventory management. Supports drag-and-drop and click-to-select then
 * click-to-place for both units and items. Used by prepare, warband, shop and
 * battle result screens.
 */
export function BoardEditor({
  enemy,
  showTraits = true,
  variant = 'panel',
  title,
  action,
  notice,
  panel,
  keys,
  onOfferDrop,
  boardBelowPanel = false,
}: {
  enemy?: readonly BattleUnitSetup[];
  showTraits?: boolean;
  /**
   * 'panel' (warband): the board in a framed panel between side columns.
   * 'full' (before a fight, shop): laid out like the battle screen, the board filling the window
   * with the title, synergies, selected unit, items and controls floating over its edges.
   */
  variant?: 'panel' | 'full';
  /** Full layout: the title plate (top left), the main action (the controls bar) and a warning. */
  title?: ReactNode;
  action?: ReactNode;
  notice?: ReactNode;
  /** Full layout: a plate floating over the top of the board (the shop's offers). */
  panel?: ReactNode;
  /** Full layout: this screen's own key rows in the controls help, after the shared ones. */
  keys?: ReactNode;
  /** An offer card (`offer:<index>`) dropped on the board: buy it and put it on `slot`, or on the
   * bench when the drop missed every spot (`null`). */
  onOfferDrop?: (index: number, slot: Slot | null) => void;
  /** Full layout: frame the board in the space under the panel, so the panel hides none of it. */
  boardBelowPanel?: boolean;
}) {
  const { ctx, run, selection, select, dispatch, pendingFuse, setPendingFuse, showToast } = useGame();
  const [invFuse, setInvFuse] = useState<{ a: number; b: number; output: string } | null>(null);
  const windowFrame = useWindowFrame();
  const panelSlot = useRef<HTMLDivElement>(null);
  const [panelBottom, setPanelBottom] = useState(0);
  // The panel's bottom edge, followed as it opens, closes or changes size (every render: the panel
  // element itself comes and goes).
  useEffect(() => {
    if (!boardBelowPanel) return;
    const el = panelSlot.current?.firstElementChild;
    if (!(el instanceof HTMLElement)) return setPanelBottom(0);
    const ro = new ResizeObserver(() => setPanelBottom(el.offsetTop + el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  });
  // A unit (from the board or an offer card) is being dragged: its free bench slots light up.
  const [draggingUnit, setDraggingUnit] = useState(false);
  useEffect(() => {
    // Bubble phase, after the drag source's own handler has set its data.
    const start = (e: globalThis.DragEvent): void => {
      const kind = e.dataTransfer?.getData('text/plain').split(':')[0];
      setDraggingUnit(kind === 'unit' || kind === 'offer');
    };
    const end = (): void => setDraggingUnit(false);
    document.addEventListener('dragstart', start);
    document.addEventListener('dragend', end);
    document.addEventListener('drop', end);
    return () => {
      document.removeEventListener('dragstart', start);
      document.removeEventListener('dragend', end);
      document.removeEventListener('drop', end);
    };
  }, []);
  if (!run) return null;

  const at = (slot: Slot): OwnedUnit | undefined =>
    run.units.find((u) =>
      slot.kind === 'board'
        ? u.slot.kind === 'board' && u.slot.x === slot.x && u.slot.y === slot.y
        : u.slot.kind === 'bench' && u.slot.index === slot.index,
    );
  const traits = boardTraits(ctx, run);
  const boardCount = run.units.filter((u) => u.slot.kind === 'board').length;
  const max = teamSize(ctx, run);
  const selectedItem = selection?.kind === 'item' ? run.inventory[selection.index] : undefined;
  const targets = selectedItem ? fusionTargets(ctx, run, selectedItem) : [];
  const selectedUnit =
    selection?.kind === 'unit' ? run.units.find((u) => u.uid === selection.uid) : undefined;

  const equip = (index: number, uid: number): void => {
    const item = run.inventory[index];
    if (item === undefined) return;
    const p = previewEquip(ctx, run, item, uid);
    if (p.kind === 'blocked') showToast(p.reason);
    else if (p.kind === 'fuse') setPendingFuse({ inventoryIndex: index, uid, item, options: p.options });
    else dispatch({ type: 'equipItem', inventoryIndex: index, uid, fuseWith: null });
    select(null);
  };

  const place = (payload: DragPayload, slot: Slot): void => {
    const occupant = at(slot);
    if (payload.kind === 'offer') {
      onOfferDrop?.(payload.index, slot);
      select(null);
    } else if (payload.kind === 'unit') {
      if (occupant?.uid === payload.uid) return select(null);
      dispatch({ type: 'moveUnit', uid: payload.uid, to: slot });
      select(null);
    } else if (occupant) equip(payload.index, occupant.uid);
    else select(null);
  };

  const clickSlot = (slot: Slot): void => {
    const occupant = at(slot);
    if (selection?.kind === 'unit') return place({ kind: 'unit', uid: selection.uid }, slot);
    if (selection?.kind === 'item') return place({ kind: 'item', index: selection.index }, slot);
    if (occupant) select({ kind: 'unit', uid: occupant.uid });
  };

  const clickItem = (index: number): void => {
    if (selection?.kind === 'item' && selection.index !== index) {
      const a = run.inventory[selection.index];
      const b = run.inventory[index];
      const output = a && b ? recipeFor(ctx.content, a, b) : undefined;
      if (output) return setInvFuse({ a: selection.index, b: index, output });
    }
    select(selection?.kind === 'item' && selection.index === index ? null : { kind: 'item', index });
  };

  /** The DOM hit target over a unit's 3D figure: drag source, tooltip, items. */
  const unitHandle = (u: OwnedUnit) => {
    const target = targets.find((t) => t.uid === u.uid);
    return (
      <Tip content={<UnitTooltip def={u.def} items={u.items} bonus={u.bonus} traits={traits} />}>
        <div
          className={`b3-hit ${chipClass(u.def)}`}
          style={chipStyle(u.def)}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData('text/plain', `unit:${u.uid}`);
            const fig = e.currentTarget.querySelector('canvas');
            if (fig) e.dataTransfer.setDragImage(fig, fig.clientWidth / 2, fig.clientHeight * 0.8);
          }}
        >
          {/* Off-screen figure, used only as the drag image. */}
          <span className="b3-drag-fig" aria-hidden="true">
            <UnitFigure def={u.def} size={96} animate={false} />
          </span>
          <StarPips def={u.def} />
          <span className="chip-items">
            {u.items.map((i, k) => (
              <ItemIcon key={k} id={i} size={24} tip={false} />
            ))}
          </span>
          {target && (
            <span className="fuse-badge" title="Fuses into">
              <ItemIcon id={target.output} size={26} tip={false} />
            </span>
          )}
        </div>
      </Tip>
    );
  };

  const enemyTraits = enemy
    ? teamTraits(
        ctx.content,
        enemy.map((m) => m.def),
      )
    : [];

  const size = enemy ? BOARD_VIEW.enemy : BOARD_VIEW.own;
  const boardUnits: Board3DUnit[] = [
    ...run.units.map((u) => ({
      key: u.uid,
      team: 'player' as const,
      def: u.def,
      spot: u.slot,
      handle: unitHandle(u),
    })),
    ...(enemy ?? []).map((e, i) => ({
      key: ENEMY_KEY + i,
      team: 'enemy' as const,
      def: e.def,
      spot: { kind: 'board' as const, x: e.cell.x, y: e.cell.y },
      handle: (
        <Tip content={<UnitTooltip def={e.def} items={e.items} bonus={e.bonus ?? {}} traits={enemyTraits} />}>
          <div className={`b3-hit enemy ${chipClass(e.def)}`} style={chipStyle(e.def)}>
            <StarPips def={e.def} />
            <span className="chip-items">
              {e.items.map((it, k) => (
                <ItemIcon key={k} id={it} size={24} tip={false} />
              ))}
            </span>
          </div>
        </Tip>
      ),
    })),
  ];

  const inventory = (
    <div className="inventory plate">
      <div className="panel-title">Items</div>
      <div className="inv-grid">
        {run.inventory.map((id, index) => (
          <Tip key={`${id}-${index}`} content={<ItemTooltip id={id} />}>
            <span
              className={`inv-item ${selection?.kind === 'item' && selection.index === index ? 'selected' : ''}`}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/plain', `item:${index}`)}
              onClick={() => clickItem(index)}
            >
              <ItemIcon id={id} size={52} tip={false} />
            </span>
          </Tip>
        ))}
        {Array.from({ length: Math.max(0, INV_SLOTS - run.inventory.length) }, (_, i) => (
          <span key={`empty${i}`} className="inv-item empty" />
        ))}
      </div>
      <div className="dim small inv-hint">
        {selectedItem
          ? targets.length
            ? 'Glowing units hold an item this fuses with.'
            : 'Click a unit to equip, or another item to combine.'
          : run.inventory.length === 0
            ? 'No loose items. Components come from battles, shops and treasure.'
            : 'Drag an item onto a unit, or click it, then a unit.'}
      </div>
    </div>
  );

  const modals = (
    <>
      {pendingFuse && (
        <Modal title="Fuse items?" onClose={() => setPendingFuse(null)}>
          {pendingFuse.options.map((o) => {
            const u = run.units.find((x) => x.uid === pendingFuse.uid);
            const held = u?.items[o.heldIndex];
            return (
              <div key={o.heldIndex} className="fuse-row">
                {held && <ItemIcon id={held} size={48} />} <span className="op">+</span>
                <ItemIcon id={pendingFuse.item} size={48} /> <span className="op">=</span>
                <ItemIcon id={o.output} size={64} />
                <div className="fuse-desc">
                  <ItemTooltip id={o.output} />
                </div>
                <button
                  className="btn primary"
                  onClick={() => {
                    dispatch({
                      type: 'equipItem',
                      inventoryIndex: pendingFuse.inventoryIndex,
                      uid: pendingFuse.uid,
                      fuseWith: o.heldIndex,
                    });
                    setPendingFuse(null);
                  }}
                >
                  Fuse
                </button>
              </div>
            );
          })}
          <button className="btn" onClick={() => setPendingFuse(null)}>
            Cancel
          </button>
        </Modal>
      )}

      {invFuse && (
        <Modal title="Combine items?" onClose={() => setInvFuse(null)}>
          <div className="fuse-row">
            <ItemIcon id={run.inventory[invFuse.a] ?? ''} size={48} /> <span className="op">+</span>
            <ItemIcon id={run.inventory[invFuse.b] ?? ''} size={48} /> <span className="op">=</span>
            <ItemIcon id={invFuse.output} size={64} />
            <div className="fuse-desc">
              <ItemTooltip id={invFuse.output} />
            </div>
          </div>
          <div className="row">
            <button
              className="btn primary"
              onClick={() => {
                dispatch({ type: 'fuseInventory', a: invFuse.a, b: invFuse.b });
                setInvFuse(null);
                select(null);
              }}
            >
              Combine
            </button>
            <button className="btn" onClick={() => setInvFuse(null)}>
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </>
  );

  const freeBench: LineupSpot[] = draggingUnit
    ? Array.from({ length: ctx.config.run.benchSize }, (_, index) => ({
        kind: 'bench' as const,
        index,
      })).filter((spot) => !at({ kind: 'bench', index: spot.index }))
    : [];

  const terrain = run.phase.kind === 'prepare' ? run.phase.terrain : undefined;
  const layoutId = run.phase.kind === 'prepare' ? run.phase.layout : undefined;
  const layout = layoutId ? ctx.content.db.layouts[layoutId] : undefined;
  const boardProps = {
    units: boardUnits,
    terrain,
    benchSize: ctx.config.run.benchSize,
    theme: run ? (runArena(ctx, run) ?? undefined) : undefined,
    glow: freeBench,
    selected: selection?.kind === 'unit' ? selection.uid : null,
    targets: targets.map((t) => t.uid),
    armed: selection !== null,
    // Never onto river or rock (spec 0036).
    canTarget: (s: LineupSpot) =>
      s.kind === 'bench' || (s.y >= HALF && placeable(terrainAt(terrain, s.x, s.y))),
    onCellClick: (s: LineupSpot) => clickSlot(toSlot(s)),
    onCellDrop: (s: LineupSpot, e: DragEvent) => {
      const p = readDrag(e);
      if (p) place(p, toSlot(s));
    },
    onLooseDrop: (e: DragEvent) => {
      const p = readDrag(e);
      if (p?.kind === 'offer') onOfferDrop?.(p.index, null);
    },
  };

  if (variant === 'full')
    return (
      <div className="battle-screen prep-screen" style={windowFrame}>
        {/* Room at the edges for the floating plates: the board stays clear of them. */}
        <Board3D
          {...boardProps}
          focus={enemy ? 'board' : 'player'}
          frame={{ x: 0.62, y: 0.8 }}
          insetTop={panelBottom > 0 ? panelBottom + 6 : 0}
        />
        <div className="battle-hud">
          {title}
          <div
            className="lineup-pill"
            aria-label={`Your line ${boardCount} of ${max}${enemy ? `, enemy ${enemy.length} units` : ''}`}
          >
            <span className="tb-name player">Your line</span>
            <b className={boardCount > max ? 'warn' : ''}>
              {boardCount}/{max}
            </b>
            {enemy && (
              <>
                <span className="tb-vs">vs</span>
                <b>{enemy.length}</b>
                <span className="tb-name enemy">Enemy units</span>
              </>
            )}
            {layout && terrain && (
              <Tip content={<TerrainHelp layout={layout} terrain={terrain} />}>
                <span className="tb-ground" tabIndex={0}>
                  {layout.name}
                </span>
              </Tip>
            )}
          </div>
          <div className="battle-synergies player">
            <TraitChips traits={traits} label="Your synergies" side="player" />
          </div>
          <div className="prep-rail">
            {enemy && <TraitChips traits={enemyTraits} label="Enemy synergies" side="enemy" />}
            <div className="prep-dock">
              <SelectedPanel unit={selectedUnit} />
              {inventory}
            </div>
          </div>
          <div className="battle-controls prep-controls">
            <BuySlotButton />
            <span className="pc-gold" title="Gold">
              <Gold amount={run.gold} size={18} />
            </span>
            {notice}
            {action}
            <Tip content={<PlacementHelp keys={keys} />} className="bc-help-anchor">
              <span className="bc-help" aria-label="Controls">
                ?
              </span>
            </Tip>
          </div>
          <div ref={panelSlot} className="panel-slot">
            {panel}
          </div>
        </div>
        {modals}
      </div>
    );

  return (
    <div className={`board-editor ${enemy ? 'with-enemy' : ''}`}>
      {showTraits && (
        <div className="side-col left">
          <TraitPanel traits={traits} title="Your synergies" side="player" />
          {enemy && <TraitPanel traits={enemyTraits} title="Enemy synergies" side="enemy" />}
        </div>
      )}

      <div className="board-col">
        <div className="war-table">
          {enemy && (
            <div className="table-label enemy">
              Enemy lineup <span className="dim">· {enemy.length} units</span>
            </div>
          )}
          <Board3D {...boardProps} width={size.w} height={size.h} focus={enemy ? 'board' : 'player'} />
          <div className="table-label player">
            <span className={boardCount > max ? 'warn' : ''}>
              Your line {boardCount}/{max}
            </span>
            <BuySlotButton />
          </div>
        </div>
        <div className="board-hint dim small">
          The bench is the row in front of your line. Click or drag a unit to move it; drop onto a unit to
          swap. Drag the board to turn it, scroll to zoom, double-click to reset the view.
        </div>
      </div>

      <div className="side-col right">
        <SelectedPanel unit={selectedUnit} />
        {inventory}
      </div>

      {modals}
    </div>
  );
}

function BuySlotButton() {
  const { ctx, run, dispatch } = useGame();
  if (!run) return null;
  const price = nextSlotPrice(ctx, run);
  if (price === null)
    return run.phase.kind === 'prepare' && run.phase.only ? null : (
      <span className="dim small">All extra slots bought</span>
    );
  return (
    <button
      className="btn tiny"
      disabled={run.gold < price}
      title="Permanently allows one more unit on the board"
      onClick={() => dispatch({ type: 'buySlot' })}
    >
      +1 board slot <Gold amount={price} size={16} />
    </button>
  );
}

function SelectedPanel({ unit }: { unit: OwnedUnit | undefined }) {
  const { ctx, run, dispatch, select } = useGame();
  const [confirmSell, setConfirmSell] = useState(false);
  const [over, setOver] = useState(false);
  if (!run) return null;
  const sellZone = (
    <div
      className={`sell-zone ${over ? 'over' : ''}`}
      onDragOver={(e) => e.preventDefault()}
      onDragEnter={() => setOver(true)}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const p = readDrag(e);
        if (p?.kind === 'unit') {
          dispatch({ type: 'sellUnit', uid: p.uid });
          select(null);
        }
      }}
    >
      <Icon name="coin" size={20} /> Drop a unit here to sell it
    </div>
  );
  if (!unit)
    return (
      <div className="selected-panel plate empty">
        <div className="panel-title">Selected</div>
        <div className="dim small">Click a unit to pick it up, see its items, or sell it.</div>
        {sellZone}
      </div>
    );
  const def = ctx.content.db.units[unit.def];
  const value = sellValue(ctx, unit.def);
  return (
    <div className="selected-panel plate" style={chipStyle(unit.def)}>
      <div className="sel-head">
        <span className="sel-figure">
          <UnitFigure def={unit.def} size={104} />
        </span>
        <div className="sel-id">
          <div className="sel-name">{def?.name}</div>
          {def && (
            <span>
              <RarityTag level={def.rarity} /> <StarTag stars={def.stars} />
            </span>
          )}
          {def && (
            <div className="card-traits">
              <TraitBadge id={def.faction} size={18} />
              {def.class && <TraitBadge id={def.class} size={18} />}
              <StyleTags styles={def.styles} />
            </div>
          )}
        </div>
      </div>
      <div className="sel-items">
        {unit.items.length === 0 && (
          <span className="dim small">No items. Select an item, then this unit.</span>
        )}
        {unit.items.map((id, i) => (
          <div key={i} className="sel-item">
            <ItemIcon id={id} size={36} />
            <span>{ctx.content.db.items[id]?.name}</span>
            <button
              className="btn tiny"
              onClick={() => dispatch({ type: 'unequipItem', uid: unit.uid, itemIndex: i })}
            >
              Unequip
            </button>
          </div>
        ))}
      </div>
      <div className="sel-actions">
        {confirmSell ? (
          <>
            <button
              className="btn danger"
              onClick={() => {
                dispatch({ type: 'sellUnit', uid: unit.uid });
                setConfirmSell(false);
                select(null);
              }}
            >
              Sell for <Gold amount={value} size={16} />
            </button>
            <button className="btn" onClick={() => setConfirmSell(false)}>
              Keep
            </button>
          </>
        ) : (
          <button className="btn" onClick={() => setConfirmSell(true)}>
            Sell <Gold amount={value} size={16} />
          </button>
        )}
      </div>
      {sellZone}
    </div>
  );
}

/** Keys and mouse actions on the full-window board (the "?" in the controls bar). */
function PlacementHelp({ keys }: { keys?: ReactNode }) {
  return (
    <div className="tt battle-help">
      <div className="tt-head">
        <span className="tt-title">Controls</span>
      </div>
      <div className="key-row">
        <kbd>Click</kbd> <span>Pick up a unit, then click a square or bench slot</span>
      </div>
      <div className="key-row">
        <kbd>Drag</kbd> <span>Move a unit; drop onto a unit to swap</span>
      </div>
      <div className="key-row">
        <kbd>Drag</kbd> <span>the board: rotate the camera</span>
      </div>
      <div className="key-row">
        <kbd>Wheel</kbd> <span>Zoom</span>
      </div>
      <div className="key-row">
        <kbd>Double-click</kbd> <span>Reset the view</span>
      </div>
      <div className="key-row">
        <kbd>Esc</kbd> <span>Put down what you picked up</span>
      </div>
      {keys}
      <div className="key-row">
        <kbd>R</kbd> <span>Recipes</span> <kbd>L</kbd> <span>Library</span>
      </div>
      <div className="dim small">The bench is the row of slots in front of your line.</div>
    </div>
  );
}

/** The battlefield's ground (spec 0036): its name, who it favours, and what each kind of ground on it does. */
function TerrainHelp({ layout, terrain }: { layout: LayoutDef; terrain: TerrainGrid }) {
  const info = terrainInfo(gameCtx.config.terrain);
  const kinds = (['river', 'bridge', 'rock', 'forest', 'mud'] as const).filter((k) => terrain.includes(k));
  return (
    <div className="tt terrain-help">
      <div className="tt-head">{layout.name}</div>
      {layout.favours !== 'none' && (
        <div className="dim small">
          {layout.favours === 'player' ? 'This ground favours you.' : 'This ground favours the enemy.'}
        </div>
      )}
      {kinds.map((k) => (
        <div key={k} className="key-row">
          <b>{info[k].name}</b> {info[k].text}
        </div>
      ))}
    </div>
  );
}
