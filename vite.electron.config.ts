import { existsSync } from 'node:fs';
import { defineConfig } from 'vite';

/** Ours comes from the build (spec 0165); without it the build is for development, on Valve's public test app. */
const release = process.env['STEAM_APP_ID'];
const appId = Number(release ?? 480);
if (!Number.isSafeInteger(appId) || appId <= 0) throw new Error('STEAM_APP_ID is not a number');

const library = process.platform === 'win32' ? 'win64/steam_api64.dll' : 'linux64/libsteam_api.so';
if (release !== undefined && !existsSync(`vendor/steam/redistributable_bin/${library}`))
  throw new Error(
    `a build for Steam needs vendor/steam/redistributable_bin/${library} from the Steamworks SDK`,
  );

/** The desktop shell (spec 0165): main and the preload, as the CommonJS files Electron loads. */
export default defineConfig({
  publicDir: false,
  define: { __STEAM_APP_ID__: String(appId) },
  build: {
    ssr: true,
    outDir: 'dist-electron',
    target: 'node24',
    rolldownOptions: {
      input: { main: 'electron/main.ts', preload: 'electron/preload.ts' },
      external: ['electron', 'steamworks-ffi-node'],
      output: { format: 'cjs', entryFileNames: '[name].cjs' },
    },
  },
});
