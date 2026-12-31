/// <reference types="node" />
/**
 * Starts the game server for the home network: `npm run server`. Settings (environment variables):
 * - PORT: another port than 8080.
 * - SIMULATED_PING_MS: a test aid, e.g. 100 to play as if the server were 100 ms away.
 */
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { startServer } from './app';
import { COMMAND_HELP, runCommand } from './commands';

const port = Number(process.env.PORT) || 8080;
const root = process.cwd();
const simulatedPingMs = Number(process.env.SIMULATED_PING_MS) || 0;

startServer({ port, distDir: resolve(root, 'dist'), dataDir: resolve(root, 'server-data'), simulatedPingMs }).then(
  (server) => {
    const addresses = Object.values(networkInterfaces())
      .flat()
      .filter((a) => a && a.family === 'IPv4' && !a.internal)
      .map((a) => `  http://${a!.address}:${server.port}`);
    console.log(`Arena Dodge server running on port ${server.port}.`);
    console.log(`On this PC:  http://localhost:${server.port}`);
    if (addresses.length) console.log(`On your home network:\n${addresses.join('\n')}`);
    console.log('If other devices cannot connect, allow Node.js through Windows Firewall for private networks.');
    console.log(COMMAND_HELP);
    // The host types commands here; the server keeps running whatever they type.
    const input = createInterface({ input: process.stdin });
    input.on('line', (line) => {
      runCommand(line, server.accounts, server.groups()).then(
        (out) => out && console.log(out),
        (err) => console.error('That command failed:', err),
      );
    });
    const stop = () => server.close().then(() => process.exit(0));
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
  },
  (err: NodeJS.ErrnoException) => {
    console.error(err.code === 'EADDRINUSE' ? `Port ${port} is already in use. Set PORT to use another.` : err);
    process.exit(1);
  },
);
