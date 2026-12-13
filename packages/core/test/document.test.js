import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDocument, sourceFromItems } from '../src/document.js';

const source = [
  ':: Code',
  '',
  'Text with {b}bold{/b}.',
  '',
  '::table',
  '| a | b |',
  '| --- | ---: |',
  '| 1 | 2 |',
  '::end',
  '',
  '::* one',
  '::* two',
  '',
  '::> quoted',
  '',
  '::code php',
  'echo 1;',
  '::end',
  '',
].join('\n');

test('items cover the source and keep exact ranges', () => {
  const { items } = parseDocument(source);
  assert.equal(sourceFromItems(items), source);
  for (const item of items) {
    assert.equal(source.slice(item.start, item.end), item.raw);
  }
});

test('block types and derived fields', () => {
  const { items } = parseDocument(source);
  const blocks = items.filter((item) => item.type !== 'blank');
  assert.deepEqual(blocks.map((item) => item.type), [
    'heading', 'paragraph', 'table', 'list', 'quote', 'code',
  ]);
  assert.equal(blocks[0].level, 2);
  assert.equal(blocks[0].text, 'Code');
  assert.equal(blocks[1].body, 'Text with {b}bold{/b}.');
  assert.equal(blocks[2].body, '| a | b |\n| --- | ---: |\n| 1 | 2 |');
  assert.deepEqual(blocks[3].entries, [
    { depth: 1, ordered: false, text: 'one' },
    { depth: 1, ordered: false, text: 'two' },
  ]);
  assert.equal(blocks[5].lang, 'php');
  assert.equal(blocks[5].body, 'echo 1;');
});

test('directives and raw html blocks', () => {
  const { items } = parseDocument('@redirect|target=/w/x\n\n<pre>a\n\nb</pre>\n\ntail\n');
  const blocks = items.filter((item) => item.type !== 'blank');
  assert.equal(blocks[0].type, 'directive');
  assert.equal(blocks[0].name, 'redirect');
  assert.equal(blocks[1].type, 'rawhtml');
  assert.equal(blocks[1].raw, '<pre>a\n\nb</pre>\n');
  assert.equal(blocks[2].type, 'paragraph');
});

test('paragraphs stop at block starts', () => {
  const { items } = parseDocument('lead\n:: Heading\n::* item\n');
  const blocks = items.filter((item) => item.type !== 'blank');
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].type, 'paragraph');
  assert.equal(blocks[0].body, 'lead');
});
