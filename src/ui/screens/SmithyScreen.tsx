import { askedAt, type EventChoice } from '../../core';
import { ChoiceHand } from '../components/ChoiceHand';
import { ItemFacts } from '../components/info';
import { MapDialog } from '../components/MapDialog';
import { useGame } from '../store';

/**
 * The smithy (spec 0172): the smith asks for one of your items and lays out three, one tier higher. Taking one is
 * the trade; it needs no gold, and walking away costs nothing.
 */
export function SmithyScreen() {
  const { ctx, run, dispatch } = useGame();
  if (!run || run.phase.kind !== 'smithy') return null;
  const { ask, offers } = run.phase;
  const at = ask && askedAt(run, ask);
  const leave = (): void => {
    dispatch({ type: 'leaveNode' });
  };
  if (!ask || !at)
    return (
      <MapDialog
        title="Smithy"
        lede={
          ask
            ? 'The item the smith asked for is gone, and the trade with it.'
            : 'The smith can only better an item you own, below Legendary and not a relic. You carry none.'
        }
        className="treasure-dialog"
      >
        <button className="btn primary" onClick={leave}>
          Leave the smithy
        </button>
      </MapDialog>
    );
  const holder = at.kind === 'unit' ? run.units.find((u) => u.uid === at.uid) : undefined;
  const carrier = holder && (ctx.content.db.units[holder.def]?.name ?? holder.def);
  // The card's "You get" is the item in full, its "You pay" the item given up.
  const choices = offers.map((id): EventChoice => ({
    label: '',
    result: '',
    outcomes: [{ kind: 'replaceItem', take: ask.id, give: [id] }],
    reward: { item: id },
  }));
  return (
    <MapDialog
      title="Smithy"
      lede="The smith wants one of your items, and will give a better one for it. Pick which."
      className="treasure-dialog"
    >
      <section className="plate smith-ask" aria-label="What the smith asks for">
        <span className="inn-k">He asks for your</span>
        <ItemFacts id={ask.id} />
        <span className="smith-holder">{carrier ? `Carried by ${carrier}` : 'On your item bench'}</span>
      </section>
      <ChoiceHand
        choices={choices}
        blocked={() => null}
        onPlay={(index) => dispatch({ type: 'smithyTrade', index })}
        canLeave
        onWalkAway={leave}
      />
    </MapDialog>
  );
}
