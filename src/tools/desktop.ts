/**
 * The game in its desktop window (spec 0165).
 *
 *   npm run desktop              the dev server inside Electron
 *   npm run desktop -- --built   the production build, from app://game/ as players get it
 *
 * Other options go to the game, like `--no-steam`.
 */
import { spawn } from 'node:child_process';
import { build, createServer } from 'vite';

const built = process.argv.includes('--built');
const forGame = process.argv.slice(2).filter((a) => a !== '--built');
await build({ configFile: 'vite.electron.config.ts', logLevel: 'warn' });

const env = { ...process.env };
delete env['MARCHWRIGHT_DEV_URL'];
const server = built ? null : await createServer();
if (server) {
  await server.listen();
  const url = server.resolvedUrls?.local[0];
  if (url === undefined) throw new Error('the dev server has no address');
  env['MARCHWRIGHT_DEV_URL'] = url;
} else await build({ logLevel: 'warn' });

const shell = spawn(process.execPath, ['node_modules/electron/cli.js', '.', ...forGame], {
  stdio: 'inherit',
  env,
});
shell.on('exit', (code) => {
  void Promise.resolve(server?.close()).then(() => process.exit(code ?? 0));
});
