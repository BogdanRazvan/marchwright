import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type ReactNode,
} from 'react';
import {
  BOARD_W,
  HALF,
  battleBonus,
  boardTraits,
  cannonBonus,
  reachableTraits,
  cannonCell,
  cannonOf,
  cannonSpot,
  fusionTargets,
  intoTree,
  craftOptions,
  itemAt,
  type ItemRef,
  buildTree,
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
  UnitFigure,
  UnitTooltip,
  rarityColor,
} from './info';
import type { LineupSpot } from '../../render3d/types';
import { Board3D, type Board3DUnit } from './Board3D';
import { SellBarrel } from './SellBarrel';
import { Modal } from './Modal';
import { Tip } from './Tip';
import { terrainInfo } from '../format';
import { useFightArena } from '../mapLand';
import { lineOf, useHoverLine } from '../hoverLine';
import { holdUnit, useHold } from '../hold';
import { audio } from '../../audio';

const INV_SLOTS = 8;
/** The make list above the item bench shows two rows; more open with "+N" (spec 0101). */
const CRAFT_CHIPS = 10;
/** Keys for enemy units in the 3D lineup (player units use their uid). */
const ENEMY_KEY = 1_000_000;
/** Keys for the dwarves' cannons (spec 0112): yours, then the enemy's. */
const CANNON_KEY = 2_000_000;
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
  | { kind: 'unit'; uid: number }
  | { kind: 'item'; index: number }
  | { kind: 'offer'; index: number }
  /** The dwarves' cannon (spec 0112). */
  | { kind: 'cannon' };

function readDrag(e: DragEvent): DragPayload | null {
  const raw = e.dataTransfer.getData('text/plain');
  const [kind, v] = raw.split(':');
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  if (kind === 'unit') return { kind: 'unit', uid: n };
  if (kind === 'item') return { kind: 'item', index: n };
  if (kind === 'offer') return { kind: 'offer', index: n };
  if (kind === 'cannon') return { kind: 'cannon' };
  return null;
}

/**
 * Board + bench + inventory management. Supports drag-and-drop and click-to-select then
 * click-to-place for both units and items. Used by prepare, warband and
 * battle result screens.
 */
/** Full layout with a recruit rail (spec 0057): layout px kept clear under the board. */
const RAIL_ROOM = 230;
/**
 * Where the full layout puts the recruits: a band at the top centre (round 4 option D, on trial)
 * or along the board edge opposite the bench (option G, spec 0057).
 */
const RECRUITS_AT: 'top' | 'edge' = 'top';
/**
 * Option D: layout px the top band covers (under the line pill), and a margin at the bottom: the bench and the
 * barrel may stand beside the corner controls.
 */
const OFFERS_TOP = 254;
const BOTTOM_ROOM = 16;

export function BoardEditor({
  enemy,
  showTraits = true,
  variant = 'panel',
  title,
  action,
  notice,
  panel,
  rail,
  keys,
  onOfferDrop,
}: {
  enemy?: readonly BattleUnitSetup[];
  showTraits?: boolean;
  /**
   * 'panel' (warband): the board in a framed panel between side columns.
   * 'full' (before a fight): laid out like the battle screen, the board filling the window
   * with the title, synergies, selected unit, items and controls floating over its edges.
   */
  variant?: 'panel' | 'full';
  /** Full layout: the title plate (top left), the main action (the controls bar) and a warning. */
  title?: ReactNode;
  action?: ReactNode;
  notice?: ReactNode;
  /** Full layout: the offers (recruits), shown in the bottom dock over the controls. */
  panel?: ReactNode;
  /**
   * Full layout (spec 0057): nodes placed along the board edge opposite the bench (the recruit row
   * with Lock and Reroll). With a rail there is no bottom dock: items float by the bench and the
   * controls sit in the bottom-right corner.
   */
  rail?: readonly ReactNode[];
  /** Full layout: this screen's own key rows in the controls help, after the shared ones. */
  keys?: ReactNode;
  /** An offer card (`offer:<index>`) dropped on the board: buy it and put it on `slot`, or on the
   * bench when the drop missed every spot (`null`). */
  onOfferDrop?: (index: number, slot: Slot | null) => void;
}) {
  const { ctx, run, selection, select, dispatch, pendingFuse, setPendingFuse, showToast } = useGame();
  const windowFrame = useWindowFrame();
  const arena = useFightArena(ctx, run);
  const hoverDef = useHoverLine((h) => h.def);
  const hoverLine = useMemo(() => (hoverDef ? lineOf(ctx.content, hoverDef) : null), [ctx, hoverDef]);
  // Full layout: the bottom dock (offers, items or the picked unit, controls). The board is centred
  // in the space above it, but its zoom is fitted to the dock at its tallest: hiding the offers
  // recentres the board without the pixel look's whole number zoom jumping a full step (2026-12-04).
  const dock = useRef<HTMLDivElement>(null);
  const [dockCover, setDockCover] = useState(0);
  const [dockFit, setDockFit] = useState(0);
  useEffect(() => {
    const el = dock.current;
    const host = el?.offsetParent;
    if (!el || !(host instanceof HTMLElement)) return;
    const ro = new ResizeObserver(() => {
      const cover = Math.max(0, host.clientHeight - el.offsetTop);
      setDockCover(cover);
      setDockFit((was) => Math.max(was, cover));
    });
    ro.observe(el);
    ro.observe(host);
    return () => ro.disconnect();
  }, [variant]);
  // What is being dragged: a unit or an offer lights its free bench slots; a unit can be sold in
  // the barrel by the bench (spec 0094).
  const [dragKind, setDragKind] = useState<DragPayload['kind'] | null>(null);
  const [dragUid, setDragUid] = useState<number | null>(null);
  /** The loose item carried in a drag: its units light up as for a picked item (spec 0100). */
  const [dragItem, setDragItem] = useState<number | null>(null);
  const [showAllCrafts, setShowAllCrafts] = useState(false);
  const [splash, setSplash] = useState<{ n: number; gold: number } | null>(null);
  const [barrelOver, setBarrelOver] = useState(false);
  useEffect(() => {
    // Bubble phase, after the drag source's own handler has set its data.
    const start = (e: globalThis.DragEvent): void => {
      const [kind, v] = (e.dataTransfer?.getData('text/plain') ?? '').split(':');
      setDragKind(kind === 'unit' || kind === 'offer' || kind === 'item' ? kind : null);
      setDragUid(kind === 'unit' && v !== undefined && v !== '' ? Number(v) : null);
      setDragItem(kind === 'item' && v !== undefined && v !== '' ? Number(v) : null);
    };
    const end = (): void => {
      setDragKind(null);
      setDragUid(null);
      setDragItem(null);
      setBarrelOver(false);
    };
    document.addEventListener('dragstart', start);
    document.addEventListener('dragend', end);
    document.addEventListener('drop', end);
    return () => {
      document.removeEventListener('dragstart', start);
      document.removeEventListener('dragend', end);
      document.removeEventListener('drop', end);
    };
  }, []);
  const draggingUnit = dragKind === 'unit' || dragKind === 'offer';
  // The board unit carried in a drag leaves its spot (spec 0066).
  const lifted = useHold((h) => h.held?.key ?? null);
  if (!run) return null;

  const at = (slot: Slot): OwnedUnit | undefined =>
    run.units.find((u) =>
      slot.kind === 'board'
        ? u.slot.kind === 'board' && u.slot.x === slot.x && u.slot.y === slot.y
        : u.slot.kind === 'bench' && u.slot.index === slot.index,
    );
  const traits = boardTraits(ctx, run);
  const reachable = reachableTraits(ctx, run);
  const boardCount = run.units.filter((u) => u.slot.kind === 'board').length;
  const max = teamSize(ctx, run);
  const selectedItem = selection?.kind === 'item' ? run.inventory[selection.index] : undefined;
  const carriedItem = dragItem !== null ? run.inventory[dragItem] : undefined;
  const activeItem = carriedItem ?? selectedItem;
  const targets = activeItem ? fusionTargets(ctx, run, activeItem) : [];
  const crafts = craftOptions(ctx, run);
  const selectedUnit =
    selection?.kind === 'unit' ? run.units.find((u) => u.uid === selection.uid) : undefined;

  /** The unit the barrel prices: the one carried, else the one picked (spec 0094). */
  const pricedUnit = run.units.find((u) => u.uid === (dragKind === 'unit' ? dragUid : selectedUnit?.uid));
  const pricedValue = pricedUnit ? sellValue(ctx, pricedUnit.def) : 0;
  /** Sell a unit into the barrel: it splashes when the sale goes through (never your last unit). */
  const sellInBarrel = (uid: number): void => {
    const u = run.units.find((x) => x.uid === uid);
    if (!u) return;
    if (run.units.length > 1) {
      setSplash((s) => ({ n: (s?.n ?? 0) + 1, gold: sellValue(ctx, u.def) }));
      audio.play('splash');
      audio.play('coin', { gain: 0.6 });
    }
    dispatch({ type: 'sellUnit', uid });
    select(null);
  };
  /** Your gold, and while a unit is carried or picked, what it comes to after selling that unit. */
  const goldNow = (size: number) => (
    <>
      <Gold amount={run.gold} size={size} />
      {pricedUnit && run.units.length > 1 ? (
        <span className="gold-after" aria-label={`${run.gold + pricedValue} after selling`}>
          → <b>{run.gold + pricedValue}</b>
        </span>
      ) : (
        <span>gold</span>
      )}
    </>
  );

  const equip = (index: number, uid: number): void => {
    const item = run.inventory[index];
    if (item === undefined) return;
    const p = previewEquip(ctx, run, item, uid);
    if (p.kind === 'blocked') showToast(p.reason);
    // Spec 0100: one partner fuses at once; the modal only asks which when there are several.
    else if (p.kind === 'fuse' && p.options.length === 1)
      dispatch({ type: 'equipItem', inventoryIndex: index, uid, fuseWith: p.options[0]?.heldIndex ?? 0 });
    else if (p.kind === 'fuse') setPendingFuse({ inventoryIndex: index, uid, item, options: p.options });
    else dispatch({ type: 'equipItem', inventoryIndex: index, uid, fuseWith: null });
    select(null);
  };

  const place = (payload: DragPayload, slot: Slot): void => {
    const occupant = at(slot);
    if (payload.kind === 'offer') {
      onOfferDrop?.(payload.index, slot);
      select(null);
    } else if (payload.kind === 'cannon') {
      if (slot.kind === 'board') dispatch({ type: 'moveCannon', to: { x: slot.x, y: slot.y } });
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

  /** Make an item from two or three you own (spec 0101, 0102). */
  const craft = (parts: readonly ItemRef[]): void => {
    if (dispatch({ type: 'craftItem', parts })) audio.play('coin', { gain: 0.5 });
    select(null);
  };

  /** Combine two loose items straight away (spec 0100: no modal). */
  const combine = (a: number, b: number): void => {
    dispatch({ type: 'fuseInventory', a, b });
    select(null);
    audio.play('coin', { gain: 0.5 });
  };

  /** An item dropped on another loose item: combine when they make something. */
  const dropOnItem = (e: DragEvent, index: number): void => {
    const p = readDrag(e);
    if (p?.kind !== 'item' || p.index === index) return;
    e.preventDefault();
    e.stopPropagation();
    const a = run.inventory[p.index];
    const b = run.inventory[index];
    if (a && b && recipeFor(ctx.content, a, b)) combine(p.index, index);
    else showToast('These items do not combine');
  };

  const clickItem = (index: number): void => {
    if (selection?.kind === 'item' && selection.index !== index) {
      const a = run.inventory[selection.index];
      const b = run.inventory[index];
      const output = a && b ? recipeFor(ctx.content, a, b) : undefined;
      if (output) return combine(selection.index, index);
    }
    select(selection?.kind === 'item' && selection.index === index ? null : { kind: 'item', index });
  };

  /** The DOM hit target over a unit's 3D figure: drag source, items. Its card shows in the side panel when picked. */
  const unitHandle = (u: OwnedUnit) => {
    const target = targets.find((t) => t.uid === u.uid);
    return (
      <div
        className={`b3-hit ${chipClass(u.def)}${lifted === u.uid ? ' lifted' : ''}`}
        style={chipStyle(u.def)}
        draggable
        // Pointing at a unit lights up your units of its line, as a hovered recruit does.
        onPointerEnter={() => useHoverLine.getState().set(u.def)}
        onPointerLeave={() => {
          if (useHoverLine.getState().def === u.def) useHoverLine.getState().set(null);
        }}
        onDragStart={(e) => {
          useHoverLine.getState().set(null);
          e.dataTransfer.setData('text/plain', `unit:${u.uid}`);
          holdUnit(e, u.def, u.uid);
        }}
      >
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
    );
  };

  const enemyTraits = enemy
    ? teamTraits(
        ctx.content,
        enemy.map((m) => m.def),
      )
    : [];

  const terrain = run.phase.kind === 'prepare' ? run.phase.terrain : undefined;
  // The dwarves' cannons (spec 0112): yours can be dragged, the enemy's shows where it will stand.
  const cannon = cannonCell(ctx, run);
  const boardIds = run.units.filter((u) => u.slot.kind === 'board').map((u) => u.def);
  const enemyIds = (enemy ?? []).map((m) => m.def);
  const enemyGun = enemy
    ? cannonOf(
        ctx,
        enemy.map((m) => m.def),
      )
    : null;
  const enemyTaken = new Set((enemy ?? []).map((m) => m.cell.y * BOARD_W + m.cell.x));
  const enemyGunCell = enemyGun
    ? cannonSpot(
        'enemy',
        undefined,
        (x, y) => enemyTaken.has(y * BOARD_W + x) || !placeable(terrainAt(terrain, x, y)),
      )
    : null;

  const size = enemy ? BOARD_VIEW.enemy : BOARD_VIEW.own;
  const boardUnits: Board3DUnit[] = [
    ...run.units.map((u) => ({
      key: u.uid,
      team: 'player' as const,
      def: u.def,
      god: u.god,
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
    ...(cannon
      ? [
          {
            key: CANNON_KEY,
            team: 'player' as const,
            def: cannon.unit,
            spot: { kind: 'board' as const, ...cannon.cell },
            handle: (
              <Tip
                content={
                  <UnitTooltip
                    def={cannon.unit}
                    items={[]}
                    fights={cannonBonus(ctx, traits, boardIds)}
                    traits={traits}
                  />
                }
              >
                <div
                  className={`b3-hit ${chipClass(cannon.unit)}${lifted === CANNON_KEY ? ' lifted' : ''}`}
                  style={chipStyle(cannon.unit)}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', 'cannon:0');
                    holdUnit(e, cannon.unit, CANNON_KEY);
                  }}
                />
              </Tip>
            ),
          },
        ]
      : []),
    ...(enemyGun && enemyGunCell
      ? [
          {
            key: CANNON_KEY + 1,
            team: 'enemy' as const,
            def: enemyGun,
            spot: { kind: 'board' as const, ...enemyGunCell },
            handle: (
              <Tip
                content={
                  <UnitTooltip
                    def={enemyGun}
                    items={[]}
                    fights={cannonBonus(ctx, enemyTraits, enemyIds)}
                    traits={enemyTraits}
                  />
                }
              >
                <div className={`b3-hit enemy ${chipClass(enemyGun)}`} style={chipStyle(enemyGun)} />
              </Tip>
            ),
          },
        ]
      : []),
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
            ? 'No loose items. Items come from battles, smithies, inns and treasure.'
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
    </>
  );

  const freeBench: LineupSpot[] = draggingUnit
    ? Array.from({ length: ctx.config.run.benchSize }, (_, index) => ({
        kind: 'bench' as const,
        index,
      })).filter((spot) => !at({ kind: 'bench', index: spot.index }))
    : [];

  // A hovered recruit or ware: your units of its line, on the line and the bench, marked in gold.
  const lineMarks = hoverLine ? run.units.filter((u) => hoverLine.has(u.def)).map((u) => u.uid) : [];

  const layoutId = run.phase.kind === 'prepare' ? run.phase.layout : undefined;
  const layout = layoutId ? ctx.content.db.layouts[layoutId] : undefined;
  const boardProps = {
    units: boardUnits,
    terrain,
    benchSize: ctx.config.run.benchSize,
    theme: arena?.theme ?? undefined,
    land: arena?.land,
    ladders: arena?.ladders,
    glow: freeBench,
    lineMarks,
    lifted,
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
  // Spec 0094: the sell barrel just past the bench's lower end (the full layout).
  const barrel = (
    <SellBarrel
      name={pricedUnit ? (ctx.content.db.units[pricedUnit.def]?.name ?? pricedUnit.def) : null}
      value={pricedValue}
      carrying={dragKind === 'unit'}
      onOver={setBarrelOver}
      onSell={() => {
        if (selectedUnit) sellInBarrel(selectedUnit.uid);
        else showToast('Drag a unit here to sell it, or pick one and click the barrel.');
      }}
      onDropUnit={(e) => {
        const p = readDrag(e);
        if (p?.kind === 'unit') sellInBarrel(p.uid);
      }}
      sold={splash}
    />
  );

  if (variant === 'full') {
    const itemName = (id: string): string => ctx.content.db.items[id]?.name ?? id;
    // What the picked item can still meet: your other loose items and everything your units carry.
    const owned = new Set<string>([
      ...run.inventory.filter((_, k) => selection?.kind !== 'item' || k !== selection.index),
      ...run.units.flatMap((u) => u.items),
    ]);
    /** Loose items the active item combines with glow (spec 0100). */
    const combosWith = (index: number): boolean => {
      const other = run.inventory[index];
      const self = dragItem ?? (selection?.kind === 'item' ? selection.index : null);
      return (
        activeItem !== undefined &&
        other !== undefined &&
        self !== index &&
        recipeFor(ctx.content, activeItem, other) !== undefined
      );
    };
    const pickedFrom = selectedItem ? buildTree(ctx.content, selectedItem).from : null;
    const pickedInto = selectedItem ? intoTree(ctx.content, selectedItem) : [];
    const itemStrip = (
      <div className="item-strip">
        {crafts.length > 0 && (
          /* Spec 0101: everything you can make from the bench and what your units carry, one click each. */
          <div className="is-ups" aria-label="Items you can make">
            {(showAllCrafts || crafts.length <= CRAFT_CHIPS ? crafts : crafts.slice(0, CRAFT_CHIPS - 1)).map(
              (c) => {
                const part = (ref: ItemRef) => {
                  const id = itemAt(run, ref) ?? '';
                  const holder = ref.kind === 'unit' ? run.units.find((u) => u.uid === ref.uid) : undefined;
                  return {
                    id,
                    holder: holder ? (ctx.content.db.units[holder.def]?.name ?? holder.def) : null,
                  };
                };
                const parts = c.parts.map(part);
                const said = (p: { id: string; holder: string | null }): string =>
                  `${itemName(p.id)}${p.holder ? ` (${p.holder})` : ''}`;
                return (
                  <Tip key={c.output} content={<ItemTooltip id={c.output} />}>
                    <button
                      type="button"
                      className="is-up"
                      aria-label={`Make ${itemName(c.output)} from ${parts.map(said).join(', ')}`}
                      onClick={() => craft(c.parts)}
                    >
                      <span className="isu-parts" aria-hidden="true">
                        {parts.map((p, k) => (
                          <span key={k} className={`isu-part${p.holder ? ' carried' : ''}`}>
                            <ItemIcon id={p.id} size={parts.length > 2 ? 11 : 15} tip={false} />
                          </span>
                        ))}
                      </span>
                      <span className="op" aria-hidden="true">
                        ▸
                      </span>
                      <ItemIcon id={c.output} size={32} tip={false} />
                    </button>
                  </Tip>
                );
              },
            )}
            {crafts.length > CRAFT_CHIPS && (
              <button
                type="button"
                className="is-up is-more"
                aria-expanded={showAllCrafts}
                aria-label={showAllCrafts ? 'Show fewer' : `Show ${crafts.length - CRAFT_CHIPS + 1} more`}
                onClick={() => setShowAllCrafts((v) => !v)}
              >
                {showAllCrafts ? '−' : `+${crafts.length - CRAFT_CHIPS + 1}`}
              </button>
            )}
          </div>
        )}
        <span className="is-title">Items</span>
        <div className="is-grid">
          {run.inventory.map((id, index) => (
            <Tip key={`${id}-${index}`} content={<ItemTooltip id={id} />}>
              <span
                className={`inv-item ${selection?.kind === 'item' && selection.index === index ? 'selected' : ''}${combosWith(index) ? ' combo' : ''}`}
                draggable
                role="button"
                tabIndex={0}
                aria-label={itemName(id)}
                onDragStart={(e) => e.dataTransfer.setData('text/plain', `item:${index}`)}
                onDragOver={(e) => {
                  if (dragKind === 'item') e.preventDefault();
                }}
                onDrop={(e) => dropOnItem(e, index)}
                onClick={() => clickItem(index)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    clickItem(index);
                  }
                }}
              >
                <ItemIcon id={id} size={38} tip={false} />
              </span>
            </Tip>
          ))}
          {Array.from({ length: Math.max(0, INV_SLOTS - run.inventory.length) }, (_, i) => (
            <span key={`empty${i}`} className="inv-item empty" />
          ))}
        </div>
        {selectedItem && (pickedFrom || pickedInto.length > 0) && (
          /* Spec 0100: the picked item's recipe both ways, in icons. Partners you hold are lit. */
          <div className="is-card" aria-label={`${itemName(selectedItem)}: recipes`}>
            {pickedFrom && (
              <div className="isc-row" aria-label="Built from">
                {pickedFrom.map((c, k) => (
                  <ItemIcon key={k} id={c.item} size={24} />
                ))}
                <span className="op" aria-hidden="true">
                  ▸
                </span>
                <ItemIcon id={selectedItem} size={28} />
              </div>
            )}
            {pickedInto.map((n) => (
              <div
                key={`${n.others.join('+')}-${n.output}`}
                className="isc-row"
                aria-label={`With ${n.others
                  .map((o) => `${itemName(o)}${owned.has(o) ? ' (you have it)' : ''}`)
                  .join(' and ')}: ${itemName(n.output)}`}
              >
                <span className="op" aria-hidden="true">
                  +
                </span>
                {n.others.map((o, k) => (
                  <span key={k} className={owned.has(o) ? 'isc-have' : 'isc-lack'}>
                    <ItemIcon id={o} size={24} />
                  </span>
                ))}
                <span className="op" aria-hidden="true">
                  ▸
                </span>
                <ItemIcon id={n.output} size={28} />
              </div>
            ))}
          </div>
        )}
      </div>
    );
    return (
      <div className="battle-screen prep-screen" style={windowFrame}>
        {/* Room at the edges for the floating plates: the board stays clear of them. */}
        <Board3D
          {...boardProps}
          focus={enemy ? 'board' : 'player'}
          frame={{ x: 0.62, y: 0.86 }}
          benchEnd={barrel}
          benchEndLit={dragKind === 'unit' ? (barrelOver ? 2 : 1) : 0}
          benchEndSplash={splash?.n ?? 0}
          {...(rail && RECRUITS_AT === 'top'
            ? { insetTop: OFFERS_TOP, insetBottom: BOTTOM_ROOM, fitInsetBottom: BOTTOM_ROOM }
            : rail
              ? {
                  rail,
                  // Room under the board for the rail's lower end and the corner controls.
                  insetBottom: RAIL_ROOM,
                  fitInsetBottom: RAIL_ROOM,
                  // The board opens a level further out: the rail and the bench sit beside it.
                  zoomOut: 1,
                }
              : {
                  insetBottom: dockCover > 0 ? dockCover + 6 : 0,
                  fitInsetBottom: dockFit > 0 ? dockFit + 6 : 0,
                })}
        />
        <div className="battle-hud">
          {title}
          {/* Two bars: your line (with the gold and the board slot) on the left, the enemy and the
              ground on the right. */}
          <div className="lineup-bars">
            <div className="lineup-pill" aria-label={`Your line ${boardCount} of ${max}`}>
              <span className="tb-name player">Your line</span>
              <b className={boardCount > max ? 'warn' : ''}>
                {boardCount}/{max}
              </b>
              {/* Spec 0074: the board slot is bought right beside the number it raises, and your gold
                  hangs just left of the pill. */}
              {rail && RECRUITS_AT === 'top' && (
                <>
                  <BuySlotButton pill />
                  <span className="lp-gold pm-pill">
                    <span className="pm-gold">{goldNow(18)}</span>
                  </span>
                </>
              )}
            </div>
            {(enemy || (layout && terrain)) && (
              <div className="lineup-pill" aria-label={enemy ? `Enemy: ${enemy.length} units` : undefined}>
                {enemy && (
                  <>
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
            )}
          </div>
          <div className="battle-synergies player">
            <TraitChips traits={traits} label="Your synergies" side="player" reachable={reachable} />
          </div>
          {selectedUnit && (
            /* The picked unit's full card, over your synergies (replaces the hover card, 2026-12-06). */
            <aside
              className="unit-inspector player prep-unit-card"
              aria-label={`${ctx.content.db.units[selectedUnit.def]?.name ?? selectedUnit.def}: details`}
            >
              <button className="ui-close" aria-label="Close" onClick={() => select(null)}>
                ×
              </button>
              <UnitTooltip
                def={selectedUnit.def}
                god={selectedUnit.god}
                items={selectedUnit.items}
                bonus={selectedUnit.bonus}
                fights={battleBonus(ctx, run, selectedUnit)}
                traits={traits}
                listItems={false}
              />
              {selectedUnit.items.length > 0 && (
                /* Its items, each with Unequip back to the inventory (the side panel's list). */
                <div className="sel-items inspector-items">
                  {selectedUnit.items.map((id, i) => (
                    <div key={i} className="sel-item">
                      <ItemIcon id={id} size={30} />
                      <span>{ctx.content.db.items[id]?.name}</span>
                      <button
                        className="btn tiny"
                        onClick={() => dispatch({ type: 'unequipItem', uid: selectedUnit.uid, itemIndex: i })}
                      >
                        Unequip
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          )}
          {enemy && (
            <div className="prep-rail">
              <TraitChips traits={enemyTraits} label="Enemy synergies" side="enemy" />
            </div>
          )}
          {rail && RECRUITS_AT === 'top' && (
            /* Option D: the recruits in one band under the line pill. */
            <div className="prep-offers-top">
              <div className="pst-rail">{rail}</div>
              {/* Items sit in the top band beside Reroll; the barrel sells the picked unit. */}
              <div className="prep-float in-band">{itemStrip}</div>
              {/* Spec 0074: the warnings, under the items: under the cards they covered the enemy's back row. */}
              <div className="prep-muster">
                <div className="pm-side right">{notice}</div>
              </div>
            </div>
          )}
          {/* The action (the Fight flag) in the bottom right corner, above the menu and sound. */}
          {rail && RECRUITS_AT === 'top' && <div className="prep-action-corner">{action}</div>}
          {rail ? (
            <>
              {/* Spec 0057: items float by the bench; controls in the corner. */}
              {RECRUITS_AT === 'edge' && <div className="prep-float">{itemStrip}</div>}
              {RECRUITS_AT === 'edge' && (
                <div className="battle-controls prep-corner">
                  {notice}
                  <BuySlotButton />
                  <span className="pc-gold" title="Gold">
                    {goldNow(22)}
                  </span>
                  {action}
                  <Tip content={<PlacementHelp keys={keys} />} className="bc-help-anchor">
                    <span className="bc-help" aria-label="Controls">
                      ?
                    </span>
                  </Tip>
                </div>
              )}
            </>
          ) : (
            /* One dock: the offers, then your items beside the controls. */
            <div ref={dock} className="prep-dockbar">
              {panel && <div className="pdb-panel">{panel}</div>}
              <div className="pdb-row">
                {itemStrip}
                <div className="battle-controls prep-controls">
                  <BuySlotButton />
                  <span className="pc-gold" title="Gold">
                    {goldNow(18)}
                  </span>
                  {notice}
                  {action}
                  <Tip content={<PlacementHelp keys={keys} />} className="bc-help-anchor">
                    <span className="bc-help" aria-label="Controls">
                      ?
                    </span>
                  </Tip>
                </div>
              </div>
            </div>
          )}
        </div>
        {modals}
      </div>
    );
  }

  return (
    <div className={`board-editor ${enemy ? 'with-enemy' : ''}`}>
      {showTraits && (
        <div className="side-col left">
          <TraitChips traits={traits} label="Your synergies" side="player" reachable={reachable} named />
          {enemy && <TraitChips traits={enemyTraits} label="Enemy synergies" side="enemy" named />}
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

function BuySlotButton({ pill = false }: { pill?: boolean }) {
  const { ctx, run, dispatch } = useGame();
  if (!run) return null;
  const price = nextSlotPrice(ctx, run);
  if (pill) {
    // Spec 0074: "+1" right after the line count, with its price. Short of gold it goes dashed and the
    // price turns red; with every slot bought it is gone.
    if (price === null) return null;
    const short = price - run.gold;
    return (
      <button
        type="button"
        className={`lp-slot ${short > 0 ? 'short' : ''}`}
        disabled={short > 0}
        aria-label={
          short > 0
            ? `Add a board slot for ${price} gold: ${short} more gold needed`
            : `Add a board slot for ${price} gold`
        }
        title={
          short > 0
            ? `One more board slot for ${price} gold: ${short} more gold needed`
            : `One more board slot for ${price} gold`
        }
        onClick={() => dispatch({ type: 'buySlot' })}
      >
        <span aria-hidden="true">+1</span>
        <Gold amount={price} size={16} />
      </button>
    );
  }
  if (price === null) return <span className="dim small">All extra slots bought</span>;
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
              {unit.god && <TraitBadge id={unit.god} size={18} />}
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
      {keys}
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
