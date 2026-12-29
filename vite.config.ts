import { defineConfig } from 'vitest/config';

export default defineConfig({
  server: {
    // Group play while developing: `npm run dev` passes the game's WebSocket on to `npm run server`.
    // The account API goes there too.
    proxy: { '/ws': { target: 'ws://localhost:8080', ws: true }, '/api': { target: 'http://localhost:8080' } },
  },
  test: {
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
    environment: 'node',
  },
});
