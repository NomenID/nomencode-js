import { mkdir } from 'node:fs/promises';
import { build } from 'esbuild';

const target = ['es2020'];

await Promise.all([
  mkdir('packages/core/dist', { recursive: true }),
  mkdir('packages/react/dist', { recursive: true }),
  mkdir('packages/editor/dist', { recursive: true }),
]);

await Promise.all([
  build({
    entryPoints: ['packages/core/src/index.js'],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target,
    outfile: 'packages/core/dist/nomencode.mjs',
  }),
  build({
    entryPoints: ['packages/core/src/index.js'],
    bundle: true,
    format: 'cjs',
    platform: 'neutral',
    target,
    outfile: 'packages/core/dist/nomencode.cjs',
  }),
  build({
    entryPoints: ['packages/core/src/index.js'],
    bundle: true,
    format: 'iife',
    globalName: 'NomenCode',
    platform: 'browser',
    target,
    outfile: 'packages/core/dist/nomencode.js',
  }),
  build({
    entryPoints: ['packages/core/src/index.js'],
    bundle: true,
    format: 'iife',
    globalName: 'NomenCode',
    platform: 'browser',
    target,
    minify: true,
    outfile: 'packages/core/dist/nomencode.min.js',
  }),
  build({
    entryPoints: ['packages/react/src/index.js'],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target,
    external: ['react', 'nomencode'],
    outfile: 'packages/react/dist/nomencode-react.mjs',
  }),
  build({
    entryPoints: ['packages/react/src/index.js'],
    bundle: true,
    format: 'cjs',
    platform: 'neutral',
    target,
    external: ['react', 'nomencode'],
    outfile: 'packages/react/dist/nomencode-react.cjs',
  }),
]);

await Promise.all([
  build({
    entryPoints: ['packages/editor/src/index.js'],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target,
    outfile: 'packages/editor/dist/nomencode-editor.mjs',
  }),
  build({
    entryPoints: ['packages/editor/src/index.js'],
    bundle: true,
    format: 'cjs',
    platform: 'neutral',
    target,
    outfile: 'packages/editor/dist/nomencode-editor.cjs',
  }),
  build({
    entryPoints: ['packages/editor/src/index.js'],
    bundle: true,
    format: 'iife',
    globalName: 'NomenCodeEditor',
    platform: 'browser',
    target,
    outfile: 'packages/editor/dist/nomencode-editor.js',
  }),
  build({
    entryPoints: ['packages/editor/src/index.js'],
    bundle: true,
    format: 'iife',
    globalName: 'NomenCodeEditor',
    platform: 'browser',
    target,
    minify: true,
    outfile: 'packages/editor/dist/nomencode-editor.min.js',
  }),
  build({
    entryPoints: ['packages/editor/src/style.css'],
    bundle: true,
    outfile: 'packages/editor/dist/nomencode-editor.css',
  })
]);
