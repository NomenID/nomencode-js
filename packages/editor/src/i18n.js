const DEFAULT = {
  'Paragraph': 'Paragraph',
  'Bold': 'Bold',
  'Italic': 'Italic',
  'Underline': 'Underline',
  'Strikethrough': 'Strikethrough',
  'Inline code': 'Inline code',
  'Subscript': 'Subscript',
  'Superscript': 'Superscript',
  'Highlight': 'Highlight',
  'Link': 'Link',
  'Image': 'Image',
  'Remove link': 'Remove link',
  'Clear formatting': 'Clear formatting',
  'Bulleted list': 'Bulleted list',
  'Numbered list': 'Numbered list',
  'Quote': 'Quote',
  'Code block': 'Code block',
  'Table': 'Table',
  'Divider': 'Divider',
  'Undo': 'Undo',
  'Redo': 'Redo',
  'Edit source': 'Edit source',
  'Visual editor': 'Visual editor',
  'Add row': 'Add row',
  'Delete row': 'Delete row',
  'Add column': 'Add column',
  'Delete column': 'Delete column',
  'Delete table': 'Delete table',
  'Header row': 'Header row',
  'Alignment': 'Alignment',
  'Language': 'Language',
  'Plain text': 'Plain text',
  'Directive': 'Directive',
  'Edit directive': 'Edit directive',
  'Link address': 'Link address',
  'Link text': 'Link text',
  'Image address': 'Image address',
  'Image description': 'Image description',
  'Insert': 'Insert',
  'Cancel': 'Cancel',
  'Find a page': 'Find a page',
};

export function createI18n(dictionary) {
  const table = { ...DEFAULT, ...(dictionary ?? {}) };

  return function t(key, params) {
    let text = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : key;
    if (params && typeof params === 'object') {
      text = text.replace(/\{(\w+)\}/g, (match, name) => (
        Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : match
      ));
    }
    return text;
  };
}
