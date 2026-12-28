import { useState } from 'react';
import { boardUnits, describe, diceAt, godsFee } from '../../core';
import { assetUrl } from '../../assets/manifest';
import { useGame } from '../store';
import { MarkedText } from './SkillText';
import { Tip } from './Tip';

/**
 * What the gods want or give before a fight (spec 0173): Aurex's fee, and Pip's blessings, which you pick
 * yourself once he has enough chosen units on the board.
 */
export function GodNotice() {
  const { ctx, run, dispatch } = useGame();
  // While picking: the faces chosen so far.
  const [picks, setPicks] = useState<readonly number[] | null>(null);
  if (!run || run.phase.kind !== 'prepare') return null;
  const fee = godsFee(ctx, boardUnits(run));
  const dice = diceAt(ctx, run, run.phase.node);
  const faces = ctx.config.gods.dice;
  const text = (i: number): string => {
    const d = faces[i];
    return d ? describe(d.text, d, 'triggers', { level: 1, ailments: ctx.config.ailments }) : '';
  };
  const on = picks ?? dice?.faces ?? [];
  const toggle = (i: number): void => {
    if (!dice?.choose) return;
    const next = on.includes(i) ? on.filter((f) => f !== i) : [...on, i].slice(-dice.choose);
    if (next.length === dice.choose) {
      dispatch({ type: 'pickDice', faces: next });
      setPicks(null);
    } else setPicks(next);
  };
  if (fee === 0 && !dice) return null;
  return (
    <div className="god-notice">
      {fee > 0 && (
        <span className={`fe-chip god-chip ${run.gold < fee ? 'short' : ''}`}>
          <img src={assetUrl('trait', 'aurex')} width={20} height={20} alt="" />
          {run.gold < fee ? (
            `Aurex wants ${fee} gold and you have ${run.gold}: those he is not paid for fight without him`
          ) : (
            <>
              Aurex takes <b className="loss">{fee} gold</b> when the fight starts
            </>
          )}
        </span>
      )}
      {dice && (
        <span
          className="fe-chip god-chip god-dice"
          role="group"
          aria-label={dice.choose ? `Pip: pick ${dice.choose} blessings` : 'Pip rolled'}
        >
          <img src={assetUrl('trait', 'pip')} width={20} height={20} alt="" />
          {dice.choose ? `Pick ${dice.choose}:` : 'Pip rolled'}
          {faces.map((d, i) => {
            if (!dice.choose && !on.includes(i)) return null;
            return (
              <Tip key={d.id} content={<MarkedText line={text(i)} />}>
                {dice.choose ? (
                  <button
                    type="button"
                    className={`god-die ${on.includes(i) ? 'on' : ''}`}
                    aria-pressed={on.includes(i)}
                    onClick={() => toggle(i)}
                  >
                    {d.name}
                  </button>
                ) : (
                  <b className="god-die on">{d.name}</b>
                )}
              </Tip>
            );
          })}
        </span>
      )}
    </div>
  );
}
