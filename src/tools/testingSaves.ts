/**
 * Dev server endpoints for the testing area (spec 0078): the page can't write into the repo, so `npm run
 * dev` serves these. Fixed files under docs/playtest only; nothing here runs in a built game.
 *
 * GET/PUT /__testing/model        docs/playtest/match-model.json (the match model)
 * GET/PUT /__testing/bank         docs/playtest/even-matches.json (proven close matches)
 * POST    /__testing/fight-stats  appends a Markdown entry to docs/playtest/fight-stats.md
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

const FILES: Record<string, string> = {
  '/__testing/model': 'docs/playtest/match-model.json',
  '/__testing/bank': 'docs/playtest/even-matches.json',
};
const STATS = 'docs/playtest/fight-stats.md';
const STATS_HEAD = `# Testing area fight stats

Batches saved with the testing area's Save fight stats button (spec 0078), newest last. Raw data for
rebalancing: read it with the \`sim\`, \`stars\`, \`comps\` and \`factions\` tools, not instead of them.
Each entry lists both line-ups (cells are x,y; rows 0-3 enemy, 4-7 yours), the win rate and per unit
means over the batch.
`;
const LIMIT = 2_000_000;

function body(req: IncomingMessage): Promise<string> {
  return new Promise((done, fail) => {
    let text = '';
    req.on('data', (c: Buffer) => {
      text += c.toString('utf8');
      if (text.length > LIMIT) {
        fail(new Error('too large'));
        req.destroy();
      }
    });
    req.on('end', () => done(text));
    req.on('error', fail);
  });
}

function send(res: ServerResponse, status: number, text: string, type = 'text/plain'): void {
  res.statusCode = status;
  res.setHeader('Content-Type', type);
  res.end(text);
}

export function testingSaves(): Plugin {
  return {
    name: 'marchwright-testing-saves',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0] ?? '';
        if (!url.startsWith('/__testing/')) return next();
        void (async () => {
          try {
            const file = FILES[url];
            if (file && req.method === 'GET')
              return send(
                res,
                200,
                existsSync(file) ? readFileSync(file, 'utf8') : 'null',
                'application/json',
              );
            if (file && req.method === 'PUT') {
              const text = await body(req);
              JSON.parse(text);
              writeFileSync(file, text.endsWith('\n') ? text : `${text}\n`);
              return send(res, 200, 'saved');
            }
            if (url === '/__testing/fight-stats' && req.method === 'POST') {
              const text = await body(req);
              if (!existsSync(STATS)) writeFileSync(STATS, STATS_HEAD);
              appendFileSync(STATS, `\n${text.trim()}\n`);
              return send(res, 200, STATS);
            }
            send(res, 404, 'not found');
          } catch (e) {
            send(res, 400, String(e));
          }
        })();
      });
    },
  };
}
