import { decodeEntities, escapeHtml, utf8Length } from './escape.js';
import { defaultPolicy, normalizePolicy } from './policy.js';

const TAG_PATTERN = /^<([A-Za-z][A-Za-z0-9-]*)((?:\s+[A-Za-z_:][A-Za-z0-9_.:-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>$/s;
const CLOSE_PATTERN = /^<\/\s*([A-Za-z][A-Za-z0-9-]*)\s*>$/;
const ATTR_PATTERN = /([A-Za-z_:][A-Za-z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/gs;

function policyFor(options) {
  if (options && options.enabled === false) {
    return { ...defaultPolicy, enabled: false };
  }
  if (options && options.tags instanceof Set) {
    return options;
  }
  return options ? normalizePolicy(options) : defaultPolicy;
}

function cleanText(value) {
  const text = value.replace(/[\x00-\x1f\x7f]+/g, ' ').trim();
  if (text === '' || utf8Length(text) > 512) {
    return null;
  }
  return text;
}

function cleanSpan(value) {
  const text = value.trim();
  if (!/^\d{1,3}$/.test(text)) {
    return null;
  }
  const number = Number(text);
  return number > 0 && number <= 1000 ? text : null;
}

export function cleanUrlValue(value, image, policy) {
  const url = decodeEntities(value).replace(/[\x00-\x1f\x7f]/g, '').trim();
  if (url === '' || /^[\\/]{2}/.test(url)) {
    return null;
  }

  const match = /^([a-z][a-z0-9+.-]*):/i.exec(url);
  if (match) {
    const scheme = match[1].toLowerCase();
    if (scheme === 'data') {
      return image && /^data:image\/(png|jpe?g|gif|webp|avif);/i.test(url) ? url : null;
    }
    const allowed = image ? policy.imageSchemes : policy.schemes;
    return allowed.has(scheme) ? url : null;
  }

  if (!policy.allowRelative) {
    return null;
  }

  return url;
}

const URL_ATTRIBUTES = new Set([
  'action', 'background', 'cite', 'formaction', 'href', 'poster', 'src', 'srcset', 'xlink:href',
]);

const IMAGE_ATTRIBUTES = new Set(['background', 'poster', 'src', 'srcset', 'xlink:href']);

function cleanSrcset(value, policy) {
  const out = [];

  for (const candidate of value.split(',')) {
    const parts = candidate.trim().split(/\s+/);
    if (parts.length === 0 || parts[0] === '') {
      continue;
    }
    const url = cleanUrlValue(parts[0], true, policy);
    if (url === null) {
      continue;
    }
    out.push([url, ...parts.slice(1)].join(' '));
  }

  return out.length === 0 ? null : out.join(', ');
}

function cleanStyle(value, policy) {
  const out = [];

  for (const declaration of value.split(';')) {
    const parts = declaration.split(':');
    if (parts.length < 2) {
      continue;
    }

    const property = parts.shift().trim().toLowerCase();
    const propertyValue = parts.join(':').trim();
    if (!policy.styles.has(property) || propertyValue === '') {
      continue;
    }
    if (/[<>{}]|javascript:|expression|url\s*\(|@import|behavior/i.test(propertyValue)) {
      continue;
    }
    if (!/^[#a-zA-Z0-9%.,\s()\-\/+]+$/.test(propertyValue)) {
      continue;
    }

    out.push(property + ':' + propertyValue);
  }

  return out.length === 0 ? null : out.join(';');
}

function cleanAttribute(tag, name, value, policy) {
  if (name.startsWith('on')) {
    return null;
  }

  const global = policy.attrs.global.has(name);
  const aria = policy.attrs.aria.has(name);
  const specific = policy.attrs.byTag.get(tag);
  if (!global && !aria && !(specific && specific.has(name))) {
    return null;
  }

  if ((value === null || value === '') && policy.booleanAttributes.has(name)) {
    return false;
  }
  if (name === 'open' && tag === 'details') {
    return false;
  }
  if (name === 'srcset') {
    return cleanSrcset(value ?? '', policy);
  }
  if (URL_ATTRIBUTES.has(name)) {
    return cleanUrlValue(value ?? '', IMAGE_ATTRIBUTES.has(name), policy);
  }

  switch (name) {
    case 'class': {
      if (!policy.allowClasses) {
        return null;
      }
      const text = (value ?? '').trim();
      return /^[A-Za-z0-9_\-\s]+$/.test(text) && text !== '' ? text : null;
    }
    case 'id':
      return /^[A-Za-z0-9_-]{1,64}$/.test(value ?? '') ? value : null;
    case 'style':
      return policy.allowInlineStyles ? cleanStyle(value ?? '', policy) : null;
    case 'width':
    case 'height': {
      const text = (value ?? '').trim();
      return /^\d{1,5}%?$/.test(text) ? text : null;
    }
    case 'colspan':
    case 'rowspan':
    case 'span':
      return cleanSpan(value ?? '');
    case 'scope':
      return ['row', 'col', 'rowgroup', 'colgroup'].includes(value ?? '') ? value : null;
    case 'align':
      return ['left', 'center', 'right', 'justify'].includes(value ?? '') ? value : null;
    case 'dir':
      return ['ltr', 'rtl', 'auto'].includes(value ?? '') ? value : null;
    case 'start': {
      const text = (value ?? '').trim();
      return /^-?\d{1,6}$/.test(text) ? text : null;
    }
    case 'type':
      return ['1', 'a', 'A', 'i', 'I'].includes(value ?? '') ? value : null;
    case 'lang':
      return /^[A-Za-z]{1,8}(?:-[A-Za-z0-9]{1,8})*$/.test(value ?? '') ? value : null;
    case 'datetime': {
      const text = (value ?? '').trim();
      return /^[0-9T:+\-.Z ]{1,64}$/.test(text) ? text : null;
    }
    case 'role':
      return /^[A-Za-z][A-Za-z0-9 -]{0,63}$/.test(value ?? '') ? value : null;
    default:
      return cleanText(value ?? '');
  }
}

function parseTag(raw, policy) {
  const text = raw.trim();
  const close = CLOSE_PATTERN.exec(text);
  if (close) {
    const name = close[1].toLowerCase();
    const allowed = policy.tags.has(name) && !policy.voidTags.has(name);
    return {
      name,
      kind: 'close',
      html: allowed ? '</' + name + '>' : null,
      allowed,
    };
  }

  const match = TAG_PATTERN.exec(text);
  if (!match) {
    return null;
  }

  const name = match[1].toLowerCase();
  const allowed = policy.tags.has(name);
  if (!allowed) {
    return { name, kind: match[3] === '/' ? 'void' : 'open', html: null, allowed: false };
  }

  const attributes = new Map();
  const attrText = match[2] ?? '';
  ATTR_PATTERN.lastIndex = 0;

  for (const found of attrText.matchAll(ATTR_PATTERN)) {
    const attrName = found[1].toLowerCase();
    const value = found[2] ?? found[3] ?? found[4] ?? null;
    const clean = cleanAttribute(name, attrName, value, policy);
    if (clean !== null) {
      attributes.set(attrName, clean);
    }
  }

  let html = '<' + name;
  for (const [attrName, value] of attributes) {
    html += value === false ? ' ' + attrName : ' ' + attrName + '="' + escapeHtml(value) + '"';
  }
  if (name === 'a' && attributes.has('href')) {
    html += ' rel="noopener nofollow"';
  }
  if (name === 'img') {
    html += ' loading="lazy"';
  }
  html += '>';

  if (policy.voidTags.has(name)) {
    return { name, kind: 'void', html, allowed: true };
  }
  if (match[3] === '/') {
    return { name, kind: 'void', html: html + '</' + name + '>', allowed: true };
  }

  return { name, kind: 'open', html, allowed: true };
}

export function tag(raw, options) {
  const policy = policyFor(options);
  if (!policy.enabled) {
    return null;
  }
  const parsed = parseTag(String(raw), policy);
  return parsed && parsed.allowed ? { name: parsed.name, kind: parsed.kind, html: parsed.html } : null;
}

export function block(line, options) {
  const policy = policyFor(options);
  if (!policy.enabled) {
    return null;
  }

  if (/^\s{0,3}<!--/.test(line)) {
    return { tag: '!--', end: 'comment' };
  }

  const match = /^\s{0,3}<\/?([A-Za-z][A-Za-z0-9-]*)(?=\s|\/?>)/.exec(line);
  if (!match) {
    return null;
  }

  const name = match[1].toLowerCase();
  if (!policy.blockTags.has(name)) {
    return null;
  }

  return {
    tag: name,
    end: name === 'pre' ? 'pre' : policy.voidTags.has(name) ? 'line' : 'blank',
  };
}

function tagEnd(source, start) {
  let quote = null;
  for (let index = start + 1; index < source.length; index++) {
    const char = source[index];
    if (quote) {
      if (char === quote) {
        quote = null;
      }
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === '>') {
      return index;
    }
  }
  return -1;
}

function markupAt(source, index, policy) {
  if (source.startsWith('<!--', index)) {
    const end = source.indexOf('-->', index + 4);
    return end === -1 ? null : { kind: 'declaration', consumed: end + 3 };
  }
  if (source.startsWith('<![CDATA[', index)) {
    const end = source.indexOf(']]>', index + 9);
    return end === -1 ? null : { kind: 'declaration', consumed: end + 3 };
  }
  if (source[index + 1] === '!') {
    if (!/[A-Za-z]/.test(source[index + 2] ?? '')) {
      return null;
    }
    const end = source.indexOf('>', index + 2);
    return end === -1 ? null : { kind: 'declaration', consumed: end + 1 };
  }
  if (source.startsWith('<?', index)) {
    const end = source.indexOf('?>', index + 2);
    return end === -1 ? null : { kind: 'declaration', consumed: end + 2 };
  }

  if (source[index + 1] === '/') {
    const end = tagEnd(source, index);
    if (end === -1) {
      return null;
    }
    const raw = source.slice(index, end + 1);
    const parsed = parseTag(raw, policy);
    if (!parsed) {
      return null;
    }
    return {
      kind: parsed.allowed ? 'close' : 'close',
      name: parsed.name,
      html: parsed.allowed ? parsed.html : null,
      allowed: parsed.allowed,
      selfClosing: false,
      consumed: end + 1 - index,
    };
  }

  if (!/[A-Za-z]/.test(source[index + 1] ?? '')) {
    return null;
  }

  const end = tagEnd(source, index);
  if (end === -1) {
    return null;
  }

  const raw = source.slice(index, end + 1);
  const parsed = parseTag(raw, policy);
  if (!parsed) {
    return null;
  }

  return {
    kind: parsed.kind,
    name: parsed.name,
    html: parsed.allowed ? parsed.html : null,
    allowed: parsed.allowed,
    selfClosing: parsed.kind === 'void',
    consumed: end + 1 - index,
  };
}

function skipElement(source, position, name) {
  let depth = 1;
  let index = position;

  while (index < source.length) {
    const open = source.indexOf('<', index);
    if (open === -1) {
      return source.length;
    }

    if (source[open + 1] === '/') {
      const end = tagEnd(source, open);
      if (end === -1) {
        return source.length;
      }
      const raw = source.slice(open, end + 1);
      const parsed = parseTag(raw, defaultPolicy);
      if (parsed && parsed.name === name && parsed.kind === 'close') {
        depth--;
        if (depth === 0) {
          return end + 1;
        }
      }
      index = end + 1;
      continue;
    }

    if (/[A-Za-z]/.test(source[open + 1] ?? '')) {
      const end = tagEnd(source, open);
      if (end === -1) {
        return source.length;
      }
      const raw = source.slice(open, end + 1);
      const parsed = parseTag(raw, defaultPolicy);
      if (parsed && parsed.name === name && parsed.kind === 'open') {
        depth++;
      }
      index = end + 1;
      continue;
    }

    index = open + 1;
  }

  return source.length;
}

export function sanitize(input, options) {
  const policy = policyFor(options);
  if (!policy.enabled) {
    return '';
  }

  let html = String(input).trim();
  if (html === '' || utf8Length(html) > policy.maxBytes) {
    return '';
  }

  const stack = [];
  let out = '';
  let index = 0;

  while (index < html.length) {
    if (html[index] !== '<') {
      const next = html.indexOf('<', index);
      const end = next === -1 ? html.length : next;
      out += escapeHtml(decodeEntities(html.slice(index, end)));
      index = end;
      continue;
    }

    const markup = markupAt(html, index, policy);
    if (!markup) {
      if (html.startsWith('<!--', index) || html.startsWith('<?', index) || html.startsWith('<![CDATA[', index)) {
        break;
      }
      out += '&lt;';
      index++;
      continue;
    }

    if (markup.kind === 'declaration') {
      index += markup.consumed;
      continue;
    }

    if (markup.allowed) {
      if (markup.kind === 'close') {
        if (stack.length > 0 && stack[stack.length - 1] === markup.name) {
          stack.pop();
          out += markup.html;
        }
      } else {
        if (markup.kind === 'open' && stack.length < 64) {
          stack.push(markup.name);
        }
        out += markup.html;
      }
      index += markup.consumed;
      continue;
    }

    index += markup.consumed;
    if (markup.kind === 'open' && !markup.selfClosing && policy.dropTags.has(markup.name)) {
      index = skipElement(html, index, markup.name);
    }
  }

  while (stack.length > 0) {
    out += '</' + stack.pop() + '>';
  }

  return out.trim();
}
