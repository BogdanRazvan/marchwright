import { defineConfig } from 'vite';

/** The desktop shell (spec 0165): main and the preload, as the CommonJS files Electron loads. */
export default defineConfig({
  publicDir: false,
  build: {
    ssr: true,
    outDir: 'dist-electron',
    target: 'node24',
    rolldownOptions: {
      input: { main: 'electron/main.ts', preload: 'electron/preload.ts' },
      external: ['electron'],
      output: { format: 'cjs', entryFileNames: '[name].cjs' },
    },
  },
});
