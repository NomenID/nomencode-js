const HR = /^\s*::---+\s*$/;
const QUOTE = /^\s*::>\s?(.*)$/;
const LIST = /^\s*::([*#]+)\s+(.*)$/;
const TABLE = /^\s*::table\s*$/;
const HTML = /^\s*::html\s*$/;
const HEADING = /^\s*(:{2,6})\s+(.+?)\s*$/;
const CODE = /^\s*::code(?:\s+([\w#+.-]+))?\s*$/;
const END = /^\s*::end\s*$/;
const DIRECTIVE = /^\s*@([a-z][a-z0-9_.-]*)(?:\|(.*))?\s*$/i;

const BLOCK_TAGS = [
  'blockquote', 'caption', 'col', 'colgroup', 'dd', 'details', 'div', 'dl', 'dt',
  'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'li', 'ol',
  'p', 'pre', 'summary', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul',
];

const VOID_TAGS = ['br', 'col', 'hr', 'img'];

export function rawHtmlBlock(line) {
  if (/^\s{0,3}<!--/.test(line)) {
    return { tag: '!--', end: 'comment' };
  }

  const match = /^\s{0,3}<\/?([A-Za-z][A-Za-z0-9-]*)(?=\s|\/?>)/.exec(line);
  if (!match) {
    return null;
  }

  const tag = match[1].toLowerCase();
  if (!BLOCK_TAGS.includes(tag)) {
    return null;
  }

  return { tag, end: tag === 'pre' ? 'pre' : VOID_TAGS.includes(tag) ? 'line' : 'blank' };
}

function startsBlock(line) {
  return HR.test(line)
    || /^\s*::>\s?/.test(line)
    || /^\s*::[*#]+\s+/.test(line)
    || /^\s*:{2,6}\s+/.test(line)
    || /^\s*::code(?:\s|$)/.test(line)
    || TABLE.test(line)
    || HTML.test(line)
    || rawHtmlBlock(line) !== null;
}

function lineOffsets(source) {
  const offsets = [0];
  for (let index = 0; index < source.length; index++) {
    if (source[index] === '\n') {
      offsets.push(index + 1);
    }
  }
  return offsets;
}

/**
 * Split source into blocks with exact source ranges. Items cover the whole
 * source, including blank runs, so concatenating their `raw` restores it.
 */
export function parseDocument(source) {
  const text = String(source ?? '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  const offsets = lineOffsets(text);
  const items = [];

  const endOf = (lineIndex) => (lineIndex + 1 < offsets.length ? offsets[lineIndex + 1] : text.length);
  const push = (type, startLine, endLine, extra = {}) => {
    const start = offsets[startLine];
    const end = endOf(endLine - 1);
    const raw = text.slice(start, end);
    items.push({
      type,
      start,
      end,
      raw,
      hadNewline: raw.endsWith('\n'),
      ...extra,
    });
  };

  let index = 0;
  while (index < lines.length) {
    const line = lines[index];

    if (line.trim() === '') {
      let last = index;
      while (last + 1 < lines.length && lines[last + 1].trim() === '') {
        last++;
      }
      push('blank', index, last + 1);
      index = last + 1;
      continue;
    }

    if (HR.test(line)) {
      push('hr', index, index + 1);
      index++;
      continue;
    }

    const directive = DIRECTIVE.exec(line);
    if (directive) {
      push('directive', index, index + 1, {
        name: directive[1].toLowerCase(),
        args: directive[2] ?? '',
      });
      index++;
      continue;
    }

    if (QUOTE.test(line)) {
      const body = [];
      while (index < lines.length) {
        const match = QUOTE.exec(lines[index]);
        if (!match) {
          break;
        }
        body.push(match[1]);
        index++;
      }
      push('quote', index - body.length, index, { body: body.join('\n') });
      continue;
    }

    if (LIST.test(line)) {
      const start = index;
      const entries = [];
      while (index < lines.length) {
        const match = LIST.exec(lines[index]);
        if (!match) {
          break;
        }
        const parts = [match[2]];
        index++;
        while (index < lines.length
          && lines[index].trim() !== ''
          && /^\s{2,}\S/.test(lines[index])
          && !/^\s*::/.test(lines[index])) {
          parts.push(lines[index].trim());
          index++;
        }
        entries.push({
          depth: Math.min(64, match[1].length),
          ordered: match[1][0] === '#',
          text: parts.join('\n'),
        });
      }
      push('list', start, index, { entries });
      continue;
    }

    if (TABLE.test(line)) {
      const start = index;
      const body = [];
      index++;
      while (index < lines.length && !END.test(lines[index])) {
        body.push(lines[index]);
        index++;
      }
      if (index < lines.length) {
        index++;
      }
      push('table', start, index, { body: body.join('\n') });
      continue;
    }

    if (HTML.test(line)) {
      const start = index;
      const body = [];
      index++;
      while (index < lines.length && !END.test(lines[index])) {
        body.push(lines[index]);
        index++;
      }
      if (index < lines.length) {
        index++;
      }
      push('html', start, index, { body: body.join('\n') });
      continue;
    }

    if (CODE.test(line)) {
      const start = index;
      const lang = CODE.exec(line)?.[1] ?? '';
      const body = [];
      index++;
      while (index < lines.length && !END.test(lines[index])) {
        body.push(lines[index]);
        index++;
      }
      if (index < lines.length) {
        index++;
      }
      push('code', start, index, { lang, body: body.join('\n') });
      continue;
    }

    const raw = rawHtmlBlock(line);
    if (raw !== null) {
      const start = index;
      if (raw.end === 'line') {
        index++;
      } else if (raw.end === 'pre') {
        while (index < lines.length) {
          const done = /<\/pre\s*>/i.test(lines[index]);
          index++;
          if (done) {
            break;
          }
        }
      } else if (raw.end === 'comment') {
        while (index < lines.length) {
          const done = lines[index].includes('-->');
          index++;
          if (done) {
            break;
          }
        }
      } else {
        while (index < lines.length && lines[index].trim() !== '') {
          index++;
        }
      }
      push('rawhtml', start, index, { tag: raw.tag });
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      push('heading', index, index + 1, {
        level: Math.min(6, heading[1].length),
        text: heading[2],
      });
      index++;
      continue;
    }

    const start = index;
    const body = [];
    while (index < lines.length && lines[index].trim() !== '' && !startsBlock(lines[index])) {
      body.push(lines[index].replace(/^\s+/, ''));
      index++;
    }
    if (body.length === 0) {
      body.push(line.trim());
      index++;
    }
    push('paragraph', start, index, { body: body.join('\n') });
  }

  return { source: text, items };
}

export function sourceFromItems(items) {
  return items.map((item) => item.raw).join('');
}

export { startsBlock };
