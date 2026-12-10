import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { NomenCode, NomenCodeProvider, useNomenCode } from '../src/index.js';

test('renders nomencode as html', () => {
  assert.equal(
    renderToStaticMarkup(React.createElement(NomenCode, { source: '{b}x{/b}' })),
    '<div><p><strong>x</strong></p></div>',
  );
});

test('provider supplies shared options', () => {
  const element = React.createElement(
    NomenCodeProvider,
    { options: { html: false } },
    React.createElement(NomenCode, { source: '<b>x</b>' }),
  );

  assert.equal(
    renderToStaticMarkup(element),
    '<div><p>&lt;b&gt;x&lt;/b&gt;</p></div>',
  );
});

test('element and className props', () => {
  assert.equal(
    renderToStaticMarkup(React.createElement(NomenCode, {
      source: ':: Title',
      as: 'article',
      className: 'doc',
    })),
    '<article class="doc"><h2 id="title">Title</h2></article>',
  );
});

test('hook returns html', () => {
  function Preview() {
    return React.createElement('div', {
      dangerouslySetInnerHTML: { __html: useNomenCode('{i}hi{/i}') },
    });
  }

  assert.equal(renderToStaticMarkup(React.createElement(Preview)), '<div><p><em>hi</em></p></div>');
});

test('local options merge over provider options', () => {
  const element = React.createElement(
    NomenCodeProvider,
    { options: { html: { allowInlineStyles: false } } },
    React.createElement(NomenCode, {
      source: '<p class="x">ok</p>',
      options: { html: { allowClasses: false } },
    }),
  );

  assert.equal(
    renderToStaticMarkup(element),
    '<div><div class="nc-html"><p>ok</p></div></div>',
  );
});
