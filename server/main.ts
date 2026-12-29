/// <reference types="node" />
/** Starts the game server for the home network: `npm run server`. */
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import { startServer } from './app';

const port = Number(process.env.PORT) || 8080;
const root = process.cwd();

startServer({ port, distDir: resolve(root, 'dist'), dataDir: resolve(root, 'server-data') }).then(
  (server) => {
    const addresses = Object.values(networkInterfaces())
      .flat()
      .filter((a) => a && a.family === 'IPv4' && !a.internal)
      .map((a) => `  http://${a!.address}:${server.port}`);
    console.log(`Arena Dodge server running on port ${server.port}.`);
    console.log(`On this PC:  http://localhost:${server.port}`);
    if (addresses.length) console.log(`On your home network:\n${addresses.join('\n')}`);
    console.log('If other devices cannot connect, allow Node.js through Windows Firewall for private networks.');
    const stop = () => server.close().then(() => process.exit(0));
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
  },
  (err: NodeJS.ErrnoException) => {
    console.error(err.code === 'EADDRINUSE' ? `Port ${port} is already in use. Set PORT to use another.` : err);
    process.exit(1);
  },
);
