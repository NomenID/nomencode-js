import { block as htmlBlockStart } from './html.js';

const DEFAULT_DIRECTIVES = {
  title: { bare: false, strip: true, inline: true },
  description: { bare: false, strip: true, inline: true },
};

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildDirectiveDefs(options = {}) {
  if (options.directives === false) {
    return {};
  }

  const config = options.directives && typeof options.directives === 'object' ? options.directives : {};
  const defs = {};

  if (config.only === undefined) {
    for (const [name, def] of Object.entries(DEFAULT_DIRECTIVES)) {
      defs[name] = { ...def };
    }
  }

  for (const name of config.only ?? config.allow ?? []) {
    const key = String(name).toLowerCase();
    if (/^[a-z][a-z0-9_-]*$/.test(key)) {
      defs[key] = defs[key] ?? { bare: false, strip: true, inline: false };
    }
  }

  for (const name of config.bare ?? []) {
    const key = String(name).toLowerCase();
    if (defs[key]) {
      defs[key].bare = true;
    }
  }

  if (config.strip && typeof config.strip === 'object') {
    for (const [name, value] of Object.entries(config.strip)) {
      const key = String(name).toLowerCase();
      if (defs[key]) {
        defs[key].strip = value !== false;
      }
    }
  }

  if (config.redirect) {
    defs.redirect = { bare: false, strip: true, inline: false };
  }

  return defs;
}

export function parseArgs(raw) {
  const named = {};
  const positional = [];

  for (const part of String(raw).replace(/^\|/, '').split('|')) {
    const value = part.trim();
    if (value === '') {
      continue;
    }

    const match = /^([a-z][a-z0-9_-]*)\s*=\s*([\s\S]*)$/i.exec(value);
    if (match) {
      let item = match[2].trim();
      if (item.length >= 2) {
        const first = item[0];
        const last = item[item.length - 1];
        if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
          item = item.slice(1, -1);
        }
      }
      named[match[1].toLowerCase()] = item;
      continue;
    }

    positional.push(value);
  }

  return { named, positional };
}

export function parseDirectives(text, defs, policy) {
  const directives = [];
  const out = [];
  const lines = String(text).split(/\r\n|\r|\n|\u2028|\u2029/);
  const bare = Object.entries(defs)
    .filter(([, definition]) => definition.bare)
    .map(([name]) => name);

  let inFence = false;
  let inCode = false;
  let inHtmlBlock = false;
  let inHtml = null;

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const trimmed = line.trim();

    if (inHtmlBlock) {
      if (/^::end\s*$/.test(trimmed)) {
        inHtmlBlock = false;
      }
      out.push(line);
      continue;
    }

    if (inHtml !== null) {
      if ((inHtml === 'blank' && trimmed === '')
        || (inHtml === 'pre' && /<\/pre\s*>/i.test(line))
        || (inHtml === 'comment' && line.includes('-->'))) {
        inHtml = null;
      }
      out.push(line);
      continue;
    }

    if (inCode) {
      if (/^::end\s*$/.test(trimmed)) {
        inCode = false;
      }
      out.push(line);
      continue;
    }

    if (/^::code(?:\s|$)/.test(trimmed)) {
      inCode = true;
      out.push(line);
      continue;
    }

    if (/^::html\s*$/.test(trimmed)) {
      inHtmlBlock = true;
      out.push(line);
      continue;
    }

    if (/^(```|~~~)/.test(trimmed)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }

    if (inFence) {
      out.push(line);
      continue;
    }

    if (policy.enabled) {
      const block = htmlBlockStart(line, policy);
      if (block !== null) {
        inHtml = block.end === 'line' ? null : block.end;
        out.push(line);
        continue;
      }
    }

    let name = null;
    let rawArgs = '';

    if (!/^( {4}|\t)/.test(line)) {
      const at = /^@([a-z][a-z0-9_.-]*)(.*)$/i.exec(trimmed);
      if (at) {
        name = at[1].toLowerCase();
        rawArgs = at[2];
      } else {
        for (const candidate of bare) {
          if (new RegExp('^' + escapeRegExp(candidate) + '(\\||$)', 'i').test(trimmed)) {
            name = candidate;
            rawArgs = trimmed.slice(candidate.length);
            break;
          }
        }
      }
    }

    if (name !== null && defs[name] && (rawArgs === '' || rawArgs.startsWith('|') || defs[name].inline)) {
      const args = parseArgs(rawArgs);
      directives.push({
        name,
        args: args.named,
        positional: args.positional,
        raw: trimmed,
        line: index + 1,
      });

      if (defs[name].strip) {
        continue;
      }
    }

    out.push(line);
  }

  return { text: out.join('\n'), directives };
}

export function firstDirective(parsed, name) {
  for (const directive of parsed.directives ?? []) {
    if (directive.name === name) {
      return directive;
    }
  }
  return null;
}

export function redirectCode(value) {
  const normalized = typeof value === 'string' ? value.toLowerCase().trim() : value;

  if (normalized === '301' || normalized === 'permanent' || normalized === 301) {
    return 301;
  }
  if (normalized === '302' || normalized === 'temporary' || normalized === 302) {
    return 302;
  }
  return null;
}

export function safeRedirectTarget(target) {
  const value = String(target).trim();
  if (value === '' || /^[\\/]{2}/.test(value) || /[\x00-\x1f\x7f]/.test(value)) {
    return false;
  }

  const match = /^([a-z][a-z0-9+.-]*):/i.exec(value);
  if (match) {
    return ['http', 'https'].includes(match[1].toLowerCase());
  }

  return value.startsWith('/') || value.startsWith('#') || value.startsWith('?');
}

export function readRedirect(parsed, options = {}) {
  const directive = firstDirective(parsed, 'redirect');
  if (directive === null) {
    return null;
  }

  const args = directive.args ?? {};
  const positional = [...(directive.positional ?? [])];

  let target = String(args.target ?? '').trim();
  if (target === '' && positional.length > 0) {
    target = String(positional.shift()).trim();
  }

  if (target === '') {
    return null;
  }

  let status = null;
  for (const [key, value] of Object.entries(args)) {
    if (key.toLowerCase() === 'target') {
      continue;
    }
    status = redirectCode(value) ?? status;
  }
  for (const value of positional) {
    status = redirectCode(value) ?? status;
  }

  status = status ?? options.defaultStatus ?? 301;
  if (![301, 302].includes(status)) {
    status = 301;
  }

  const validator = options.validator;
  if (typeof validator === 'function' && !validator(target, status, options.context)) {
    return null;
  }
  if (!safeRedirectTarget(target)) {
    return null;
  }

  return { target, status };
}
