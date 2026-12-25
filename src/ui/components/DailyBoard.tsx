import { useEffect, useState } from 'react';
import { getPlatform } from '../../platform';
import { tableOf, type BoardRow, type BoardRows } from '../../platform/board';
import type { DayScore } from '../dailyScores';

function Rows({ rows }: { rows: readonly BoardRow[] }) {
  return (
    <ol className="board-rows">
      {rows.map((r, i) => (
        <li key={i} className={r.me ? 'me' : undefined}>
          <span>{r.rank}</span>
          <span className="board-name">{r.name ?? 'Unknown player'}</span>
          <b>{r.score}</b>
        </li>
      ))}
    </ol>
  );
}

/** The day's table on Steam (spec 0165), read when it opens and again once your score is there. */
export function DailyBoard({ day, mine }: { day: string; mine: DayScore | undefined }) {
  const { version: now, board } = getPlatform();
  const sent = mine?.sent;
  // The version you were ranked on, also after an update.
  const version = (sent === 'pending' || sent === 'posted' ? mine?.version : undefined) ?? now;
  const table = version === null ? null : tableOf(day, version);
  const [rows, setRows] = useState<BoardRows | 'offline' | null>(table === null ? 'offline' : null);
  useEffect(() => {
    if (table === null) return;
    let open = true;
    void board.read(table).then((r) => {
      if (open) setRows(r);
    });
    return () => {
      open = false;
    };
  }, [board, table, sent]);

  return (
    <section className="daily-board" aria-label="Steam table" aria-live="polite">
      <h3>Top 10 {version !== null && <small>version {version}</small>}</h3>
      {sent === 'unranked' && <p>The game was updated during this run, so it isn&apos;t ranked.</p>}
      {rows === null ? (
        <p>Reading the table…</p>
      ) : rows === 'offline' ? (
        <p>
          Steam isn&apos;t connected.
          {version !== null && sent !== 'posted' && sent !== 'unranked' && ' Your score will be sent later.'}
        </p>
      ) : rows.top.length === 0 ? (
        <p>No scores yet today.</p>
      ) : (
        <>
          <Rows rows={rows.top} />
          {rows.mine && !rows.top.some((r) => r.me) && (
            <>
              <h3>You</h3>
              <Rows rows={[rows.mine]} />
            </>
          )}
          {rows.friends.length > 0 && (
            <>
              <h3>Friends</h3>
              <Rows rows={rows.friends} />
            </>
          )}
        </>
      )}
    </section>
  );
}
