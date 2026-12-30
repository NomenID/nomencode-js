import test from 'node:test';
import assert from 'node:assert/strict';

import {
  block,
  createRenderer,
  outline,
  parse,
  redirect,
  render,
  renderText,
  sanitizeHtml,
  tag,
} from '../src/index.js';

test('inline formatting', () => {
  assert.equal(
    render('{b}粗体{/b} {i}斜体{/i} {code}x<y{/code}'),
    '<p><strong>粗体</strong> <em>斜体</em> <code>x&lt;y</code></p>',
  );
  assert.equal(
    render('{b}粗 {i}斜{/i}{/b}'),
    '<p><strong>粗 <em>斜</em></strong></p>',
  );
});

test('renderText keeps text only', () => {
  assert.equal(renderText(':: 标题\n\n{b}粗体{/b}'), '标题\n\n粗体');
});

test('links and red links', () => {
  const html = render('{link:start|开始} {link:missing|没有} {url:https://example.com|官网}', {
    links: { resolve: (target) => (target === 'start' ? '/w/start' : null) },
  });

  assert.equal(
    html,
    '<p><a href="/w/start" class="nc-internal">开始</a> '
      + '<a href="missing?nc-redlink=1" class="nc-redlink">没有</a> '
      + '<a href="https://example.com" rel="noopener">官网</a></p>',
  );
});

test('red links keep the target in the href', () => {
  assert.equal(
    render('{link:missing#part|x}'),
    '<p><a href="missing?nc-redlink=1#part" class="nc-redlink">x</a></p>',
  );
  assert.equal(
    render('{link:missing?x=1|x}'),
    '<p><a href="missing?x=1&amp;nc-redlink=1" class="nc-redlink">x</a></p>',
  );
});

test('blocks', () => {
  assert.equal(
    render(':: 标题\n\n::* one\n::* two\n::# first\n::# second\n\n::> quote\n\n::---'),
    '<h2 id="标题">标题</h2>\n'
      + '<ul><li>one</li><li>two</li></ul><ol><li>first</li><li>second</li></ol>\n'
      + '<blockquote><p>quote</p></blockquote>\n'
      + '<hr>',
  );
  assert.equal(render('::* a\n::** b\n::* c'), '<ul><li>a<ul><li>b</li></ul></li><li>c</li></ul>');
});

test('markdown and other compatibility syntax stays literal', () => {
  assert.equal(
    render("'''wiki''' **md** [[start]] [官网](https://example.com)"),
    '<p>&#039;&#039;&#039;wiki&#039;&#039;&#039; **md** [[start]] [官网](https://example.com)</p>',
  );
  assert.equal(render('```'), '<p>```</p>');
  assert.equal(render('; term : definition'), '<p>; term : definition</p>');
  assert.equal(render('{| A |}'), '<p>{| A |}</p>');
});

test('native line break and unknown tags', () => {
  assert.equal(render('a{br}b'), '<p>a<br>b</p>');
  assert.equal(
    render('{unknown} x {b}ok{/b} <script>alert(1)</script>'),
    '<p>{unknown} x <strong>ok</strong> &lt;script&gt;alert(1)&lt;/script&gt;</p>',
  );
});

test('dangerous urls are not turned into links', () => {
  assert.equal(render('{url:javascript:alert(1)|x}'), '<p>{url:javascript:alert(1)|x}</p>');
  assert.equal(
    render('{link://evil.example|x}'),
    '<p><a href="?nc-redlink=1" class="nc-redlink">x</a></p>',
  );
});

test('unknown tags and functions report diagnostics', () => {
  const diagnostics = [];
  const html = render('{unknown} {foo:bar} {b}open', {
    onDiagnostic: (diagnostic) => diagnostics.push(diagnostic),
  });

  assert.ok(html.includes('{unknown}'));
  assert.ok(diagnostics.some((diagnostic) => diagnostic.code === 'unknown-tag'));
  assert.ok(diagnostics.some((diagnostic) => diagnostic.code === 'unknown-function'));
  assert.ok(diagnostics.some((diagnostic) => diagnostic.code === 'unclosed-tag'));
});

test('custom tags and functions', () => {
  const html = render('{badge}New{/badge} {upper:abc}', {
    tags: { badge: (inner) => ({ html: '<span class="badge">' + inner + '</span>' }) },
    functions: { upper: (args) => (args[0] ?? '').toUpperCase() },
  });

  assert.equal(html, '<p><span class="badge">New</span> ABC</p>');
});

test('templates expand and stay literal when missing', () => {
  const options = {
    templates: {
      map: {
        Box: ':: {{{title}}}\n\n{{{body|默认正文}}}',
        Redirect: '@redirect|target=/start',
        Loop: '{{Loop}}',
      },
    },
    directives: { redirect: true },
  };

  assert.equal(render('{{Box|title=标题|body=正文}}', options), '<h2 id="标题">标题</h2>\n<p>正文</p>');
  assert.equal(render('{{Box|title=只有标题}}', options), '<h2 id="只有标题">只有标题</h2>\n<p>默认正文</p>');
  assert.equal(render('{{Missing}}', options), '<p>{{Missing}}</p>');
  assert.equal(render('{{Loop}}', options), '<p>{{Loop}}</p>');
  assert.equal(redirect(parse('{{Redirect}}', options), options)?.target, '/start');
});

test('tables, alignment and pipes', () => {
  const html = render(
    '::table\n'
      + '| 键 | 说明 |\n'
      + '| :--- | ---: |\n'
      + '| {code}{link:/w/start|开始}{/code} | {b}通过{/b} |\n'
      + '::end',
  );

  assert.equal(
    html,
    '<div class="nc-table"><table><thead><tr>'
      + '<th style="text-align:left">键</th><th style="text-align:right">说明</th>'
      + '</tr></thead><tbody><tr>'
      + '<td style="text-align:left"><code>{link:/w/start|开始}</code></td>'
      + '<td style="text-align:right"><strong>通过</strong></td>'
      + '</tr></tbody></table></div>',
  );
});

test('html blocks filter scripts, events and dangerous urls', () => {
  const html = render(
    '::html\n'
      + '<div class="infobox" style="border:1px solid #ccc;background:url(x)" onclick="alert(1)">'
      + '<a href="javascript:alert(1)">坏</a>'
      + '<a href="https://example.com">好</a>'
      + '<script>alert(1)</script>'
      + '</div>'
      + '\n::end',
  );

  assert.equal(
    html,
    '<div class="nc-html"><div class="infobox" style="border:1px solid #ccc">'
      + '<a>坏</a><a href="https://example.com" rel="noopener nofollow">好</a></div></div>',
  );
});

test('inline html uses the allowlist', () => {
  const html = render(
    '前 <b>粗</b> <a href="javascript:alert(1)" onclick="alert(1)">链</a>'
      + ' <img src="/x.png" onerror="alert(1)"> 后 <svg onload="alert(1)"></svg>',
  );

  assert.equal(
    html,
    '<p>前 <b>粗</b> <a>链</a> <img src="/x.png" loading="lazy"> 后'
      + ' &lt;svg onload=&quot;alert(1)&quot;&gt;&lt;/svg&gt;</p>',
  );
});

test('bare block html and details', () => {
  const html = render(
    '<details open ontoggle="alert(1)">\n'
      + '<summary>更多</summary>\n'
      + '<b>正文</b><script>alert(1)</script>\n'
      + '</details>',
  );

  assert.equal(
    html,
    '<div class="nc-html"><details open>\n<summary>更多</summary>\n<b>正文</b>\n</details></div>',
  );
});

test('template bodies are filtered and arguments cannot inject attributes', () => {
  const options = {
    templates: { map: { Panel: '<div class="panel {{{class}}}">{{{body}}}</div>' } },
  };

  assert.equal(
    render('{{Panel|class=wide|body=正文}}', options),
    '<div class="nc-html"><div class="panel wide">正文</div></div>',
  );
  assert.equal(
    render('{{Panel|class=wide" onclick="alert(1)|body=正文}}', options),
    '<div class="nc-html"><div class="panel wide">正文</div></div>',
  );
});

test('directives inside ::html are content', () => {
  const parsed = parse('::html\n@redirect|target=/x\n::end', { directives: { redirect: true } });
  assert.deepEqual(parsed.directives, []);
});

test('directives inside html blocks are content', () => {
  const parsed = parse('<div>\n@redirect|target=/x\n:: 不是标题\n</div>\n\n正文', {
    directives: { redirect: true },
  });

  assert.deepEqual(parsed.directives, []);
  assert.equal(parsed.text, '<div>\n@redirect|target=/x\n:: 不是标题\n</div>\n\n正文');
  assert.deepEqual(
    outline('<div>\n:: 不是标题\n</div>\n\n:: 真标题'),
    [{ level: 2, id: '真标题', text: '真标题' }],
  );
});

test('html tag and block helpers', () => {
  assert.deepEqual(tag('<span class="x">'), { name: 'span', kind: 'open', html: '<span class="x">' });
  assert.deepEqual(tag('<img src="/x.png" onerror="alert(1)">'), {
    name: 'img',
    kind: 'void',
    html: '<img src="/x.png" loading="lazy">',
  });
  assert.deepEqual(tag('<details open ontoggle="alert(1)">'), {
    name: 'details',
    kind: 'open',
    html: '<details open>',
  });
  assert.equal(tag('<script>alert(1)</script>'), null);
  assert.deepEqual(tag('<a href="&#12;javascript:alert(1)">'), { name: 'a', kind: 'open', html: '<a>' });
  assert.deepEqual(tag('<a href="\\\\evil.example">'), { name: 'a', kind: 'open', html: '<a>' });
  assert.deepEqual(tag('<a href="/ok">'), {
    name: 'a',
    kind: 'open',
    html: '<a href="/ok" rel="noopener nofollow">',
  });
  assert.deepEqual(block('<div class="x">'), { tag: 'div', end: 'blank' });
  assert.deepEqual(block('<pre>'), { tag: 'pre', end: 'pre' });
  assert.deepEqual(block('<hr>'), { tag: 'hr', end: 'line' });
  assert.equal(block('<span>'), null);
});

test('backslash escapes inline html', () => {
  assert.equal(render('\\<b>粗\\</b>'), '<p>&lt;b&gt;粗&lt;/b&gt;</p>');
});

test('outline matches heading anchors', () => {
  const text = ':: 一\n\n::: 二\n\n::code\n:: 不算\n::end\n\n:: 一';

  assert.deepEqual(outline(text), [
    { level: 2, id: '一', text: '一' },
    { level: 3, id: '二', text: '二' },
    { level: 2, id: '一-1', text: '一' },
  ]);

  const html = render(text);
  assert.ok(html.includes('<h2 id="一">'));
  assert.ok(html.includes('<h3 id="二">'));
  assert.ok(html.includes('<h2 id="一-1">'));
});

test('redirect is opt-in and normalized', () => {
  assert.deepEqual(parse('@redirect|target=/x').directives, []);
  assert.equal(render('@redirect|target=/x'), '<p>@redirect|target=/x</p>');

  const options = { directives: { redirect: true } };
  assert.deepEqual(redirect(parse('@redirect|target=/w/start', options), options), {
    target: '/w/start',
    status: 301,
  });
  assert.deepEqual(redirect(parse('@redirect|/w/old|302', options), options), {
    target: '/w/old',
    status: 302,
  });
  assert.equal(redirect(parse('@redirect|target=/a|code=301', options), options)?.status, 301);
  assert.equal(redirect(parse('@redirect|target=/a|status=302', options), options)?.status, 302);
  assert.equal(redirect(parse('@redirect|target=/a|permanent', options), options)?.status, 301);
  assert.equal(redirect(parse('@redirect|target=/a|temporary', options), options)?.status, 302);
  assert.equal(redirect(parse('@redirect|way=temporary|target=/a', options), options)?.status, 302);
  assert.equal(redirect(parse('@redirect|target=/a', options), { ...options, redirectStatus: 302 })?.status, 302);
  assert.equal(redirect(parse('@redirect|target=/a|code=307', options), options)?.status, 301);
  assert.equal(redirect(parse('@redirect|code=302', options), options), null);
  assert.equal(redirect(parse('plain body', options), options), null);
  assert.equal(redirect(parse('@redirect|target=javascript:alert(1)', options), options), null);
});

test('title and description are metadata only', () => {
  const parsed = parse('@title 页面标题\n@description 一句说明\n\n正文');
  assert.equal(parsed.text, '\n正文');
  assert.deepEqual(parsed.directives.map((item) => item.name), ['title', 'description']);
  assert.deepEqual(parsed.directives[0].positional, ['页面标题']);
});

test('bare directives', () => {
  const options = { directives: { allow: ['baretest'], bare: ['baretest'] } };
  const parsed = parse('baretest|target=/x\n\nbody', options);

  assert.equal(parsed.directives[0].args.target, '/x');
  assert.equal(parsed.text, '\nbody');
  assert.deepEqual(parse('redirect|target=/x').directives, []);
});

test('symbols are plain text replacements', () => {
  assert.equal(
    render('{code}--> <--{/code} --> <--', { symbols: { '-->': '→', '<--': '←' } }),
    '<p><code>--&gt; &lt;--</code> → ←</p>',
  );
});

test('html false escapes all raw html', () => {
  assert.equal(tag('<b>', { html: false }), null);
  assert.equal(render('<b>x</b>', { html: false }), '<p>&lt;b&gt;x&lt;/b&gt;</p>');
  assert.equal(
    render('::html\n<b>x</b>\n::end', { html: false }),
    '<pre><code>&lt;b&gt;x&lt;/b&gt;</code></pre>',
  );
  assert.equal(
    render('{url:https://example.com|link}', { html: false }),
    '<p><a href="https://example.com" rel="noopener">link</a></p>',
  );
  assert.equal(
    render('{link:/path|internal}', { html: false }),
    '<p><a href="/path" class="nc-internal">internal</a></p>',
  );
  assert.equal(
    render('{img:/a.png|alt}', { html: false }),
    '<p><img src="/a.png" alt="alt"></p>',
  );
});

test('policy can add or remove accepted html', () => {
  assert.equal(
    render('<video src="/v.mp4" controls></video>', {
      html: {
        allowTags: ['video'],
        allowBlockTags: ['video'],
        allowAttributes: { video: ['src', 'controls'] },
        booleanAttributes: ['controls'],
      },
    }),
    '<div class="nc-html"><video src="/v.mp4" controls></video></div>',
  );

  assert.equal(
    render('<p class="x">ok</p>', { html: { denyTags: ['p'] } }),
    '<div class="nc-html">ok</div>',
  );

  assert.equal(
    render('<p style="color:red">ok</p>', { html: { allowInlineStyles: false } }),
    '<div class="nc-html"><p>ok</p></div>',
  );

  assert.equal(
    render('<a href="ftp://example.com">ftp</a>', { html: { allowSchemes: ['https'] } }),
    '<p><a>ftp</a></p>',
  );
});

test('data images need an explicit scheme and an image mime type', () => {
  assert.equal(
    render('<img src="data:image/png;base64,AAAA">', {
      html: { allowImageSchemes: ['http', 'https', 'data'] },
    }),
    '<p><img src="data:image/png;base64,AAAA" loading="lazy"></p>',
  );
  assert.equal(
    render('<img src="data:text/html;base64,AAAA">', {
      html: { allowImageSchemes: ['http', 'https', 'data'] },
    }),
    '<p><img loading="lazy"></p>',
  );
  assert.equal(
    render('<a href="data:text/html,x">x</a>', { html: { allowSchemes: ['data'] } }),
    '<p><a>x</a></p>',
  );
});

test('custom url attributes are filtered too', () => {
  assert.equal(
    render('<img src="/x.png" poster="javascript:alert(1)">', {
      html: { allowAttributes: { img: ['poster'] } },
    }),
    '<p><img src="/x.png" loading="lazy"></p>',
  );
  assert.equal(
    render('<img srcset="javascript:alert(1) 1x, /ok.png 2x">', {
      html: { allowAttributes: { img: ['srcset'] } },
    }),
    '<p><img srcset="/ok.png 2x" loading="lazy"></p>',
  );
});

test('common xss vectors do not survive', () => {
  const vectors = [
    '<img src=x onerror=alert(1)>',
    '<svg onload=alert(1)><text>x</text></svg>',
    '<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>',
    '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
    '<form><button formaction="javascript:alert(1)">x</button></form>',
    '<a href="jav&#x09;ascript:alert(1)">x</a>',
    '<a href="&#x6a;avascript:alert(1)">x</a>',
    '<a href="//evil.example">x</a>',
    '<div style="background:url(javascript:alert(1))">x</div>',
    '<template><img src=x onerror=alert(1)></template>',
  ];

  for (const vector of vectors) {
    const html = render('::html\n' + vector + '\n::end');
    assert.ok(!/<(?:script|svg|math|iframe|form|template|noscript)\b/i.test(html), vector + ' -> ' + html);
    assert.ok(!/<[^>]*\son\w+\s*=/i.test(html), vector + ' -> ' + html);
    assert.ok(!/<[^>]*javascript:/i.test(html), vector + ' -> ' + html);
  }
});

test('a noscript mutation vector stays inert', () => {
  const html = render(
    '::html\n<noscript><p title="</noscript><img src=x onerror=alert(1)>">\n::end',
  );

  assert.ok(!/<noscript\b/i.test(html));
  assert.ok(!/<img\b[^>]*\bonerror\b/i.test(html));
});

test('deep lists do not recurse without a bound', () => {
  const source = Array.from({ length: 200 }, (_, index) => '::' + '*'.repeat(index + 1) + ' item').join('\n');
  assert.ok(render(source).startsWith('<ul>'));
});

test('sanitizeHtml can be used on its own', () => {
  assert.equal(
    sanitizeHtml('<p onclick="x">a<script>alert(1)</script><a href="//evil">b</a></p>'),
    '<p>a<a>b</a></p>',
  );
});

test('templates do not run without a resolver', () => {
  assert.equal(render('{{Name}} {{{value}}}'), '<p>{{Name}} {{{value}}}</p>');
  assert.equal(
    render('{{{value}}}', { templates: { map: {} } }),
    '<p>{{{value}}}</p>',
  );
});

test('missing template parameters fall back', () => {
  const options = { templates: { map: { Card: '{{{title|untitled}}}' } } };
  assert.equal(render('{{Card}}', options), '<p>untitled</p>');
});

test('renderer reuse works', () => {
  const renderer = createRenderer({ links: { resolve: (target) => '/' + target } });
  assert.equal(renderer.render('{link:docs|文档}'), '<p><a href="/docs" class="nc-internal">文档</a></p>');
  assert.equal(renderer.renderText(':: T'), 'T');
});

test('diagnostics include template failures', () => {
  const diagnostics = [];
  render('{{Loop}}', {
    templates: { map: { Loop: '{{Loop}}' } },
    onDiagnostic: (diagnostic) => diagnostics.push(diagnostic),
  });

  assert.ok(diagnostics.some((diagnostic) => diagnostic.code === 'limit'));
});
