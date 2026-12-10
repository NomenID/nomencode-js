import { utf8Length } from './escape.js';

const PROTECT = /(?:<offnomen\b[^>]*>[\s\S]*?<\/offnomen>|\{code\}[\s\S]*?\{\/code\}|^::code[^\n]*\n[\s\S]*?^::end[^\n]*|^```[^\n]*\n[\s\S]*?^```[^\n]*|^~~~[^\n]*\n[\s\S]*?^~~~[^\n]*|\\[\s\S])/my;

export class TemplateError extends Error {
  constructor(message, code = 'template') {
    super(message);
    this.name = 'TemplateError';
    this.code = code;
  }
}

export class Templates {
  constructor({ maxDepth = 16, resolve = null } = {}) {
    this.maxDepth = Math.max(1, Math.min(32, Number(maxDepth) || 16));
    this.resolve = resolve;
    this.calls = 0;
    this.bytes = 0;
  }

  expand(text, context = {}) {
    if (utf8Length(text) > 1048576) {
      throw new TemplateError('NomenCode input exceeds 1 MiB.', 'limit');
    }

    return this.walk(text, {}, context, 0);
  }

  walk(text, params, context, depth) {
    if (depth >= this.maxDepth || ++this.calls > 512) {
      throw new TemplateError('NomenCode template expansion limit reached.', 'limit');
    }

    let out = '';
    let index = 0;

    while (index < text.length) {
      PROTECT.lastIndex = index;
      const protectedMatch = PROTECT.exec(text);
      if (protectedMatch && protectedMatch.index === index) {
        out += protectedMatch[0];
        index += protectedMatch[0].length;
        continue;
      }

      if (text.slice(index, index + 2) !== '{{') {
        out += text[index++];
        continue;
      }

      const width = text.startsWith('{{{', index) ? 3 : 2;
      const end = Templates.end(text, index, width);
      if (end === null) {
        out += text[index++];
        continue;
      }

      const raw = text.slice(index, end + width);
      const parts = Templates.split(text.slice(index + width, end));
      const name = (parts.shift() ?? '').trim();

      if (width === 3 && depth > 0) {
        const value = Object.prototype.hasOwnProperty.call(params, name)
          ? params[name]
          : parts.join('|');
        out += this.walk(String(value ?? ''), params, context, depth + 1);
      } else if (width === 3) {
        out += raw;
      } else if (name === '' || name.startsWith('#')) {
        out += raw;
      } else {
        const expanded = this.walk(name, params, context, depth + 1);
        const source = this.resolve ? this.resolve(expanded, context) : null;
        if (typeof source !== 'string') {
          out += raw;
        } else {
          const args = {};
          let position = 1;
          for (const part of parts) {
            const equals = part.indexOf('=');
            let key;
            let value;
            if (equals !== -1) {
              key = part.slice(0, equals).trim();
              value = part.slice(equals + 1);
            } else {
              key = String(position++);
              value = part;
            }
            args[key] = this.walk(value.trim(), params, context, depth + 1);
          }
          out += this.walk(source, args, context, depth + 1);
        }
      }

      index = end + width;
      if (utf8Length(out) > 1048576) {
        throw new TemplateError('NomenCode expanded output exceeds 1 MiB.', 'limit');
      }
    }

    this.bytes += utf8Length(out);
    if (this.bytes > 4194304) {
      throw new TemplateError('NomenCode expansion budget exceeded.', 'limit');
    }

    return out;
  }

  static end(text, start, width) {
    const stack = [width];

    for (let index = start + width; index < text.length;) {
      if (text[index] === '\\') {
        index += 2;
      } else if (text.slice(index, index + 2) === '{{') {
        const next = text.startsWith('{{{', index) ? 3 : 2;
        stack.push(next);
        index += next;
      } else if (text.slice(index, index + stack[stack.length - 1]) === '}'.repeat(stack[stack.length - 1])) {
        const close = stack.pop();
        if (stack.length === 0) {
          return index;
        }
        index += close;
      } else {
        index++;
      }
    }

    return null;
  }

  static split(text) {
    const parts = [];
    let start = 0;

    for (let index = 0; index < text.length; index++) {
      if (text[index] === '\\') {
        index++;
      } else if (text.slice(index, index + 2) === '{{') {
        const width = text.startsWith('{{{', index) ? 3 : 2;
        const end = Templates.end(text, index, width);
        if (end !== null) {
          index = end + width - 1;
        }
      } else if (text[index] === '|') {
        parts.push(text.slice(start, index));
        start = index + 1;
      }
    }

    parts.push(text.slice(start));
    return parts;
  }
}

export function createTemplateResolver(options) {
  const config = options.templates;
  if (config === false || config === null) {
    return null;
  }

  if (typeof config === 'function') {
    return (name, context) => config(name, context);
  }

  if (typeof config !== 'object') {
    return null;
  }

  if (typeof config.resolve === 'function') {
    return (name, context) => config.resolve(name, context);
  }

  if (config.map && typeof config.map === 'object') {
    return (name) => (Object.prototype.hasOwnProperty.call(config.map, name) ? config.map[name] : null);
  }

  return null;
}

export function templateMaxDepth(options) {
  const config = options.templates;
  if (config && typeof config === 'object' && config.maxDepth !== undefined) {
    return config.maxDepth;
  }
  return 16;
}
