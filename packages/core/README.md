<h1>nomencode</h1>

Render [NomenCode](https://github.com/NomenID/NomenCode) 3.7 in browsers and Node.

```js
import { render } from 'nomencode';

const html = render(':: Hello\n\nA {b}bold{/b} line.');
```

The package has no runtime dependencies. It implements the core syntax, tables, code blocks, the HTML allowlist, templates, symbols and directives. It does not run external modules, start a server, or convert Markdown.

## Install

```bash
npm install nomencode
```

For a page without a bundler, load the browser build:

```html
<script src="https://cdn.jsdelivr.net/gh/NomenID/nomencode-js@main/packages/core/dist/nomencode.min.js"></script>
<script>
  document.querySelector('#body').innerHTML = NomenCode.render(source);
</script>
```

`dist/nomencode.min.js` exposes `NomenCode`. The ESM and CommonJS builds are `dist/nomencode.mjs` and `dist/nomencode.cjs`.

## React

```bash
npm install nomencode-react
```

```jsx
import { NomenCode } from 'nomencode-react';

const options = { html: false };

export function Message({ text }) {
  return <NomenCode source={text} options={options} className="message" />;
}
```

The React package also exports `NomenCodeProvider` for shared options and `useNomenCode` for the HTML string. Keep the options object stable (module scope or `useMemo`); a new object on every render creates a new renderer.

## Options

### HTML

Raw HTML is filtered through an allowlist. The default is the same tag and attribute set as the NomenCode core: common structure tags, safe links, `class`, `id`, `lang`, `dir`, `title`, a small `style` property list and a few ARIA attributes. `script`, `style`, SVG, MathML, form controls, event attributes and `javascript:` URLs are removed.

```js
render(source, {
  html: {
    allowTags: ['video'],
    allowBlockTags: ['video'],
    allowAttributes: { video: ['src', 'poster', 'width', 'height', 'controls'] },
    booleanAttributes: ['controls'],
  },
});
```

| Option | Meaning |
| --- | --- |
| `html: false` | Treat every `<` as text. No raw HTML blocks or inline tags. |
| `allowTags` / `onlyTags` | Add tags, or replace the default tag set. |
| `denyTags` | Remove tags from the set. Their content is kept. |
| `dropTags` | Remove tags and their content. |
| `allowBlockTags` | Let a tag start a raw HTML block on its own line. |
| `allowVoidTags` | Mark a custom tag as void. |
| `allowAttributes` | Add attributes globally or per tag. |
| `onlyAttributes` | Replace the default attribute set. |
| `denyAttributes` | Remove attributes everywhere. |
| `booleanAttributes` | Attributes rendered without a value. |
| `allowStyles` / `onlyStyles` / `denyStyles` | Add, replace or remove CSS properties. |
| `allowSchemes` | URL schemes for links. Default: `http`, `https`, `mailto`. |
| `allowImageSchemes` | URL schemes for images. Default: `http`, `https`. |
| `denySchemes` | Remove schemes from both lists. |
| `allowRelative` | Allow relative URLs. Default: `true`. |
| `allowInlineStyles` | Allow the `style` attribute. Default: `true`. |
| `allowClasses` | Allow the `class` attribute. Default: `true`. |
| `maxBytes` | Maximum HTML block size. Default: 524288. |

`data:` images are accepted only when `data` is in `allowImageSchemes` and the value starts with `data:image/png`, `data:image/jpeg`, `data:image/gif`, `data:image/webp` or `data:image/avif`. `data:` links are always rejected.

For untrusted content, `html: false` is the shortest safe setting:

```js
render(message, { html: false, templates: false, directives: false });
```

### Links

`{link:target|label}` resolves in this order:

1. `plugin:slug` through `links.plugins` (a map or a function).
1. A path starting with `/`, `#` or `?`.
1. `links.resolve(target, context)`.

Returning `null` from a resolver renders a red link (`a.nc-redlink`); the target stays in the `href` with a `?nc-redlink=1` marker. `links.plugins` may return `true` to use `/special/plugins#plugin-<slug>`, or you can supply `links.pluginHref(slug, context)`.

```js
render(source, {
  links: {
    resolve: (target) => (target === 'docs' ? '/docs' : null),
    plugins: { pages: true },
  },
});
```

### Directives

`@title` and `@description` are read by default and removed from the body. `parse()` returns their arguments in `directives`.

`@redirect` is off by default. The line stays as text until it is enabled:

```js
const options = { directives: { redirect: true } };
const parsed = parse(source, options);
const target = redirect(parsed, options); // { target: '/new', status: 301 } or null
```

Redirect targets are limited to `/`, `#`, `?`, `http:` and `https:`. A callback can reject a target:

```js
directives: {
  redirect: (target, status) => target.startsWith('/docs/'),
}
```

Other directives can be registered for parsing:

```js
directives: {
  allow: ['sidebar'],
  bare: ['sidebar'],
  strip: { sidebar: false },
}
```

### Templates

Templates only run when a resolver is configured. Without one, `{{Name}}` and `{{{value}}}` stay literal, which is the safer default for user content.

```js
render(source, {
  templates: {
    map: {
      Note: '::> {{{1}}}',
      Card: ':: {{{title}}}\n\n{{{body|No body}}}',
    },
  },
});
```

Use `templates.resolve(name, context)` instead of `map` to load from another source. `maxDepth` defaults to 16. Expansion has a 1 MiB input limit, a 512-call limit and a 4 MiB total budget.

### Custom tags and functions

```js
render(source, {
  tags: {
    badge: (inner) => ({ html: '<span class="badge">' + inner + '</span>' }),
  },
  functions: {
    upper: (args) => (args[0] ?? '').toUpperCase(),
  },
});
```

A returned string is escaped. Return `{ html: '...' }` only for trusted markup.

### Symbols

```js
render(source, { symbols: { '-->': '→', '<->': '↔' } });
```

Symbols replace plain text outside native tags and code spans. The longest matching key wins.

### Context and diagnostics

`context` is passed to link resolvers, template resolvers, custom tags and functions. `onDiagnostic` receives structured warnings, for example an unknown tag or function, a template recursion limit, or a failing custom tag.

## API

| Function | Result |
| --- | --- |
| `render(source, options?)` | HTML string. |
| `renderDetailed(source, options?)` | `{ html, parsed, diagnostics }`. |
| `renderText(source, options?)` | Plain text with block breaks. |
| `parse(source, options?)` | `{ text, directives, escaped, diagnostics }`. |
| `outline(source, options?)` | Level 2 and 3 headings with stable ids. |
| `redirect(parsed, options?)` | `{ target, status }` or `null`. |
| `sanitizeHtml(source, options?)` | Sanitize an HTML fragment without rendering NomenCode. |
| `createRenderer(options)` | Reuse a normalized renderer. |

`createRenderer` returns the same methods with an optional per-call `context` object: `renderer.render(source, context)`.

## Output classes

Raw HTML blocks are wrapped in `div.nc-html`, tables in `div.nc-table`, internal links use `a.nc-internal` and missing links use `a.nc-redlink`. Code blocks use `pre > code.language-<name>` when a language is given.

## Security

The renderer never calls `eval`, `Function`, `fetch` or Node APIs. Raw HTML is parsed with a small tokenizer and filtered by the policy above. Unknown tags are unwrapped; tags that can execute or replace the document (`script`, `style`, `svg`, `iframe`, form controls and similar) drop their content.

The result is still HTML. When placing it in a page, use the framework's HTML escape hatch (`dangerouslySetInnerHTML` in React). Keep the rest of the page escaped normally.

For messages, comments and other untrusted text, use `html: false` and leave `templates` and `directives.redirect` off.

## Scope

Included: NomenCode blocks, inline syntax, tables, code blocks, unsafe-HTML filtering, templates, symbols, directives, outline generation and link resolution.

Not included: Markdown or wikitext conversion, the CLI, the HTTP server and the module subprocess protocol. Custom tags and functions replace most module use cases in a browser.

## Development

```bash
npm install
npm test
npm run build
```

The test suite covers the shared NomenCode syntax cases, the HTML allowlist, redirect normalization, templates, the ESM/CJS/IIFE builds and React server rendering.

## License

GPL-2.0-only OR GPL-3.0-only. See <a href="LICENSE" rel="noopener nofollow">LICENSE</a> and <a href="LICENSES/" rel="noopener nofollow">LICENSES/</a>.
