const ESCAPABLE = new Set(['\\', '`', '*', '_', '{', '}', '[', ']', '(', ')', '#', '+', '-', '.', '!', '~', '|', '<', '>']);

const NATIVE = {
  b: 'b',
  strong: 'b',
  i: 'i',
  em: 'i',
  u: 'u',
  s: 's',
  del: 's',
  strike: 's',
  sub: 'sub',
  sup: 'sup',
  mark: 'mark',
  small: 'small',
  code: 'code',
};

const ALLOWED = new Set([
  'a', 'abbr', 'b', 'bdi', 'blockquote', 'br', 'caption', 'cite', 'code', 'col',
  'colgroup', 'data', 'dd', 'del', 'details', 'dfn', 'div', 'dl', 'dt', 'em',
  'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img',
  'ins', 'kbd', 'li', 'mark', 'ol', 'p', 'pre', 'q', 's', 'samp', 'small', 'span',
  'strong', 'sub', 'summary', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead',
  'time', 'tr', 'u', 'ul', 'var',
]);

const VOID = new Set(['br', 'col', 'hr', 'img']);

const GLOBAL_ATTRS = new Set(['class', 'dir', 'id', 'lang', 'style', 'title', 'role']);
const TAG_ATTRS = {
  a: ['href', 'target', 'rel'],
  img: ['src', 'alt', 'width', 'height'],
  time: ['datetime'],
  data: ['value'],
  abbr: ['title'],
  dfn: ['title'],
  ol: ['start'],
  td: ['colspan', 'rowspan'],
  th: ['colspan', 'rowspan'],
  details: ['open'],
};

function allowedAttribute(tag, name) {
  const key = name.toLowerCase();
  if (key.startsWith('on') || key.startsWith('data-nce')) {
    return false;
  }
  if (key.startsWith('aria-')) {
    return true;
  }
  if (GLOBAL_ATTRS.has(key)) {
    return true;
  }
  return (TAG_ATTRS[tag] ?? []).includes(key);
}

function safeAttributeValue(name, value) {
  const trimmed = String(value).trim();
  if (name === 'href' || name === 'src') {
    return safeUrl(trimmed) ? trimmed : null;
  }
  if (name === 'style') {
    return trimmed.replace(/url\s*\([^)]*\)/gi, '').replace(/expression\s*\(/gi, '');
  }
  return trimmed;
}

function safeUrl(value) {
  if (value === '' || value.startsWith('//')) {
    return false;
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    return /^(https?|mailto):/i.test(value);
  }
  return value.startsWith('/') || value.startsWith('#') || value.startsWith('?');
}

function splitArgs(raw) {
  return raw.split('|').map((part) => part.trim());
}

function closingBrace(source, start) {
  let depth = 1;
  for (let index = start + 1; index < source.length; index++) {
    if (source[index] === '{') {
      depth++;
    } else if (source[index] === '}') {
      depth--;
      if (depth === 0) {
        return index;
      }
    }
  }
  return -1;
}

function closingTag(source, start, name) {
  const open = '{' + name + '}';
  const close = '{/' + name + '}';
  let depth = 1;
  let position = start + open.length;

  while (position < source.length) {
    const next = source.indexOf('{', position);
    if (next === -1) {
      return -1;
    }
    if (source.slice(next, next + open.length) === open) {
      depth++;
      position = next + open.length;
      continue;
    }
    if (source.slice(next, next + close.length) === close) {
      depth--;
      if (depth === 0) {
        return next;
      }
      position = next + close.length;
      continue;
    }
    position = next + 1;
  }

  return -1;
}

function parseAttrs(raw, tag) {
  const attrs = {};
  const pattern = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;
  while ((match = pattern.exec(raw)) !== null) {
    const name = match[1].toLowerCase();
    if (name === '/' || !allowedAttribute(tag, name)) {
      continue;
    }
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    const clean = safeAttributeValue(name, value);
    if (clean !== null) {
      attrs[name] = clean;
    }
  }
  return attrs;
}

function parseBrace(source, start) {
  const closing = closingBrace(source, start);
  if (closing === -1) {
    return null;
  }

  const body = source.slice(start + 1, closing);
  if (body === '') {
    return null;
  }

  if (body === 'br') {
    return { node: { kind: 'br' }, next: closing + 1 };
  }

  if (/^\/[a-z][a-z0-9-]*$/i.test(body)) {
    return { node: { kind: 'atom', raw: source.slice(start, closing + 1) }, next: closing + 1 };
  }

  if (body.startsWith('{') && body.endsWith('}')) {
    return { node: { kind: 'atom', raw: source.slice(start, closing + 1) }, next: closing + 1 };
  }

  const fn = /^([a-z][a-z0-9-]*)\s*:\s*([\s\S]*)$/i.exec(body);
  if (fn) {
    const name = fn[1].toLowerCase();
    const args = splitArgs(fn[2]);

    if (name === 'link') {
      const target = args[0] ?? '';
      if (target === '') {
        return null;
      }
      const label = args[1] ?? '';
      return {
        node: {
          kind: 'link',
          target,
          children: label === '' ? [{ kind: 'text', text: target }] : inline(label),
        },
        next: closing + 1,
      };
    }

    if (name === 'url') {
      const url = args[0] ?? '';
      if (!safeUrl(url)) {
        return null;
      }
      const label = args[1] ?? '';
      return {
        node: {
          kind: 'url',
          url,
          children: label === '' ? [{ kind: 'text', text: url }] : inline(label),
        },
        next: closing + 1,
      };
    }

    if (name === 'img') {
      const src = args[0] ?? '';
      if (!safeUrl(src)) {
        return null;
      }
      return {
        node: { kind: 'img', src, alt: (args[1] ?? '').replace(/[|{}\n]/g, '') },
        next: closing + 1,
      };
    }

    return { node: { kind: 'atom', raw: source.slice(start, closing + 1) }, next: closing + 1 };
  }

  const tag = /^([a-z][a-z0-9-]*)$/i.exec(body);
  if (!tag) {
    return null;
  }

  const name = tag[1].toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(NATIVE, name)) {
    return { node: { kind: 'atom', raw: source.slice(start, closing + 1) }, next: closing + 1 };
  }

  const end = closingTag(source, start, name);
  if (end === -1) {
    return { node: { kind: 'atom', raw: source.slice(start, closing + 1) }, next: closing + 1 };
  }

  const inner = source.slice(start + name.length + 2, end);
  const children = name === 'code' ? [{ kind: 'text', text: inner }] : inline(inner);

  return {
    node: { kind: 'tag', name: name === 'b' || name === 'strong' ? 'b' : name, children },
    next: end + name.length + 3,
  };
}

export function parseInline(source) {
  const root = { kind: 'root', children: [] };
  const stack = [root];
  const top = () => stack[stack.length - 1];
  let text = '';
  let index = 0;

  const flush = () => {
    if (text !== '') {
      top().children.push({ kind: 'text', text });
      text = '';
    }
  };

  while (index < source.length) {
    const char = source[index];

    if (char === '\\' && index + 1 < source.length && ESCAPABLE.has(source[index + 1]) && source[index + 1] !== '\n') {
      text += source[index + 1];
      index += 2;
      continue;
    }

    if (char === '<') {
      if (source.startsWith('<!--', index)) {
        const commentEnd = source.indexOf('-->', index + 4);
        index = commentEnd === -1 ? source.length : commentEnd + 3;
        continue;
      }

      if (/^<offnomen\b/i.test(source.slice(index, index + 11))) {
        const close = source.toLowerCase().indexOf('</offnomen', index);
        if (close !== -1) {
          const closeEnd = source.indexOf('>', close);
          if (closeEnd !== -1) {
            const inner = source.slice(source.indexOf('>', index) + 1, close);
            flush();
            top().children.push({ kind: 'atom', raw: source.slice(index, closeEnd + 1), text: inner, verbatim: true });
            index = closeEnd + 1;
            continue;
          }
        }
      }

      const tag = /^<\/?([A-Za-z][A-Za-z0-9-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/.exec(source.slice(index));
      if (tag) {
        const raw = tag[0];
        const name = tag[1].toLowerCase();
        const closing = raw[1] === '/';

        if (!ALLOWED.has(name)) {
          text += raw;
          index += raw.length;
          continue;
        }

        if (closing) {
          let match = -1;
          for (let depth = stack.length - 1; depth >= 1; depth--) {
            if (stack[depth].kind === 'html' && stack[depth].tag === name) {
              match = depth;
              break;
            }
          }
          if (match === -1) {
            text += raw;
            index += raw.length;
            continue;
          }
          flush();
          stack.length = match;
          index += raw.length;
          continue;
        }

        flush();
        const node = {
          kind: 'html',
          tag: name,
          attrs: parseAttrs(tag[2] ?? '', name),
          children: [],
          void: VOID.has(name) || /\/>\s*$/.test(raw),
        };
        top().children.push(node);
        if (!node.void) {
          stack.push(node);
        }
        index += raw.length;
        continue;
      }

      text += char;
      index++;
      continue;
    }

    if (char === '{') {
      const parsed = parseBrace(source, index);
      if (parsed) {
        flush();
        top().children.push(parsed.node);
        index = parsed.next;
        continue;
      }
      text += char;
      index++;
      continue;
    }

    text += char;
    index++;
  }

  flush();
  return root.children;
}

export function inline(source) {
  return parseInline(String(source ?? ''));
}

export function nodesToDom(nodes, doc) {
  const fragment = doc.createDocumentFragment();
  appendNodes(nodes, fragment, doc);
  return fragment;
}

function appendNodes(nodes, parent, doc) {
  for (const node of nodes) {
    switch (node.kind) {
      case 'text':
        parent.appendChild(doc.createTextNode(node.text.replace(/\n/g, ' ')));
        break;
      case 'br':
        parent.appendChild(doc.createElement('br'));
        break;
      case 'tag': {
        const names = { b: 'strong', i: 'em', s: 'del', code: 'code' };
        const element = doc.createElement(names[node.name] ?? node.name);
        appendNodes(node.children, element, doc);
        parent.appendChild(element);
        break;
      }
      case 'link': {
        const element = doc.createElement('span');
        element.className = 'nce-link';
        element.setAttribute('data-nce-target', node.target);
        element.setAttribute('contenteditable', 'true');
        appendNodes(node.children, element, doc);
        parent.appendChild(element);
        break;
      }
      case 'url': {
        const element = doc.createElement('span');
        element.className = 'nce-link nce-link--url';
        element.setAttribute('data-nce-url', node.url);
        element.setAttribute('contenteditable', 'true');
        appendNodes(node.children, element, doc);
        parent.appendChild(element);
        break;
      }
      case 'img': {
        const element = doc.createElement('img');
        element.className = 'nce-image';
        element.setAttribute('data-nce-src', node.src);
        element.setAttribute('src', node.src);
        element.setAttribute('alt', node.alt ?? '');
        element.setAttribute('contenteditable', 'false');
        element.setAttribute('draggable', 'false');
        parent.appendChild(element);
        break;
      }
      case 'atom': {
        const element = doc.createElement('span');
        element.className = 'nce-atom';
        element.setAttribute('contenteditable', 'false');
        element.setAttribute('data-nce-raw', node.raw);
        element.textContent = node.text ?? node.raw;
        parent.appendChild(element);
        break;
      }
      case 'html': {
        const element = doc.createElement(node.tag);
        for (const [name, value] of Object.entries(node.attrs ?? {})) {
          element.setAttribute(name, value);
        }
        appendNodes(node.children, element, doc);
        parent.appendChild(element);
        break;
      }
      default:
        break;
    }
  }
}

function escapeSourceText(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/\|/g, '\\|')
    .replace(/</g, '\\<')
    .replace(/\n/g, ' ');
}

function cleanArg(value) {
  return String(value).replace(/[|{}\n]/g, '').trim();
}

function serializeChildren(element) {
  let out = '';
  for (const child of element.childNodes) {
    out += serializeNode(child);
  }
  return out;
}

function serializeElement(element) {
  const tag = element.tagName.toLowerCase();

  if (element.hasAttribute('data-nce-raw')) {
    return element.getAttribute('data-nce-raw');
  }

  if (element.hasAttribute('data-nce-target')) {
    const label = serializeChildren(element);
    const target = cleanArg(element.getAttribute('data-nce-target'));
    return label === '' || label === target ? '{link:' + target + '}' : '{link:' + target + '|' + label + '}';
  }

  if (element.hasAttribute('data-nce-url')) {
    const label = serializeChildren(element);
    const url = cleanArg(element.getAttribute('data-nce-url'));
    return label === '' || label === url ? '{url:' + url + '}' : '{url:' + url + '|' + label + '}';
  }

  if (element.hasAttribute('data-nce-src')) {
    const src = cleanArg(element.getAttribute('data-nce-src'));
    const alt = cleanArg(element.getAttribute('alt') ?? '');
    return alt === '' ? '{img:' + src + '}' : '{img:' + src + '|' + alt + '}';
  }

  if (element.tagName === 'BR') {
    return '{br}';
  }

  const native = NATIVE[tag];
  const hasAttrs = Array.from(element.attributes).some((attribute) => !attribute.name.startsWith('data-nce'));

  if (native && !hasAttrs) {
    if (native === 'code') {
      return '{code}' + (element.textContent ?? '') + '{/code}';
    }
    return '{' + native + '}' + serializeChildren(element) + '{/' + native + '}';
  }

  if (ALLOWED.has(tag)) {
    const attrs = Array.from(element.attributes)
      .filter((attribute) => allowedAttribute(tag, attribute.name))
      .map((attribute) => {
        const value = safeAttributeValue(attribute.name, attribute.value);
        if (value === null) {
          return '';
        }
        return ' ' + attribute.name + '="' + value.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"';
      })
      .join('');
    const open = '<' + tag + attrs + (VOID.has(tag) ? '>' : '>');
    return VOID.has(tag) ? open : open + serializeChildren(element) + '</' + tag + '>';
  }

  return serializeChildren(element);
}

function serializeNode(node) {
  if (node.nodeType === 3) {
    return escapeSourceText(node.nodeValue ?? '');
  }
  if (node.nodeType !== 1) {
    return '';
  }
  return serializeElement(node);
}

export function domToSource(root) {
  if (root.childNodes.length === 1 && root.firstChild.nodeName === 'BR') {
    return '';
  }
  return serializeChildren(root);
}

export { escapeSourceText, cleanArg, ALLOWED as INLINE_ALLOWED };
