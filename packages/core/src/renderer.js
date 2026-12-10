import { Blocks, headingText, slug } from './blocks.js';
import { buildDirectiveDefs, parseDirectives, readRedirect } from './directives.js';
import { decodeEntities, stripTags } from './escape.js';
import { block as htmlBlockStart, sanitize } from './html.js';
import { normalizePolicy } from './policy.js';
import { TemplateError, Templates, createTemplateResolver, templateMaxDepth } from './templates.js';

const OFFNOMEN = /<offnomen\b[^>]*>([\s\S]*?)<\/offnomen>/gi;

function normalizeOptions(options = {}) {
  const source = options ?? {};
  const policy = normalizePolicy(source);
  const templateResolver = createTemplateResolver(source);

  return {
    source,
    policy,
    directives: buildDirectiveDefs(source),
    templateResolver,
    templateDepth: templateMaxDepth(source),
    templatesEnabled: source.templates !== false && templateResolver !== null,
    links: source.links ?? {},
    context: source.context ?? {},
    onDiagnostic: typeof source.onDiagnostic === 'function' ? source.onDiagnostic : null,
    redirectStatus: Number.isFinite(source.redirectStatus)
      ? source.redirectStatus
      : Number.isFinite(source.defaultStatus) ? source.defaultStatus : 301,
    redirectOption: source.directives && typeof source.directives === 'object'
      ? source.directives.redirect
      : undefined,
  };
}

function safeLink(url, policy) {
  const value = String(url).trim();
  if (value === '' || value.startsWith('//') || /[\x00-\x1f\x7f]/.test(value)) {
    return false;
  }

  const match = /^([a-z][a-z0-9+.-]*):/i.exec(value);
  if (match) {
    return policy.schemes.has(match[1].toLowerCase());
  }

  return value.startsWith('/') || value.startsWith('#') || value.startsWith('?');
}

export function createRenderer(options = {}) {
  const config = normalizeOptions(options);

  function stateFor(context) {
    const diagnostics = [];
    const state = {
      options: config.source,
      policy: config.policy,
      context: { ...config.context, ...(context ?? {}) },
      diagnostics,
      tokens: null,
      diagnostic(code, message, extra = {}) {
        const diagnostic = { code, message, ...extra };
        diagnostics.push(diagnostic);
        if (config.onDiagnostic) {
          config.onDiagnostic(diagnostic);
        }
      },
      resolveLink(target, ctx) {
        return resolveLink(target, ctx);
      },
    };
    return state;
  }

  function parseNow(source, state, keepTokens) {
    let text = String(source ?? '');

    if (config.templatesEnabled && text.includes('{{')) {
      try {
        const templates = new Templates({
          maxDepth: config.templateDepth,
          resolve: config.templateResolver,
        });
        text = templates.expand(text, state.context);
      } catch (error) {
        state.diagnostic(
          error instanceof TemplateError ? error.code : 'template-error',
          error.message,
        );
      }
    }

    const tokens = {};
    let count = 0;
    text = text.replace(OFFNOMEN, (_match, inner) => {
      const token = '\x02NOMENCODE' + count++ + '\x03';
      tokens[token] = inner;
      return token;
    });

    const parsed = parseDirectives(text, config.directives, config.policy);

    if (!keepTokens) {
      for (const [token, raw] of Object.entries(tokens)) {
        parsed.text = parsed.text.split(token).join(raw);
      }
    }

    return {
      text: parsed.text,
      directives: parsed.directives,
      escaped: tokens,
      tokens: keepTokens ? tokens : {},
    };
  }

  function parse(source, context) {
    const state = stateFor(context);
    const parsed = parseNow(source, state, false);
    return {
      text: parsed.text,
      directives: parsed.directives,
      escaped: parsed.escaped,
      diagnostics: state.diagnostics,
    };
  }

  function render(source, context) {
    const state = stateFor(context);
    const parsed = parseNow(source, state, true);
    state.tokens = parsed.tokens;
    const html = new Blocks(state).render(parsed.text);

    return html;
  }

  function renderDetailed(source, context) {
    const state = stateFor(context);
    const parsed = parseNow(source, state, true);
    state.tokens = parsed.tokens;
    const html = new Blocks(state).render(parsed.text);

    return {
      html,
      parsed: {
        text: parsed.text,
        directives: parsed.directives,
        escaped: parsed.escaped,
      },
      diagnostics: state.diagnostics,
    };
  }

  function renderText(source, context) {
    const html = render(source, context).replace(
      /<(?:br|\/p|\/li|\/h[1-6]|\/tr|\/dd|\/dt|\/blockquote)>/gi,
      '\n',
    );
    const plain = decodeEntities(stripTags(html));
    return plain.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }

  function outline(source, context) {
    const parsed = parse(source, context);
    const anchors = new Map();
    const toc = [];

    let inCode = false;
    let inHtml = false;
    let rawEnd = null;

    for (const line of parsed.text.split('\n')) {
      const trimmed = line.trim();

      if (rawEnd !== null) {
        if ((rawEnd === 'blank' && trimmed === '')
          || (rawEnd === 'pre' && /<\/pre\s*>/i.test(line))
          || (rawEnd === 'comment' && line.includes('-->'))) {
          rawEnd = null;
        }
        continue;
      }

      if (inCode || inHtml) {
        if (/^::end\s*$/.test(trimmed)) {
          inCode = false;
          inHtml = false;
        }
        continue;
      }

      if (/^::code(?:\s|$)/.test(trimmed)) {
        inCode = true;
        continue;
      }
      if (/^::html\s*$/.test(trimmed)) {
        inHtml = true;
        continue;
      }
      if (config.policy.enabled) {
        const block = htmlBlockStart(line, config.policy);
        if (block !== null) {
          rawEnd = block.end === 'line' ? null : block.end;
          continue;
        }
      }

      const match = /^(:{2,6})\s+(.+?)\s*$/.exec(trimmed);
      if (!match) {
        continue;
      }

      const level = match[1].length;
      if (level < 2 || level > 3) {
        continue;
      }

      const text = headingText(match[2]);
      if (text === '') {
        continue;
      }

      const base = slug(text);
      let id = base;
      let index = 0;
      while (anchors.has(id)) {
        index++;
        id = base + '-' + index;
      }
      anchors.set(id, true);
      toc.push({ level, id, text });
    }

    return toc;
  }

  function resolveLink(target, context) {
    const value = String(target ?? '').trim();
    if (value === '') {
      return null;
    }

    const plugin = /^plugin:([a-z0-9_-]+)$/i.exec(value);
    if (plugin) {
      const name = plugin[1].toLowerCase();
      const links = config.links;
      let href = null;

      if (typeof links.plugins === 'function') {
        href = links.plugins(name, context);
      } else if (links.plugins && Object.prototype.hasOwnProperty.call(links.plugins, name)) {
        href = links.plugins[name];
      }

      if (href === true && typeof links.pluginHref === 'function') {
        href = links.pluginHref(name, context);
      } else if (href === true) {
        href = '/special/plugins#plugin-' + encodeURIComponent(name);
      }

      return typeof href === 'string' && safeLink(href, config.policy) ? href : null;
    }

    if (value.startsWith('//')) {
      return null;
    }

    if (value.startsWith('/') || value.startsWith('#') || value.startsWith('?')) {
      return value;
    }

    if (typeof config.links.resolve !== 'function') {
      return null;
    }

    const url = config.links.resolve(value, context);
    return typeof url === 'string' && safeLink(url, config.policy) ? url : null;
  }

  function redirect(parsed, defaultStatus) {
    const option = config.redirectOption;
    if (!option) {
      return null;
    }

    return readRedirect(parsed, {
      defaultStatus: defaultStatus ?? config.redirectStatus,
      validator: typeof option === 'function' ? option : null,
      context: config.context,
    });
  }

  return {
    options: config.source,
    policy: config.policy,
    parse,
    render,
    renderDetailed,
    renderText,
    outline,
    resolveLink,
    redirect,
  };
}

export function render(source, options) {
  return createRenderer(options).render(source);
}

export function renderDetailed(source, options) {
  return createRenderer(options).renderDetailed(source);
}

export function renderText(source, options) {
  return createRenderer(options).renderText(source);
}

export function parse(source, options) {
  return createRenderer(options).parse(source);
}

export function outline(source, options) {
  return createRenderer(options).outline(source);
}

export function redirect(parsed, options) {
  return createRenderer(options).redirect(parsed);
}

export function sanitizeHtml(source, options) {
  const policy = options && (options.enabled === false || options.tags instanceof Set)
    ? options
    : normalizePolicy(options);
  return sanitize(source, policy);
}
