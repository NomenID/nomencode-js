<h1>nomencode-js</h1>

[![CI](https://github.com/NomenID/nomencode-js/actions/workflows/ci.yml/badge.svg)](https://github.com/NomenID/nomencode-js/actions/workflows/ci.yml)

JavaScript and React renderers for [NomenCode](https://github.com/NomenID/NomenCode) 3.0.

- `nomencode` — zero-dependency renderer for browsers and Node.
- `nomencode-react` — React component and hook.
- `nomencode-editor` — visual editor that writes NomenCode source.

```js
import { render } from 'nomencode';

render(':: Hello\n\nA {b}bold{/b} line.');
```

```jsx
import { NomenCode } from 'nomencode-react';

<NomenCode source={text} options={{ html: false }} />
```

HTML is filtered through a configurable allowlist. Templates and `@redirect` are opt-in, so user content stays literal until a site enables them. `html: false` escapes all raw HTML.

## Documentation

- <a href="packages/core/README.md" rel="noopener nofollow">Core renderer, options and security</a>
- <a href="packages/react/README.md" rel="noopener nofollow">React components</a>
- <a href="packages/editor/README.md" rel="noopener nofollow">Visual editor</a>

## Repository

```text
packages/core/    nomencode
packages/react/   nomencode-react
packages/editor/  nomencode-editor
examples/         browser playground and Node example
scripts/          build and docs scripts
```

## Development

```bash
npm install
npm test
npm run build
npm run docs
node examples/node.mjs
```

`README.nomen` is the source for `README.md`. `npm run docs` needs the NomenCode binary; set `NOMENCODE_BIN` if it is not in `../NomenCode/build` or on `PATH`.

The browser playground is `examples/browser.html`; it loads the built IIFE bundle.

## License

GPL-2.0-only OR GPL-3.0-only. See <a href="LICENSE" rel="noopener nofollow">LICENSE</a> and <a href="LICENSES/" rel="noopener nofollow">LICENSES/</a>.
