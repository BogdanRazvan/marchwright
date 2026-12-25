/**
 * Run history (spec 0043): past runs, newest first, each with its fights. Export saves a run as a file
 * (every fight replays from it exactly).
 */
import { useState } from 'react';
import {
  clearHistory,
  exportRun,
  listRuns,
  type HistoryBattle,
  type HistoryEnd,
  type HistoryRun,
} from '../history';
import { warlordDef } from '../../core';
import { dayName } from '../dailyScores';
import { useWindowFrame } from '../Stage';
import { useGame } from '../store';

const OUTCOME: Record<NonNullable<HistoryRun['outcome']> | 'open', string> = {
  victory: 'Victory',
  defeat: 'Defeat',
  abandoned: 'Abandoned',
  open: 'In progress',
};

function when(ms: number): string {
  return new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function endText(e: HistoryEnd): string {
  switch (e.kind) {
    case 'battle':
      return `Lost the last of your health in a fight on floor ${e.floor}.`;
    case 'boss':
      return 'Lost to the boss.';
    case 'event':
      return `Lost the last of your health to an event on floor ${e.floor}: ${e.title}, "${e.choice}".`;
    case 'abandoned':
      return 'Abandoned from the menu.';
  }
}

function Battle({ b }: { b: HistoryBattle }) {
  const { ctx } = useGame();
  const name = (id: string): string => ctx.content.db.units[id]?.name ?? id;
  return (
    <li className={`hist-battle ${b.won ? 'won' : 'lost'}`}>
      <span className="hist-floor">
        Floor {b.floor} {b.node !== 'battle' ? <em>{b.node}</em> : null}
      </span>
      <span className="hist-result">
        {b.won ? 'Won' : 'Lost'}
        {!b.won && b.healthLost ? <span className="dim"> −{b.healthLost} health</span> : null}
      </span>
      <span className="hist-teams">
        <span>{b.input.player.map((u) => name(u.def)).join(', ')}</span>
        <span className="dim"> vs </span>
        <span>{b.input.enemy.map((u) => name(u.def)).join(', ')}</span>
      </span>
    </li>
  );
}

export function HistoryScreen() {
  const { ctx, run, setOverlay } = useGame();
  const leader = (id: string | undefined): string => {
    const w = id === undefined ? undefined : warlordDef(ctx.config, id);
    return w ? `${w.name} · ` : '';
  };
  const frame = useWindowFrame();
  const [runs, setRuns] = useState(listRuns);
  const [open, setOpen] = useState<string | null>(runs[0]?.id ?? null);
  const back = (): void => setOverlay(run ? 'menu' : null);
  return (
    <div className="menu-backdrop" style={frame} role="presentation" onClick={back}>
      <section
        className="settings history plate"
        role="dialog"
        aria-labelledby="history-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="set-head">
          <h2 id="history-title" className="menu-title">
            Run history
          </h2>
          <button className="btn" onClick={back}>
            Back
          </button>
        </header>
        {runs.length === 0 && <p className="dim">No runs recorded yet. Every new run is kept here.</p>}
        <ul className="hist-runs">
          {runs.map((r) => {
            const won = r.battles.filter((b) => b.won).length;
            const last = r.battles[r.battles.length - 1];
            return (
              <li key={r.id} className="hist-run">
                <button
                  className={`hist-head ${r.outcome ?? 'open'}`}
                  aria-expanded={open === r.id}
                  onClick={() => setOpen(open === r.id ? null : r.id)}
                >
                  <b>{OUTCOME[r.outcome ?? 'open']}</b>
                  <span>{when(r.startedAt)}</span>
                  <span className="dim">
                    {last ? `floor ${last.floor}` : 'no fights'} · {won} won, {r.battles.length - won} lost
                  </span>
                  <span className="dim">
                    {leader(r.warlord)}
                    {r.daily ? `daily of ${dayName(r.daily)}` : `trial ${r.trial ?? 0} · seed ${r.seed}`}
                  </span>
                </button>
                {open === r.id && (
                  <div className="hist-body">
                    {r.partial && (
                      <p className="dim small">
                        Started before the history existed: earlier fights are missing.
                      </p>
                    )}
                    {r.endCause && <p className="hist-end">{endText(r.endCause)}</p>}
                    <ol className="hist-battles">
                      {r.battles.map((b, i) => (
                        <Battle key={i} b={b} />
                      ))}
                    </ol>
                    {(r.events?.length ?? 0) > 0 && (
                      <>
                        <h4 className="hist-sub">Events</h4>
                        <ul className="hist-events">
                          {r.events?.map((e, i) => (
                            <li key={i}>
                              <span className="hist-floor">Floor {e.floor}</span> {e.title}:{' '}
                              <em>{e.choice}</em>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    <button className="btn" onClick={() => exportRun(r, Date.now())}>
                      Export this run
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {runs.length > 0 && (
          <footer className="set-foot">
            <button
              className="btn"
              onClick={() => {
                clearHistory();
                setRuns([]);
              }}
            >
              Clear history
            </button>
          </footer>
        )}
      </section>
    </div>
  );
}
