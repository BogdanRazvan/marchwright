import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // The sprite and map tests take 2 seconds alone and more than the default 5 on a busy machine.
    testTimeout: 30_000,
  },
});
