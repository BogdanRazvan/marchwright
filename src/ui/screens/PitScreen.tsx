import { useState, type CSSProperties, type DragEvent } from 'react';
import {
  autoItems,
  autoPitPlacement,
  autoPlace,
  BOARD_W,
  COLUMN_ORDER,
  draftDone,
  ENEMY_ROWS,
  pitBets,
  pitJoinBlocked,
  pitHalf,
  pitPickBlocked,
  placementBlocked,
  PLAYER_ROWS,
  standRows,
  teamTraits,
  traitsOf,
  type Cell,
  type EventChoice,
  type ItemId,
  type MinigamePhase,
  type PitDraft as PitDraftState,
  type PitSide,
  type PlayerAction,
  type UnitId,
} from '../../core';
import { ChoiceHand } from '../components/ChoiceHand';
import { Gold } from '../components/Icon';
import {
  ItemIcon,
  ItemTooltip,
  RecruitCard,
  TraitChips,
  rarityVars,
  UnitPortrait,
  UnitTooltip,
  type RecruitTrait,
} from '../components/info';
import { formatMods } from '../format';
import { holdUnit } from '../hold';
import { MapDialog } from '../components/MapDialog';
import { Tip } from '../components/Tip';
import { useGame } from '../store';

/**
 * The Fighting Pit (spec 0105). This is the working baseline: the choice, the bet, the draft and an
 * automatic placement. The look comes from the design suggestions round (AC-14).
 */
export function PitChooseScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'pit') return null;
  const pit = ctx.config.places.pit;
  const wager = ctx.config.places.minigame.wager;
  const list = (xs: readonly number[]): string => `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`;
  const joinBlocked = pitJoinBlocked(ctx, run.gold);
  // The three ways in as a hand of cards, like every other place's choices (spec 0090).
  const choices: EventChoice[] = [
    {
      label: `Join the draft: pick fighters and items, one pick and then two each in turn, then your side fights the pit's. Your own units stay out of it. Bet ${list(pit.bets)} gold; a win pays ${pit.payMult}x your bet, plus ${pit.purse.win} gold`,
      result: '',
      // Drafted fighters, not yours: no wound and no health lost, only the bet and the purse.
      outcomes: [{ kind: 'fight', context: 'duel' }],
      reward: { gold: pit.purse.win },
      risk: `If you lose: your bet is gone, but you still get ${pit.purse.loss} gold for the fight`,
    },
    {
      label: `Wager: two evenly matched bands fight while you watch. Back one with ${list(wager.bets)} gold; a win pays ${wager.payMult}x your bet, plus ${wager.purse.win} gold`,
      result: '',
      outcomes: [{ kind: 'gamble', chance: 0.5, win: [], lose: [] }],
      risk: `If it loses: your bet is gone, but you still get ${wager.purse.loss} gold`,
    },
    { label: 'Leave', result: '', outcomes: [{ kind: 'nothing' }] },
  ];
  const go: readonly PlayerAction[] = [
    { type: 'pitMode', mode: 'join' },
    { type: 'pitMode', mode: 'wager' },
    { type: 'leaveNode' },
  ];
  return (
    <MapDialog
      title="Fighting Pit"
      lede="Draft a side against the pit's own picker and bet on it, or back a band."
    >
      <ChoiceHand
        choices={choices}
        blocked={(c) => (c === choices[0] ? joinBlocked : null)}
        onPlay={(i) => {
          const a = go[i];
          if (a) dispatch(a);
        }}
        onWalkAway={() => dispatch({ type: 'leaveNode' })}
      />
    </MapDialog>
  );
}

/** The draft inside the pit: bet, pick in turn, then fight. */
export function PitDraft({ ph }: { ph: MinigamePhase }) {
  const { ctx, run, dispatch } = useGame();
  const setup = ph.setup;
  if (!run || setup.game !== 'pit') return null;
  const st = ph.state;
  const d = st.draft;
  const half = pitHalf(setup);
  const leave = (
    <button className="btn" onClick={() => void dispatch({ type: 'minigameChoose', choice: 'leave' })}>
      Leave
    </button>
  );

  if (st.stage === 'done') {
    const bet = st.bet?.amount ?? 0;
    const purse = ctx.config.places.pit.purse;
    const said =
      st.outcome === 'won'
        ? bet
          ? `Your side won: you take ${bet * ctx.config.places.pit.payMult} gold, and ${purse.win} gold for the fight.`
          : `Your side won: ${purse.win} gold for the fight.`
        : st.outcome === 'refund'
          ? bet
            ? `A draw: your ${bet} gold comes back, and ${purse.loss} gold for the fight.`
            : `A draw: ${purse.loss} gold for the fight.`
          : bet
            ? `Your side lost, and your ${bet} gold with it. The fight still pays ${purse.loss} gold.`
            : `Your side lost. The fight still pays ${purse.loss} gold.`;
    return (
      <>
        <p className="event-text">{said}</p>
        <div className="minigame-actions">{leave}</div>
      </>
    );
  }

  const coin = (
    <p className="event-text">
      The coin says {setup.first === 'you' ? 'you pick first' : 'the pit picks first'}.
    </p>
  );
  if (!st.bet || !d) {
    return (
      <>
        {coin}
        <p className="event-text">
          {setup.fighters.length} fighters and {setup.items.length} items on the table: each side takes{' '}
          {half.fighters} and {half.items}. Bet before the first pick; once placed, it stays.
        </p>
        <div className="minigame-actions">
          {pitBets(ctx, run.gold).map(({ bet, blocked }) => (
            <button
              key={bet}
              className="btn"
              disabled={blocked !== null}
              title={blocked ?? undefined}
              onClick={() => void dispatch({ type: 'pitBet', bet })}
            >
              Bet <Gold amount={bet} size={16} />
              {blocked && <small> ({blocked})</small>}
            </button>
          ))}
          {leave}
        </div>
      </>
    );
  }

  return <PitTable setup={setup} d={d} bet={st.bet.amount} />;
}

type PitSetup = Extract<MinigamePhase['setup'], { game: 'pit' }>;
/** What a drag carries: a table card, or one of your fighters or items already drafted. */
type Carry = { what: 'card-f' | 'card-i' | 'mine-f' | 'mine-i'; i: number };
const DRAG = 'pit/';
const key = (c: Cell): string => `${c.x},${c.y}`;
/** Your half's rows, front first (they face the pit), and the pit's rows, front first. */
const YOUR_ROWS = PLAYER_ROWS;
const PIT_ROWS = ENEMY_ROWS;
const COLS = Array.from({ length: BOARD_W }, (_, x) => x);

function readCarry(e: DragEvent): Carry | null {
  const raw = e.dataTransfer.getData('text/plain');
  if (!raw.startsWith(DRAG)) return null;
  const [what, i] = raw.slice(DRAG.length).split(':');
  const n = Number(i);
  return what && Number.isInteger(n) ? ({ what, i: n } as Carry) : null;
}
const carry = (e: DragEvent, c: Carry): void =>
  e.dataTransfer.setData('text/plain', `${DRAG}${c.what}:${c.i}`);

/**
 * The draft (design suggestions pick I, with the recruit cards): the table as recruit cards along the
 * bottom, the two sides on top. Drag a card onto your half to take it (a fighter lands on the cell you
 * drop it on, an item on the fighter), or click it. Your fighters move by drag or click, items move
 * between your fighters, and the pit's side fills as it answers.
 */
function PitTable({ setup, d, bet }: { setup: PitSetup; d: PitDraftState; bet: number }) {
  const { ctx, dispatch } = useGame();
  const db = ctx.content.db;
  const cap = ctx.config.run.itemSlots;
  const half = pitHalf(setup);
  const done = draftDone(setup, d);
  // Where you put things: table fighter index -> cell, table item index -> table fighter index.
  const [cells, setCells] = useState<Record<number, Cell>>({});
  const [give, setGive] = useState<Record<number, number>>({});
  // The cell a drag is over, lit as the drop target.
  const [over, setOver] = useState<string | null>(null);
  const [note, setNote] = useState('');

  // Every fighter you hold has a cell: yours where you put it, else the first free one in its row.
  const placed = new Map<number, Cell>();
  const used = new Set<string>();
  for (const fi of d.you.fighters) {
    const c = cells[fi];
    if (c && !used.has(key(c))) {
      placed.set(fi, c);
      used.add(key(c));
    }
  }
  for (const fi of d.you.fighters) {
    if (placed.has(fi)) continue;
    const def = db.units[setup.fighters[fi] as UnitId];
    const rows = standRows('player', def?.stats.range ?? 1);
    const free = rows.flatMap((y) => COLUMN_ORDER.map((x) => ({ x, y }))).find((c) => !used.has(key(c)));
    if (free) {
      placed.set(fi, free);
      used.add(key(free));
    }
  }
  const at = new Map([...placed].map(([fi, c]) => [key(c), fi]));
  const held = (fi: number): number[] =>
    d.you.items.filter((ii) => give[ii] === fi && d.you.fighters.includes(fi));
  const loose = d.you.items.filter((ii) => give[ii] === undefined || !d.you.fighters.includes(give[ii]));

  const theirDefs = d.them.fighters.map((i) => setup.fighters[i] as UnitId);
  const theirCells = autoPlace(ctx, theirDefs, 'enemy');
  const theirItems = autoItems(
    ctx,
    theirDefs,
    d.them.items.map((i) => setup.items[i] as ItemId),
  );
  const theirAt = new Map(theirCells.map((c, k) => [key(c), k]));

  const blocked = (kind: 'fighter' | 'item', i: number): string | null =>
    pitPickBlocked(setup, d, 'you', kind, i);
  const pick = (kind: 'fighter' | 'item', i: number): boolean => {
    const why = blocked(kind, i);
    if (why) {
      setNote(why);
      return false;
    }
    setNote('');
    void dispatch({ type: 'pitPick', kind, index: i });
    return true;
  };
  const giveTo = (ii: number, fi: number): void => {
    if (held(fi).filter((x) => x !== ii).length >= cap) {
      setNote(`At most ${cap} items a fighter`);
      return;
    }
    setNote('');
    setGive((g) => ({ ...g, [ii]: fi }));
  };
  /** Every fighter where it stands now, so moving one never shuffles the others. */
  const frozen = (): Record<number, Cell> => Object.fromEntries(placed);
  const moveTo = (fi: number, c: Cell): void => {
    const from = placed.get(fi);
    const other = at.get(key(c));
    setCells({
      ...frozen(),
      [fi]: c,
      ...(other !== undefined && other !== fi && from ? { [other]: from } : {}),
    });
  };
  /** A new fighter dropped on a cell; whoever stood there steps to the next free cell. */
  const landOn = (fi: number, c: Cell): void => {
    const next = frozen();
    const other = at.get(key(c));
    if (other !== undefined) delete next[other];
    setCells({ ...next, [fi]: c });
  };

  /** A drop (or a click with something picked up) on one of your cells. */
  const onCell = (c: Cell, what: Carry): void => {
    const there = at.get(key(c));
    if (what.what === 'card-f') {
      if (pick('fighter', what.i)) landOn(what.i, c);
    } else if (what.what === 'mine-f') moveTo(what.i, c);
    else if (there === undefined) setNote('Drop items on one of your fighters');
    else if (what.what === 'card-i') {
      if (pick('item', what.i)) setGive((g) => ({ ...g, [what.i]: there }));
    } else giveTo(what.i, there);
    setOver(null);
  };
  /** A drop on your side outside the board: take the card; an item off a fighter goes back loose. */
  const onSide = (what: Carry): void => {
    if (what.what === 'card-f') {
      if (pick('fighter', what.i)) setCells(frozen());
    } else if (what.what === 'card-i') pick('item', what.i);
    else if (what.what === 'mine-i')
      setGive((g) => {
        const { [what.i]: _, ...rest } = g;
        return rest;
      });
    setOver(null);
  };
  const dropProps = (fn: (c: Carry) => void, spot: string | null = null) => ({
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      if (spot) {
        e.stopPropagation();
        if (over !== spot) setOver(spot);
      }
    },
    onDragLeave: (e: DragEvent) => {
      if (spot && over === spot && !e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null);
    },
    onDrop: (e: DragEvent) => {
      setOver(null);
      const c = readCarry(e);
      if (!c) return;
      e.preventDefault();
      e.stopPropagation();
      fn(c);
    },
  });

  const fightArgs = {
    cells: d.you.fighters.map((fi) => placed.get(fi) as Cell),
    items: d.you.fighters.map((fi) => held(fi).map((ii) => d.you.items.indexOf(ii))),
  };
  const fightWhy = !done
    ? 'Finish the draft first'
    : loose.length > 0
      ? 'Give out every item: drag it onto a fighter'
      : placementBlocked(ctx, setup, d, fightArgs.cells, fightArgs.items);
  const autoAll = (): void => {
    const auto = autoPitPlacement(ctx, setup, d);
    setCells(Object.fromEntries(d.you.fighters.map((fi, k) => [fi, auto.cells[k] as Cell])));
    setGive(
      Object.fromEntries(
        auto.items.flatMap((ks, k) =>
          ks.map((ii) => [d.you.items[ii] as number, d.you.fighters[k] as number]),
        ),
      ),
    );
    setNote('');
  };

  const itemChip = (ii: number, mine: boolean) => {
    const id = setup.items[ii] as ItemId;
    const name = db.items[id]?.name ?? id;
    if (!mine) return <ItemIcon key={ii} id={id} size={20} />;
    // A div, not a button: Firefox never starts a drag from a button.
    return (
      <div
        key={ii}
        className="pit-chip"
        draggable
        title={`${name}: drag it onto a fighter`}
        aria-label={`${name}, drag it onto a fighter`}
        onDragStart={(e) => {
          e.stopPropagation();
          carry(e, { what: 'mine-i', i: ii });
          setNote('');
        }}
        onDragEnd={() => setOver(null)}
      >
        <ItemIcon id={id} size={24} tip={false} />
      </div>
    );
  };

  const grid = (who: PitSide) => {
    const rows = who === 'you' ? YOUR_ROWS : PIT_ROWS;
    return (
      <div className="pit-grid" role="grid" aria-label={who === 'you' ? 'Your half' : 'The pit’s half'}>
        {rows.map((y) => (
          <div key={y} className="pit-row" role="row">
            {COLS.map((x) => {
              const c = { x, y };
              if (who === 'them') {
                const k = theirAt.get(key(c));
                const def = k === undefined ? undefined : theirDefs[k];
                return (
                  <div key={x} className={`pit-cell ${def ? 'full' : ''}`} role="gridcell">
                    {def && (
                      <Tip content={<UnitTooltip def={def} />}>
                        <span className="pit-unit them" style={rarityVars(def)}>
                          <UnitPortrait def={def} size={38} animate={false} />
                          <span className="pit-held">
                            {(theirItems[k as number] ?? []).map((t) =>
                              itemChip(d.them.items[t] as number, false),
                            )}
                          </span>
                        </span>
                      </Tip>
                    )}
                  </div>
                );
              }
              const fi = at.get(key(c));
              const def = fi === undefined ? undefined : (setup.fighters[fi] as UnitId);
              const name = def ? db.units[def]?.name : undefined;
              return (
                <div
                  key={x}
                  className={`pit-cell mine ${def ? 'full' : ''} ${over === key(c) ? 'over' : ''}`}
                  role="gridcell"
                  {...dropProps((what) => onCell(c, what), key(c))}
                >
                  {def && fi !== undefined && (
                    <span className="pit-unit you" style={rarityVars(def)}>
                      <div
                        className="pit-pick-up"
                        draggable
                        title={`${name}: drag to move; drop items on it`}
                        aria-label={`${name}, drag to move it`}
                        onDragStart={(e) => {
                          carry(e, { what: 'mine-f', i: fi });
                          holdUnit(e, def);
                          setNote('');
                        }}
                        onDragEnd={() => setOver(null)}
                      >
                        <UnitPortrait def={def} size={38} animate={false} />
                      </div>
                      <span className="pit-held">{held(fi).map((ii) => itemChip(ii, true))}</span>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  };

  const count = (who: PitSide) =>
    `${d[who].fighters.length} of ${half.fighters} fighters · ${d[who].items.length} of ${half.items} items`;
  // Picks go one, then two each (`pitPick`): after an odd count the side to move has two, but for the last.
  const made = d.you.fighters.length + d.you.items.length + d.them.fighters.length + d.them.items.length;
  const pair = made % 2 === 1 && made < setup.fighters.length + setup.items.length - 1;
  const turn = done
    ? 'The draft is done.'
    : d.turn === 'you'
      ? `Your turn: ${pair ? '2 picks' : '1 pick'}.`
      : 'The pit is picking.';
  const synergies = (who: PitSide) =>
    teamTraits(
      ctx.content,
      d[who].fighters.map((fi) => setup.fighters[fi] as UnitId),
    );
  const mine = traitsMine(d.you.fighters.map((fi) => setup.fighters[fi] as UnitId));

  return (
    <div className="pit-draft">
      <div className="pit-sides">
        <section
          className={`pit-side you ${d.turn === 'you' && !done ? 'turn' : ''}`}
          aria-label="Your side"
          {...dropProps(onSide)}
        >
          <header>
            <h3>Your side</h3>
            <span className="dim small">front row on top</span>
            <span className="dim small">{count('you')}</span>
          </header>
          <div className="pit-board you">
            {grid('you')}
            <div className="pit-syn">
              <TraitChips traits={synergies('you')} label="Your synergies" side="player" />
            </div>
          </div>
          <div className="pit-loose" aria-label="Items to give out">
            {loose.length ? (
              <>
                <span className="small">To give out:</span>
                {loose.map((ii) => itemChip(ii, true))}
              </>
            ) : (
              <span className="dim small">
                {d.you.items.length ? 'Every item is on a fighter.' : 'Your items land here.'}
              </span>
            )}
          </div>
        </section>
        <section
          className={`pit-side them ${d.turn === 'them' && !done ? 'turn' : ''}`}
          aria-label="The pit’s side"
        >
          <header>
            <h3>The pit</h3>
            <span className="dim small">front row on top</span>
            <span className="dim small">{count('them')}</span>
          </header>
          <div className="pit-board them">
            {grid('them')}
            <div className="pit-syn">
              <TraitChips traits={synergies('them')} label="Its synergies" side="enemy" />
            </div>
          </div>
          <div className="pit-loose">
            <span className="dim small">It places its own side and gives items to its strongest.</span>
          </div>
        </section>
      </div>

      <p className="pit-turn" aria-live="polite">
        <b>{turn}</b> {`Your bet: ${bet} gold.`} {note && <span className="warn">{note}</span>}
        {!note && !done && <span className="dim">Drag a card onto your side, or click it.</span>}
        {!note && done && <span className="dim">Drag fighters to move them and items onto fighters.</span>}
      </p>

      <div className="pit-table" aria-label="The table">
        {setup.fighters.map((id, i) => {
          const who = d.you.fighters.includes(i) ? 'you' : d.them.fighters.includes(i) ? 'them' : null;
          if (who) return null;
          const why = blocked('fighter', i);
          const name = db.units[id]?.name ?? id;
          return (
            <RecruitCard
              key={`f${i}`}
              def={id}
              cost={db.units[id]?.cost ?? 0}
              owned={0}
              evolves={false}
              traits={mine(id)}
              sold={false}
              short={false}
              disabled={why !== null}
              index={i}
              onClick={() => pick('fighter', i) && setCells(frozen())}
              label={`${name}. ${why ?? 'Take it, or drag it onto a cell of your half'}`}
              medal={<span className="pit-medal">{why ? '—' : 'Take'}</span>}
              drag={`${DRAG}card-f:${i}`}
            />
          );
        })}
        {setup.items.map((id, i) => {
          if (d.you.items.includes(i) || d.them.items.includes(i)) return null;
          const why = blocked('item', i);
          const it = db.items[id];
          return (
            <Tip key={`i${i}`} content={<ItemTooltip id={id} recipes={false} />}>
              <button
                type="button"
                className="recruit-card pit-item-card"
                style={{ '--i': setup.fighters.length + i } as CSSProperties}
                disabled={why !== null}
                draggable={why === null}
                aria-label={`${it?.name ?? id}. ${why ?? 'Take it, or drag it onto one of your fighters'}`}
                onDragStart={(e) => carry(e, { what: 'card-i', i })}
                onClick={() => pick('item', i)}
              >
                <span className="rc-rarity">Item</span>
                <span className="rc-stage">
                  <ItemIcon id={id} size={64} tip={false} />
                </span>
                <span className="rc-name">{it?.name ?? id}</span>
                <span className="pit-item-line small">{it ? formatMods(it.stats).join(', ') : ''}</span>
                <span className="rc-cost">
                  <span className="pit-medal">{why ? '—' : 'Take'}</span>
                </span>
              </button>
            </Tip>
          );
        })}
      </div>

      <div className="minigame-actions">
        <button
          className="btn"
          disabled={!done}
          title={done ? undefined : 'Finish the draft first'}
          onClick={autoAll}
        >
          Auto place
          {!done && <small> (Finish the draft first)</small>}
        </button>
        <button
          className="btn primary"
          disabled={fightWhy !== null}
          title={fightWhy ?? undefined}
          onClick={() => void dispatch({ type: 'pitFight', ...fightArgs })}
        >
          Fight
          {fightWhy && <small> ({fightWhy})</small>}
        </button>
      </div>
    </div>
  );
}

/** A table card's faction and class, with how many of each your drafted side already holds. */
function traitsMine(side: readonly UnitId[]) {
  const { ctx } = useGame.getState();
  const counts = teamTraits(ctx.content, side);
  return (def: UnitId): RecruitTrait[] => {
    const d = ctx.content.db.units[def];
    if (!d) return [];
    return traitsOf(d).map((id) => {
      const count = counts.find((t) => t.trait === id)?.count ?? 0;
      const ths = ctx.content.db.traits[id]?.thresholds ?? [];
      const next = ths.find((th) => th.count > count)?.count ?? ths[ths.length - 1]?.count ?? count;
      const root = (u: UnitId): UnitId => ctx.content.lineRoot.get(u) ?? u;
      return { id, count, next, adds: !side.some((u) => root(u) === root(def)) };
    });
  };
}
