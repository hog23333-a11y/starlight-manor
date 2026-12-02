import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('dist-electron');
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: [path.resolve('electron/main.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  outfile: path.join(outDir, 'main.mjs'),
  external: ['electron', 'node-llama-cpp'],
  sourcemap: false,
  logLevel: 'info'
});

await esbuild.build({
  entryPoints: [path.resolve('electron/preload.ts')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  outfile: path.join(outDir, 'preload.cjs'),
  external: ['electron'],
  sourcemap: false,
  logLevel: 'info'
});

console.log('[build-electron] Built dist-electron/main.mjs and dist-electron/preload.cjs');
