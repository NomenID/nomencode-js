import { NomenCodeEditor } from './editor.js';
import { createI18n } from './i18n.js';

export function createEditor(target, options = {}) {
  const t = typeof options.t === 'function' ? options.t : createI18n(options.i18n);
  const editor = new NomenCodeEditor(target, { ...options, t });
  target.nceEditor = editor;
  return editor;
}

export function mountAll(root = document, options = {}) {
  const editors = [];
  for (const node of root.querySelectorAll('textarea[data-nce]')) {
    if (node.nceEditor) {
      continue;
    }
    let config = {};
    try {
      config = JSON.parse(node.getAttribute('data-nce-options') || '{}');
    } catch (error) {
      config = {};
    }
    editors.push(createEditor(node, { ...config, ...options }));
  }
  return editors;
}

export function autoMount() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mountAll());
    return;
  }
  mountAll();
}

export { NomenCodeEditor, createI18n };
export { highlight } from './highlight.js';
export { parseInline, domToSource } from './inline.js';
export { renderBlock, serializeBlock } from './blocks.js';

export default {
  createEditor,
  mountAll,
  autoMount,
  NomenCodeEditor,
};
