import { decodeEntities, escapeHtml, stripTags } from './escape.js';
import { Inline } from './inline.js';
import { block as htmlBlockStart, sanitize } from './html.js';

const HR = /^\s*::---+\s*$/;
const QUOTE = /^\s*::>\s?(.*)$/;
const LIST = /^\s*::([*#]+)\s+(.*)$/;
const TABLE = /^\s*::table\s*$/;
const HTML_BLOCK = /^\s*::html\s*$/;
const HEADING = /^\s*(:{2,6})\s+(.+?)\s*$/;
const CODE = /^\s*::code(?:\s+([\w#+.-]+))?\s*$/;
const END = /^\s*::end\s*$/;

export class Blocks {
  constructor(state) {
    this.state = state;
    this.anchors = new Map();
  }

  render(value) {
    this.anchors = new Map();
    const text = String(value).replace(/\r\n|\r|\x00/g, (match) => (match === '\x00' ? '' : '\n'));
    let html = this.blocks(text.split('\n'));

    const tokens = this.state.tokens;
    if (tokens && Object.keys(tokens).length > 0) {
      html = html.replace(/\x02NOMENCODE\d+\x03/g, (token) => (
        Object.prototype.hasOwnProperty.call(tokens, token) ? escapeHtml(tokens[token]) : token
      ));
    }

    return html;
  }

  blocks(lines, depth = 0) {
    const out = [];
    let index = 0;

    while (index < lines.length) {
      const line = lines[index];

      if (line.trim() === '') {
        index++;
        continue;
      }

      if (HR.test(line)) {
        out.push('<hr>');
        index++;
        continue;
      }

      if (QUOTE.test(line)) {
        const quote = [];
        let match;
        while (index < lines.length && (match = QUOTE.exec(lines[index])) !== null) {
          quote.push(match[1]);
          index++;
        }
        out.push('<blockquote>'
          + (depth >= 64 ? this.inline(quote.join('\n')) : this.blocks(quote, depth + 1))
          + '</blockquote>');
        continue;
      }

      if (LIST.test(line)) {
        out.push(this.listBlock(lines, index));
        index = this.listBlockIndex;
        continue;
      }

      if (TABLE.test(line)) {
        const result = this.tableBlock(lines, index);
        out.push(result.html);
        index = result.next;
        continue;
      }

      if (HTML_BLOCK.test(line)) {
        const result = this.htmlBlock(lines, index);
        out.push(result.html);
        index = result.next;
        continue;
      }

      if (this.state.policy.enabled) {
        const block = htmlBlockStart(line, this.state.policy);
        if (block !== null) {
          const result = this.rawHtmlBlock(lines, index, block);
          out.push(result.html);
          index = result.next;
          continue;
        }
      }

      const heading = HEADING.exec(line);
      if (heading) {
        const level = Math.min(6, heading[1].length);
        const inline = this.inline(heading[2]);
        const id = this.anchor(headingText(heading[2]));
        out.push('<h' + level + ' id="' + id + '">' + inline + '</h' + level + '>');
        index++;
        continue;
      }

      const code = CODE.exec(line);
      if (code) {
        const lang = code[1] ?? '';
        index++;
        const content = [];
        while (index < lines.length && !END.test(lines[index])) {
          content.push(lines[index]);
          index++;
        }
        if (index < lines.length) {
          index++;
        }
        out.push(
          '<pre><code'
            + (lang !== '' ? ' class="language-' + escapeHtml(lang) + '"' : '')
            + '>'
            + escapeHtml(content.join('\n'))
            + '</code></pre>',
        );
        continue;
      }

      const paragraph = [];
      while (index < lines.length && lines[index].trim() !== '' && !this.startsBlock(lines, index)) {
        paragraph.push(lines[index].replace(/^\s+/, ''));
        index++;
      }
      if (paragraph.length === 0) {
        paragraph.push(line.trim());
        index++;
      }
      out.push('<p>' + this.inline(paragraph.join('\n')) + '</p>');
    }

    return out.join('\n');
  }

  inline(text) {
    return new Inline(this.state).render(text);
  }

  tableBlock(lines, start) {
    let index = start + 1;
    const rows = [];
    let align = [];

    while (index < lines.length) {
      const line = lines[index];
      index++;
      if (END.test(line)) {
        break;
      }

      const trimmed = line.trim();
      if (trimmed === '' || !trimmed.startsWith('|')) {
        continue;
      }

      const cells = tableCells(trimmed);
      if (cells.length === 0) {
        continue;
      }

      if (tableSeparator(cells)) {
        if (align.length === 0) {
          align = tableAlign(cells);
        }
        continue;
      }

      rows.push(cells);
    }

    if (rows.length === 0) {
      return { html: '', next: index };
    }

    const head = rows.shift();
    const width = head.length;
    let html = '<div class="nc-table"><table><thead><tr>';
    for (let column = 0; column < head.length; column++) {
      html += '<th' + alignStyle(align[column] ?? '') + '>' + this.inline(head[column]) + '</th>';
    }
    html += '</tr></thead><tbody>';

    for (const row of rows) {
      html += '<tr>';
      for (let column = 0; column < width; column++) {
        html += '<td' + alignStyle(align[column] ?? '') + '>' + this.inline(row[column] ?? '') + '</td>';
      }
      html += '</tr>';
    }

    return { html: html + '</tbody></table></div>', next: index };
  }

  htmlBlock(lines, start) {
    let index = start + 1;
    const raw = [];

    while (index < lines.length) {
      const line = lines[index];
      index++;
      if (END.test(line)) {
        break;
      }
      raw.push(line);
    }

    const source = raw.join('\n');
    if (!this.state.policy.enabled) {
      return { html: '<pre><code>' + escapeHtml(source) + '</code></pre>', next: index };
    }

    const html = sanitize(source, this.state.policy);
    return { html: html === '' ? '' : '<div class="nc-html">' + html + '</div>', next: index };
  }

  rawHtmlBlock(lines, start, block) {
    let index = start;
    const raw = [];

    if (block.end === 'line') {
      raw.push(lines[index]);
      index++;
    } else if (block.end === 'pre') {
      while (index < lines.length) {
        raw.push(lines[index]);
        const done = /<\/pre\s*>/i.test(lines[index]);
        index++;
        if (done) {
          break;
        }
      }
    } else if (block.end === 'comment') {
      while (index < lines.length) {
        raw.push(lines[index]);
        const done = lines[index].includes('-->');
        index++;
        if (done) {
          break;
        }
      }
    } else {
      while (index < lines.length && lines[index].trim() !== '') {
        raw.push(lines[index]);
        index++;
      }
    }

    const html = sanitize(raw.join('\n'), this.state.policy);
    return { html: html === '' ? '' : '<div class="nc-html">' + html + '</div>', next: index };
  }

  startsBlock(lines, index) {
    const line = lines[index];

    return HR.test(line)
      || /^\s*::>\s?/.test(line)
      || /^\s*::[*#]+\s+/.test(line)
      || /^\s*:{2,6}\s+/.test(line)
      || /^\s*::code(?:\s|$)/.test(line)
      || TABLE.test(line)
      || HTML_BLOCK.test(line)
      || (this.state.policy.enabled && htmlBlockStart(line, this.state.policy) !== null);
  }

  listBlock(lines, start) {
    let index = start;
    const items = [];

    while (index < lines.length) {
      const match = LIST.exec(lines[index]);
      if (!match) {
        break;
      }

      const marker = match[1];
      let text = match[2];
      index++;

      while (index < lines.length
        && lines[index].trim() !== ''
        && /^\s{2,}\S/.test(lines[index])
        && !/^\s*::/.test(lines[index])) {
        text += '\n' + lines[index].trim();
        index++;
      }

      items.push({
        depth: Math.min(64, marker.length),
        type: marker[0] === '#' ? 'ol' : 'ul',
        text,
      });
    }

    this.listBlockIndex = index;

    let html = '';
    let itemIndex = 0;
    while (itemIndex < items.length) {
      html += this.listTree(items, itemIndex, items[itemIndex].depth, items[itemIndex].type);
      itemIndex = this.listTreeIndex;
    }

    return html;
  }

  listTree(items, index, depth, type) {
    const tag = type === 'ol' ? 'ol' : 'ul';
    let html = '<' + tag + '>';
    let current = index;

    while (current < items.length) {
      const item = items[current];
      if (item.depth !== depth || item.type !== type) {
        break;
      }

      current++;
      let children = '';
      if (current < items.length && items[current].depth > depth) {
        children = this.listTree(items, current, items[current].depth, items[current].type);
        current = this.listTreeIndex;
      }
      html += '<li>' + this.inline(item.text) + children + '</li>';
    }

    this.listTreeIndex = current;
    return html + '</' + tag + '>';
  }

  anchor(text) {
    const base = slug(text);
    let id = base;
    let index = 0;
    while (this.anchors.has(id)) {
      index++;
      id = base + '-' + index;
    }
    this.anchors.set(id, true);
    return id;
  }
}

export function headingText(value) {
  let text = stripTags(String(value));
  text = text.replace(/\{code\}([\s\S]*?)\{\/code\}/g, '$1');
  text = text.replace(/\{(?:link|url|img):([^|{}]+)\|([^{}]*)\}/g, '$2');
  text = text.replace(/\{(?:link|url|img):([^{}]+)\}/g, '$1');
  text = text.replace(/\{\/[a-z][^{}]*\}/gi, '');
  text = text.replace(/\{[a-z][^{}]*\}/gi, '');
  text = text.replace(/[{}]/g, '');

  return decodeEntities(text).trim();
}

export function slug(value) {
  let id = String(value).toLowerCase();
  id = id.replace(/[^\p{L}\p{N}\s_-]+/gu, '');
  id = id.replace(/[\s_-]+/gu, '-');
  id = id.replace(/^-+|-+$/g, '');

  return id === '' ? 'section' : id;
}

function tableCells(line) {
  let text = line.trim();
  if (text.startsWith('|')) {
    text = text.slice(1);
  }
  if (text.endsWith('|')) {
    text = text.slice(0, -1);
  }

  const cells = [];
  let current = '';

  for (let index = 0; index < text.length; index++) {
    const char = text[index];

    if (char === '\\' && index + 1 < text.length && text[index + 1] === '|') {
      current += '|';
      index++;
      continue;
    }

    if (char === '{') {
      if (text.slice(index, index + 6) === '{code}') {
        const close = text.indexOf('{/code}', index + 6);
        if (close !== -1) {
          current += text.slice(index, close + 7);
          index = close + 6;
          continue;
        }
      }

      const close = text.indexOf('}', index + 1);
      if (close !== -1) {
        current += text.slice(index, close + 1);
        index = close;
        continue;
      }
    }

    if (char === '|') {
      cells.push(current.trim());
      current = '';
      continue;
    }

    current += char;
  }

  cells.push(current.trim());
  return cells;
}

function tableSeparator(cells) {
  return cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function tableAlign(cells) {
  return cells.map((cell) => {
    const left = cell.startsWith(':');
    const right = cell.endsWith(':');
    return left && right ? 'center' : right ? 'right' : left ? 'left' : '';
  });
}

function alignStyle(align) {
  return ['left', 'center', 'right'].includes(align) ? ' style="text-align:' + align + '"' : '';
}
