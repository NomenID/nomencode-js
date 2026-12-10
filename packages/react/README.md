<h1>nomencode-react</h1>

React components for <a href="../core/README.md" rel="noopener nofollow">nomencode</a>.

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

`NomenCode` renders into a `div` by default. Use `as` for another element and pass normal HTML attributes:

```jsx
<NomenCode as="article" source={page.body} options={options} className="doc" />
```

Keep the `options` object stable (module scope or `useMemo`). The component creates a renderer when the object identity changes.

## Shared options

```jsx
import { NomenCode, NomenCodeProvider } from 'nomencode-react';

<NomenCodeProvider options={{ html: false }}>
  <NomenCode source={first} />
  <NomenCode source={second} options={{ links: { resolve } }} />
</NomenCodeProvider>
```

Local options are merged over provider options. Nested `html`, `links`, `directives`, `templates`, `tags`, `functions`, `symbols` and `context` objects are merged one level deep.

## Hook

```jsx
import { useNomenCode } from 'nomencode-react';

function Preview({ text }) {
  const html = useNomenCode(text, options);
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}
```

## Security

The output is sanitized by the core renderer, but it is still HTML. For untrusted text use `html: false` and leave templates and redirects off. See the <a href="../core/README.md#security" rel="noopener nofollow">core documentation</a> for the full policy.

## License

GPL-2.0-only OR GPL-3.0-only. See <a href="LICENSE" rel="noopener nofollow">LICENSE</a> and <a href="LICENSES/" rel="noopener nofollow">LICENSES/</a>.
