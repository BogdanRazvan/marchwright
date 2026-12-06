import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { testingSaves } from './src/tools/testingSaves';

export default defineConfig({
  plugins: [react(), testingSaves()],
});
