export const DEFAULT_TAGS = [
  'a', 'abbr', 'b', 'bdi', 'blockquote', 'br', 'caption', 'cite', 'code', 'col',
  'colgroup', 'data', 'dd', 'del', 'details', 'dfn', 'div', 'dl', 'dt', 'em',
  'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img',
  'ins', 'kbd', 'li', 'mark', 'ol', 'p', 'pre', 'q', 's', 'samp', 'small', 'span',
  'strong', 'sub', 'summary', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th',
  'thead', 'time', 'tr', 'u', 'ul', 'var',
];

export const DEFAULT_DROP_TAGS = [
  'audio', 'base', 'button', 'canvas', 'embed', 'form', 'iframe', 'input',
  'link', 'math', 'meta', 'noscript', 'object', 'option', 'script', 'select',
  'source', 'style', 'svg', 'template', 'textarea', 'track', 'video',
];

export const DEFAULT_VOID_TAGS = ['br', 'col', 'hr', 'img'];

export const DEFAULT_BLOCK_TAGS = [
  'blockquote', 'caption', 'col', 'colgroup', 'dd', 'details', 'div', 'dl', 'dt',
  'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'li', 'ol',
  'p', 'pre', 'summary', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul',
];

export const DEFAULT_GLOBAL_ATTRS = ['class', 'dir', 'id', 'lang', 'style', 'title'];

export const DEFAULT_ARIA_ATTRS = [
  'aria-controls', 'aria-describedby', 'aria-expanded', 'aria-hidden',
  'aria-label', 'aria-labelledby', 'aria-level', 'role',
];

export const DEFAULT_TAG_ATTRS = {
  a: ['href'],
  blockquote: ['cite'],
  col: ['span'],
  colgroup: ['span'],
  data: ['value'],
  details: ['open'],
  img: ['alt', 'height', 'src', 'width'],
  ol: ['start', 'type'],
  q: ['cite'],
  td: ['align', 'colspan', 'rowspan', 'scope'],
  th: ['align', 'colspan', 'rowspan', 'scope'],
  time: ['datetime'],
};

export const DEFAULT_STYLE_PROPS = [
  'background', 'background-color', 'border', 'border-collapse', 'border-color',
  'border-style', 'border-width', 'clear', 'color', 'float', 'font-size',
  'font-style', 'font-weight', 'line-height', 'margin', 'max-width', 'min-width',
  'padding', 'text-align', 'vertical-align', 'white-space', 'width',
];

const DEFAULT_SCHEMES = ['http', 'https', 'mailto'];
const DEFAULT_IMAGE_SCHEMES = ['http', 'https'];

function list(value) {
  if (value === undefined || value === null) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

function addAll(set, values) {
  for (const value of list(values)) {
    set.add(String(value).toLowerCase());
  }
}

function applyAttributes(target, source) {
  if (source === undefined || source === null) {
    return;
  }

  if (Array.isArray(source) || typeof source === 'string') {
    addAll(target.global, source);
    return;
  }

  for (const [tag, attrs] of Object.entries(source)) {
    if (tag === '*') {
      addAll(target.global, attrs);
      continue;
    }
    const key = tag.toLowerCase();
    if (!target.byTag.has(key)) {
      target.byTag.set(key, new Set());
    }
    addAll(target.byTag.get(key), attrs);
  }
}

function attributeSets() {
  const byTag = new Map();
  for (const [tag, attrs] of Object.entries(DEFAULT_TAG_ATTRS)) {
    byTag.set(tag, new Set(attrs));
  }
  return {
    global: new Set(DEFAULT_GLOBAL_ATTRS),
    aria: new Set(DEFAULT_ARIA_ATTRS),
    byTag,
  };
}

export function normalizePolicy(options = {}) {
  const source = options.html;
  if (source === false || (source && source.enabled === false)) {
    // Keep the URL policy available: {url}, {link} and {img} still need
    // schemes even when raw HTML is disabled. `enabled: false` continues to
    // block raw HTML tags.
    return { ...defaultPolicy, enabled: false };
  }

  const html = source === undefined || source === true ? {} : source || {};

  const tags = new Set(DEFAULT_TAGS);
  if (html.onlyTags !== undefined) {
    tags.clear();
  }
  addAll(tags, html.allowTags ?? html.tags);
  addAll(tags, html.onlyTags);
  for (const tag of list(html.denyTags)) {
    tags.delete(String(tag).toLowerCase());
  }

  const dropTags = new Set(DEFAULT_DROP_TAGS.map((tag) => tag.toLowerCase()));
  addAll(dropTags, html.dropTags);
  for (const tag of tags) {
    dropTags.delete(tag);
  }

  const blockTags = new Set(DEFAULT_BLOCK_TAGS.map((tag) => tag.toLowerCase()));
  addAll(blockTags, html.allowBlockTags ?? html.blockTags);
  for (const tag of list(html.denyBlockTags)) {
    blockTags.delete(String(tag).toLowerCase());
  }

  const voidTags = new Set(DEFAULT_VOID_TAGS.map((tag) => tag.toLowerCase()));
  addAll(voidTags, html.allowVoidTags);
  for (const tag of list(html.denyVoidTags)) {
    voidTags.delete(String(tag).toLowerCase());
  }

  const attrs = attributeSets();
  if (html.onlyAttributes !== undefined) {
    attrs.global.clear();
    attrs.aria.clear();
    attrs.byTag.clear();
  }
  applyAttributes(attrs, html.allowAttributes);
  applyAttributes(attrs, html.onlyAttributes);

  for (const name of list(html.denyAttributes)) {
    const key = String(name).toLowerCase();
    attrs.global.delete(key);
    attrs.aria.delete(key);
    for (const set of attrs.byTag.values()) {
      set.delete(key);
    }
  }

  const styles = new Set(DEFAULT_STYLE_PROPS.map((name) => name.toLowerCase()));
  if (html.onlyStyles !== undefined) {
    styles.clear();
  }
  addAll(styles, html.allowStyles ?? html.styles);
  addAll(styles, html.onlyStyles);
  for (const name of list(html.denyStyles)) {
    styles.delete(String(name).toLowerCase());
  }

  const schemes = new Set(
    list(html.allowSchemes ?? html.schemes ?? DEFAULT_SCHEMES).map((value) => String(value).toLowerCase()),
  );
  const imageSchemes = new Set(
    list(html.allowImageSchemes ?? DEFAULT_IMAGE_SCHEMES).map((value) => String(value).toLowerCase()),
  );
  for (const scheme of list(html.denySchemes)) {
    const key = String(scheme).toLowerCase();
    schemes.delete(key);
    imageSchemes.delete(key);
  }

  return {
    enabled: true,
    tags,
    dropTags,
    voidTags,
    blockTags,
    attrs,
    styles,
    schemes,
    imageSchemes,
    allowRelative: html.allowRelative !== false,
    allowClasses: html.allowClasses !== false,
    allowInlineStyles: html.allowInlineStyles !== false,
    booleanAttributes: new Set(['open', ...list(html.booleanAttributes).map((name) => String(name).toLowerCase())]),
    maxBytes: Number.isFinite(html.maxBytes) ? html.maxBytes : 524288,
  };
}

export const defaultPolicy = normalizePolicy();
