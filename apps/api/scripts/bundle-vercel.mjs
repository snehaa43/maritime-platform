import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const apiRoot = resolve(scriptDir, '..');
const entry = resolve(apiRoot, 'dist/main.js');
const out = resolve(apiRoot, 'dist/vercel.cjs');

if (!existsSync(entry)) {
  throw new Error(`API bundle entry not found: ${entry}. Run "nest build" first.`);
}

await build({
  entryPoints: [entry],
  outfile: out,
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  keepNames: true,
  logLevel: 'warning',
  external: [
    'argon2',
    '@nestjs/microservices',
    '@nestjs/microservices/microservices-module',
    '@nestjs/websockets',
    '@nestjs/websockets/socket-module',
    'class-transformer/storage',
  ],
});

console.log(`Created ${out}`);
