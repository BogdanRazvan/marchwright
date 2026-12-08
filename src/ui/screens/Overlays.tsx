import { useState } from 'react';
import type { ItemId } from '../../core';
import { BoardEditor } from '../components/BoardEditor';
import { ItemIcon, ItemTooltip } from '../components/info';
import { WarbandNotes } from '../components/WarbandNotes';
import { useGame } from '../store';

export function WarbandOverlay() {
  const { setOverlay } = useGame();
  return (
    <div className="overlay warband-overlay">
      <div className="screen-head">
        <h2>Warband</h2>
        <span className="head-note">
          Arrange your board, equip and combine items, or sell units between battles.
        </span>
        <div className="spacer" />
        <button className="btn primary" onClick={() => setOverlay(null)}>
          Back to map
        </button>
      </div>
      <WarbandNotes />
      <BoardEditor />
    </div>
  );
}

/** Full component grid with every result, plus higher-tier recipes as a list (no tier cap). */
export function RecipeBook() {
  const { ctx, setOverlay } = useGame();
  const comps = Object.values(ctx.content.db.items)
    .filter((i) => i.tier === 1)
    .map((i) => i.id);
  const [focus, setFocus] = useState<ItemId | null>(null);
  const higher = ctx.content.db.recipes.filter((r) =>
    r.inputs.some((i) => (ctx.content.db.items[i]?.tier ?? 1) > 1),
  );
  const result = (a: ItemId, b: ItemId): ItemId | undefined =>
    ctx.content.recipeByPair.get(a < b ? `${a}+${b}` : `${b}+${a}`);
  return (
    <div className="overlay recipe-overlay">
      <div className="screen-head">
        <h2>Recipe book</h2>
        <span className="head-note">
          Every pair of components makes a combined item. Click any item to see its chain.
        </span>
        <div className="spacer" />
        <button className="btn primary" onClick={() => setOverlay(null)}>
          Close
        </button>
      </div>
      <div className="recipe-layout">
        <table className="recipe-grid">
          <thead>
            <tr>
              <th />
              {comps.map((c) => (
                <th key={c} className={focus === c ? 'hl' : ''} onClick={() => setFocus(c)}>
                  <ItemIcon id={c} size={48} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {comps.map((a) => (
              <tr key={a}>
                <th className={focus === a ? 'hl' : ''} onClick={() => setFocus(a)}>
                  <ItemIcon id={a} size={48} />
                </th>
                {comps.map((b) => {
                  const out = result(a, b);
                  return (
                    <td
                      key={b}
                      className={`${out ? 'has' : ''} ${focus && (focus === a || focus === b || focus === out) ? 'hl' : ''}`}
                      onClick={() => out && setFocus(out)}
                    >
                      {out && (
                        <>
                          <ItemIcon id={out} size={52} />
                          <div className="rg-name">{ctx.content.db.items[out]?.name}</div>
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="recipe-detail plate">
          {focus ? <ItemTooltip id={focus} /> : <div className="dim">Select an item.</div>}
          {higher.length > 0 && (
            <div>
              <div className="panel-title">Advanced recipes</div>
              {higher.map((r) => (
                <div key={r.output} className="adv-line">
                  {r.inputs.map((id, k) => (
                    <span key={k}>
                      {k > 0 && <span className="op">+</span>} <ItemIcon id={id} size={30} />{' '}
                    </span>
                  ))}
                  <span className="op">=</span> <ItemIcon id={r.output} size={36} />
                  <span>{ctx.content.db.items[r.output]?.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
