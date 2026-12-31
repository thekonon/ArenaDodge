// Checks the rooms in the `world` folder and lists every mistake: npm run check:world
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
try {
  const { theWorld, worldMistakes } = await vite.ssrLoadModule('/src/adventure/theWorld.ts');
  const mistakes = worldMistakes();
  if (mistakes.length === 0) {
    const { rooms } = theWorld();
    console.log(`The world is fine: ${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'} (${rooms.map((r) => r.id).join(', ')}).`);
  } else {
    console.log(`The world has ${mistakes.length} ${mistakes.length === 1 ? 'mistake' : 'mistakes'}:`);
    for (const m of mistakes) console.log(`  - ${m}`);
    process.exitCode = 1;
  }
} finally {
  await vite.close();
}
