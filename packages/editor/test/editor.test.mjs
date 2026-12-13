import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { parseInline, nodesToDom, domToSource } from '../src/inline.js';
import { renderBlock, serializeBlock } from '../src/blocks.js';
import { parseDocument } from 'nomencode';

const { document } = parseHTML('<!doctype html><html><body></body></html>');

function roundtrip(source) {
  const root = document.createElement('div');
  root.appendChild(nodesToDom(parseInline(source), document));
  return domToSource(root);
}

test('inline round-trip keeps native tags', () => {
  assert.equal(roundtrip('A {b}bold{/b} line.'), 'A {b}bold{/b} line.');
  assert.equal(roundtrip('{i}it{/i} {u}u{/u} {s}s{/s} {code}a|b{/code}'), '{i}it{/i} {u}u{/u} {s}s{/s} {code}a|b{/code}');
  assert.equal(roundtrip('{sub}x{/sub}{sup}2{/sup}{mark}m{/mark}'), '{sub}x{/sub}{sup}2{/sup}{mark}m{/mark}');
});

test('links, urls and images', () => {
  assert.equal(roundtrip('{link:/w/foo|Foo}'), '{link:/w/foo|Foo}');
  assert.equal(roundtrip('{link:/w/foo}'), '{link:/w/foo}');
  assert.equal(roundtrip('{url:https://example.com|Example}'), '{url:https://example.com|Example}');
  assert.equal(roundtrip('{img:/pic.png|Alt}'), '{img:/pic.png|Alt}');
});

test('text escapes punctuation the parser would read as syntax', () => {
  assert.equal(roundtrip('brace \\{ and arrow \\< and pipe \\|'), 'brace \\{ and arrow \\< and pipe \\|');
  assert.equal(roundtrip('a {b}bold{/b} {literal}'), 'a {b}bold{/b} {literal}');
});

test('unknown constructs stay atoms', () => {
  assert.equal(roundtrip('{{Template|a}}'), '{{Template|a}}');
  assert.equal(roundtrip('{plugin-tag}body{/plugin-tag}'), '{plugin-tag}body{/plugin-tag}');
});

test('inline html is kept when allowed', () => {
  assert.equal(roundtrip('<kbd class="k">Ctrl</kbd>'), '<kbd class="k">Ctrl</kbd>');
  assert.equal(roundtrip('<b>raw</b>'), '{b}raw{/b}');
  assert.equal(roundtrip('<script>alert(1)</script>'), '\\<script>alert(1)\\</script>');
});

function block(source) {
  const item = parseDocument(source).items.find((entry) => entry.type !== 'blank');
  item.id = 1;
  return item;
}

test('block render and serialize round-trip', () => {
  const heading = block(':: Title');
  const headingWrapper = renderBlock(heading, document);
  assert.equal(serializeBlock(heading, headingWrapper.querySelector('h2')), ':: Title');

  const paragraph = block('Hello {b}world{/b}');
  const paragraphWrapper = renderBlock(paragraph, document);
  assert.equal(serializeBlock(paragraph, paragraphWrapper.querySelector('p')), 'Hello {b}world{/b}');

  const list = block('::* one\n::** two\n::# three');
  const listWrapper = renderBlock(list, document);
  assert.equal(serializeBlock(list, listWrapper.querySelector('.nce-lists')), '::* one\n::** two\n::# three');

  const quote = block('::> first\n::>\n::> second');
  const quoteWrapper = renderBlock(quote, document);
  assert.equal(serializeBlock(quote, quoteWrapper.querySelector('blockquote')), '::> first\n::>\n::> second');

  const table = block('::table\n| a | b |\n| --- | ---: |\n| 1 | 2 |\n::end');
  const tableWrapper = renderBlock(table, document);
  assert.equal(
    serializeBlock(table, tableWrapper.querySelector('.nce-table')),
    '::table\n| a | b |\n| --- | ---: |\n| 1 | 2 |\n::end',
  );

  const code = block('::code php\necho 1;\n::end');
  const codeWrapper = renderBlock(code, document);
  assert.equal(serializeBlock(code, codeWrapper.querySelector('code')), '::code php\necho 1;\n::end');
});

test('html block preview is sanitized', () => {
  const html = block('::html\n<strong>ok</strong><script>alert(1)</script>\n::end');
  const wrapper = renderBlock(html, document);
  const preview = wrapper.querySelector('.nce-html-preview');
  assert.match(preview.innerHTML, /<strong>ok<\/strong>/);
  assert.doesNotMatch(preview.innerHTML, /script/);
});
