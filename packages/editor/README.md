# nomencode-editor

Visual editor for [NomenCode](https://github.com/NomenID/NomenCode) documents. The page source stays NomenCode: the editor renders editable blocks, writes each changed block back to its source slice, and leaves untouched blocks exactly as they were.

## Use

```js
import { createEditor } from 'nomencode-editor';
import 'nomencode-editor/style.css';

const editor = createEditor(document.querySelector('textarea[name="body"]'), {
  linkSearch: { url: '/w/-/search', base: '/w/' },
});
```

The textarea becomes the form field. The editor hides it, keeps its `value` in sync, and submits through the surrounding form.

### Script tag

```html
<link rel="stylesheet" href="/dist/nomencode-editor.css">
<script src="/dist/nomencode-editor.min.js"></script>
<script>
  NomenCodeEditor.createEditor(document.querySelector('textarea[name="body"]'));
</script>
```

`mountAll()` mounts every `<textarea data-nce>`; options come from the `data-nce-options` JSON attribute. `autoMount()` does that on DOM ready.

## Options

| Option | Meaning |
|---|---|
| `i18n` | Map of English source strings to translations. |
| `t` | Custom translate function, replaces `i18n`. |
| `linkSearch` | `{url, base}`: the URL returns `{"pages":[{"slug","title"}]}`; `base` is prefixed to the chosen slug. |
| `className` | Extra class on the editor root. |
| `startSource` | Open in source mode on mount. |

## Behaviour

- The mode bar switches between the visual editor and the raw NomenCode source. The choice is remembered in the browser for the next edit; `startSource: true` opens in source mode regardless.
- Saving in source mode keeps the text exactly as typed.
- Inline syntax: `{b}` / `{i}` / `{u}` / `{s}` / `{code}` / `{sub}` / `{sup}` / `{mark}` / `{small}`, `{link:target|label}`, `{url:url|label}`, `{img:src|alt}`, `{br}`, and the inline HTML allowlist.
- Blocks: `::` headings, paragraphs, `::*` / `::#` lists, `::>` quotes, `::table` … `::end`, `::code` … `::end`, `::html` … `::end`, `::---`, raw HTML blocks, and `@directive` lines.
- Tags and functions the editor does not know stay as non-editable atoms with their source intact.
- Code blocks are highlighted by a small built-in highlighter; no extra dependency.
- Undo in the toolbar covers structural edits. Typing inside a block uses the browser's own undo.

## Build

```bash
npm run build
```

`packages/editor/dist` gets ESM, CommonJS, IIFE, minified IIFE, and CSS builds. `packages/core` is bundled into the editor output.

## Licence

GPL-3.0-only. See `LICENSE` and `LICENSES/`.
