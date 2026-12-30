import { escapeHtml } from './escape.js';
import { defaultPolicy } from './policy.js';
import { cleanUrlValue, tag as htmlTag } from './html.js';

const TAG_ALIASES = {
  b: 'strong',
  strong: 'strong',
  i: 'em',
  em: 'em',
  u: 'u',
  s: 'del',
  del: 'del',
  sub: 'sub',
  sup: 'sup',
  mark: 'mark',
  small: 'small',
};

const NATIVE_TAGS = new Set([...Object.keys(TAG_ALIASES), 'code']);
const NATIVE_FUNCTIONS = new Set(['link', 'url', 'img']);

const HTML_PATTERN = /<!-->|<!--->|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<![A-Za-z][^>]*>|<\/[A-Za-z][A-Za-z0-9-]*\s*>|<[A-Za-z][A-Za-z0-9-]*(?:\s+[A-Za-z_:][A-Za-z0-9_.:-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/g;

function asciiLetter(char) {
  return char !== undefined && /[A-Za-z]/.test(char);
}

function redLinkHref(target) {
  if (target === '' || target.startsWith('/') || target.startsWith('\\')) {
    return '?nc-redlink=1';
  }
  const hash = target.indexOf('#');
  if (hash !== -1) {
    return target.slice(0, hash) + '?nc-redlink=1' + target.slice(hash);
  }
  return target + (target.includes('?') ? '&' : '?') + 'nc-redlink=1';
}

export class Inline {
  constructor(state, depth = 0) {
    this.state = state;
    this.depth = depth;
    this.tokens = new Map();
    this.sequence = 0;
  }

  render(value) {
    let text = String(value);

    if (this.depth > 4) {
      return escapeHtml(text);
    }

    text = text.replace(/\r\n|\r|\x00/g, (match) => (match === '\r\n' || match === '\r' ? '\n' : ''));
    text = this.protectOffnomen(text);
    text = this.protectBackslash(text);
    text = this.protectNative(text);

    const stack = [];
    if (this.state.policy.enabled) {
      text = this.protectHtml(text, stack);
    }

    text = this.applySymbols(text);
    text = escapeHtml(text);
    text = text.replace(/\n/g, ' ');

    for (let index = stack.length - 1; index >= 0; index--) {
      text += '</' + stack[index] + '>';
    }

    if (this.tokens.size > 0) {
      text = text.replace(/\x01NCI\d+\x01/g, (token) => this.tokens.get(token) ?? token);
    }

    return text;
  }

  protectOffnomen(text) {
    return text.replace(/<offnomen\b[^>]*>([\s\S]*?)<\/offnomen>/gi, (_match, inner) => this.token(escapeHtml(inner)));
  }

  protectBackslash(text) {
    return text.replace(/\\([\\`*_{}\[\]()#+\-.!~|<>])(?!\n)/g, (_match, char) => this.token(escapeHtml(char)));
  }

  protectHtml(text, stack) {
    return text.replace(HTML_PATTERN, (raw) => {
      if (raw[1] === '!' || raw[1] === '?') {
        return '';
      }

      const info = htmlTag(raw, this.state.policy);
      if (info === null) {
        return this.token(escapeHtml(raw));
      }

      if (info.kind === 'close') {
        if (stack[stack.length - 1] !== info.name) {
          return this.token(escapeHtml(raw));
        }
        stack.pop();
      } else if (info.kind === 'open') {
        stack.push(info.name);
      }

      return this.token(info.html);
    });
  }

  protectNative(value) {
    let out = '';
    let index = 0;
    const text = String(value);

    while (index < text.length) {
      if (text[index] !== '{') {
        out += text[index++];
        continue;
      }

      if (!asciiLetter(text[index + 1])) {
        out += '{';
        index++;
        continue;
      }

      const parsed = this.parseBrace(text, index);
      if (parsed === null) {
        out += '{';
        index++;
        continue;
      }

      out += this.token(parsed.html);
      index = parsed.next;
    }

    return out;
  }

  parseBrace(text, start) {
    const closing = this.closingBrace(text, start);
    if (closing === null) {
      return null;
    }

    const body = text.slice(start + 1, closing);
    if (body === '') {
      return null;
    }

    if (body === 'br') {
      return { html: '<br>', next: closing + 1 };
    }

    const fn = /^([a-z][a-z0-9-]*)\s*:\s*([\s\S]*)$/i.exec(body);
    if (fn) {
      const name = fn[1].toLowerCase();
      if (!this.hasFunction(name)) {
        this.state.diagnostic('unknown-function', "Unknown function '" + name + "'");
        return null;
      }
      const html = this.nativeFunction(name, this.args(fn[2]));
      if (html === null) {
        return null;
      }
      return { html, next: closing + 1 };
    }

    const tagMatch = /^([a-z][a-z0-9-]*)$/i.exec(body);
    if (!tagMatch) {
      return null;
    }

    const name = tagMatch[1].toLowerCase();
    if (!this.isNativeTag(name)) {
      if (!this.hasFunction(name)) {
        this.state.diagnostic('unknown-tag', "Unknown tag '" + name + "'");
        return null;
      }
      const html = this.nativeFunction(name, []);
      return html === null ? null : { html, next: closing + 1 };
    }

    const end = this.closingTag(text, start, name);
    if (end === null) {
      if (!this.hasFunction(name)) {
        this.state.diagnostic('unclosed-tag', "Unclosed tag '" + name + "'");
        return null;
      }
      const html = this.nativeFunction(name, []);
      return html === null ? null : { html, next: closing + 1 };
    }

    const open = '{' + name + '}';
    const close = '{/' + name + '}';
    const inner = text.slice(start + open.length, end);
    const html = this.nativeTag(name, inner);
    if (html === null) {
      return null;
    }

    return { html, next: end + close.length };
  }

  closingBrace(text, start) {
    let depth = 1;

    for (let index = start + 1; index < text.length; index++) {
      if (text[index] === '{') {
        depth++;
      } else if (text[index] === '}') {
        depth--;
        if (depth === 0) {
          return index;
        }
      }
    }

    return null;
  }

  closingTag(text, start, name) {
    const open = '{' + name + '}';
    const close = '{/' + name + '}';
    let depth = 1;
    let position = start + open.length;

    while (position < text.length) {
      const next = text.indexOf('{', position);
      if (next === -1) {
        return null;
      }

      if (text.startsWith(open, next)) {
        depth++;
        position = next + open.length;
        continue;
      }
      if (text.startsWith(close, next)) {
        depth--;
        if (depth === 0) {
          return next;
        }
        position = next + close.length;
        continue;
      }

      position = next + 1;
    }

    return null;
  }

  nativeTag(name, inner) {
    if (TAG_ALIASES[name]) {
      const tag = TAG_ALIASES[name];
      return '<' + tag + '>' + this.inner(inner) + '</' + tag + '>';
    }

    if (name === 'code') {
      return '<code>' + escapeHtml(inner) + '</code>';
    }

    const handler = this.state.options.tags && this.state.options.tags[name];
    if (typeof handler !== 'function') {
      return null;
    }

    try {
      return this.extensionResult(handler(inner, this.state.context));
    } catch (error) {
      this.state.diagnostic('tag-error', 'Tag ' + name + ' failed: ' + error.message);
      return null;
    }
  }

  nativeFunction(name, args) {
    if (name === 'link') {
      const target = (args[0] ?? '').trim();
      if (target === '') {
        return null;
      }
      const label = (args[1] ?? '').trim() !== ''
        ? this.inner(args[1])
        : escapeHtml(target);
      const url = this.state.resolveLink(target, this.state.context);

      if (url === null) {
        return '<a href="' + escapeHtml(redLinkHref(target))
          + '" class="nc-redlink">' + label + '</a>';
      }

      return '<a href="' + escapeHtml(url) + '" class="nc-internal">' + label + '</a>';
    }

    if (name === 'url') {
      const raw = (args[0] ?? '').trim();
      const url = this.cleanUrl(raw, false);
      if (url === null) {
        return null;
      }
      const label = (args[1] ?? '').trim() !== '' ? this.inner(args[1]) : escapeHtml(raw);

      return '<a href="' + url + '" rel="noopener">' + label + '</a>';
    }

    if (name === 'img') {
      const url = this.cleanUrl((args[0] ?? '').trim(), true);
      if (url === null) {
        return null;
      }
      const alt = escapeHtml(args[1] ?? '');

      return '<img src="' + url + '" alt="' + alt + '">';
    }

    const handler = this.state.options.functions && this.state.options.functions[name];
    if (typeof handler !== 'function') {
      return null;
    }

    try {
      return this.extensionResult(handler(args, this.state.context));
    } catch (error) {
      this.state.diagnostic('function-error', 'Function ' + name + ' failed: ' + error.message);
      return null;
    }
  }

  hasFunction(name) {
    return NATIVE_FUNCTIONS.has(name)
      || (this.state.options.functions !== undefined
        && Object.prototype.hasOwnProperty.call(this.state.options.functions, name));
  }

  isNativeTag(name) {
    return NATIVE_TAGS.has(name)
      || (this.state.options.tags !== undefined
        && typeof this.state.options.tags[name] === 'function');
  }

  inner(text) {
    return new Inline(this.state, this.depth + 1).render(text);
  }

  extensionResult(result) {
    if (result && typeof result === 'object' && typeof result.html === 'string') {
      return result.html;
    }
    if (typeof result === 'string') {
      return escapeHtml(result);
    }
    return null;
  }

  args(raw) {
    return String(raw).split('|').map((value) => value.trim());
  }

  cleanUrl(value, image) {
    const url = cleanUrlValue(value, image, this.state.policy);
    if (url === null) {
      return null;
    }
    if (!url.startsWith('/') && !url.startsWith('#') && !url.startsWith('?') && !/^[a-z][a-z0-9+.-]*:/i.test(url)) {
      return null;
    }
    return escapeHtml(url);
  }

  applySymbols(value) {
    const symbols = this.state.options.symbols;
    if (!symbols || typeof symbols !== 'object') {
      return value;
    }

    const keys = Object.keys(symbols).sort((a, b) => b.length - a.length);
    if (keys.length === 0) {
      return value;
    }

    const pattern = new RegExp(keys.map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
    return String(value).replace(pattern, (match) => String(symbols[match]));
  }

  token(html) {
    const key = '\x01NCI' + this.sequence++ + '\x01';
    this.tokens.set(key, html);
    return key;
  }
}

export function createInlineState(options, policy, resolveLink, diagnostic, context) {
  return {
    options,
    policy: policy ?? defaultPolicy,
    resolveLink,
    diagnostic,
    context: context ?? {},
  };
}
