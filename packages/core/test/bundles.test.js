import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const cjs = require('../dist/nomencode.cjs');

test('cjs bundle exports the renderer', () => {
  assert.equal(cjs.render('{b}x{/b}'), '<p><strong>x</strong></p>');
  assert.equal(cjs.languageVersion, '3.0');
  assert.equal(
    cjs.render('{url:https://example.com|link}', { html: false }),
    '<p><a href="https://example.com" rel="noopener">link</a></p>',
  );
});

test('iife bundle exposes a browser global', () => {
  const code = readFileSync(new URL('../dist/nomencode.js', import.meta.url), 'utf8');
  const context = { TextEncoder, console };
  vm.createContext(context);
  vm.runInContext(code, context);

  assert.equal(context.NomenCode.render('{b}x{/b}'), '<p><strong>x</strong></p>');
  assert.equal(context.NomenCode.render('<b>x</b>', { html: false }), '<p>&lt;b&gt;x&lt;/b&gt;</p>');
  assert.equal(
    context.NomenCode.render('{url:https://example.com|link}', { html: false }),
    '<p><a href="https://example.com" rel="noopener">link</a></p>',
  );
});
