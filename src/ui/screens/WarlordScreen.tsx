/**
 * Who leads the march (spec 0163): three warlords from the run's seed, shown between New run and the first
 * board, after a first card for marching without one. The saved run, if any, is only replaced once the player has chosen.
 */
import { warlordDef, warlordOffers, warlordText } from '../../core';
import { WarlordBanner } from '../components/WarlordBanner';
import { useWindowFrame } from '../Stage';
import { useGame } from '../store';

export function WarlordScreen() {
  const { ctx, muster, pickWarlord, toTitle } = useGame();
  const frame = useWindowFrame();
  if (!muster) return null;
  return (
    <div className="warlord-screen" style={frame}>
      <h1>Who leads the march?</h1>
      <p className="warlord-lede">
        Each warlord bends one rule for you and one against you, until the run ends.
        {muster.trial > 0 && ` You march at Trial ${muster.trial}.`}
      </p>
      <div className="warlord-hand">
        <button type="button" className="warlord-card plate" autoFocus onClick={() => pickWarlord(null)}>
          <WarlordBanner id="nobody" size={148} />
          <span className="warlord-name">No Warlord</span>
          <em className="warlord-line">Nobody leads. Everybody marches.</em>
          <span className="warlord-plain">A normal run: no bonus and no price.</span>
        </button>
        {warlordOffers(ctx, muster.seed).map((id) => {
          const w = warlordDef(ctx.config, id);
          if (!w) return null;
          const { boon, price } = warlordText(ctx, id, muster.trial);
          return (
            <button key={id} type="button" className="warlord-card plate" onClick={() => pickWarlord(id)}>
              <WarlordBanner id={id} size={148} />
              <span className="warlord-name">{w.name}</span>
              <em className="warlord-line">{w.line}</em>
              <span className="warlord-boon">{boon}</span>
              <span className="warlord-price">{price}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="btn" onClick={toTitle}>
        Back
      </button>
    </div>
  );
}
