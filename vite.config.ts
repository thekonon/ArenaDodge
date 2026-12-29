import { defineConfig } from 'vitest/config';

export default defineConfig({
  server: {
    // Group play while developing: `npm run dev` passes the game's WebSocket on to `npm run server`.
    proxy: { '/ws': { target: 'ws://localhost:8080', ws: true } },
  },
  test: {
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
    environment: 'node',
  },
});
