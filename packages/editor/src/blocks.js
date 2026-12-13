import { sanitizeHtml } from 'nomencode';
import { domToSource, nodesToDom, parseInline, escapeSourceText } from './inline.js';

function cellText(cell) {
  return domToSource(cell).trim();
}

export function tableCells(line) {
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
    if (char === '\\' && text[index + 1] === '|') {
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
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function tableAlign(cells) {
  return cells.map((cell) => {
    const left = cell.startsWith(':');
    const right = cell.endsWith(':');
    return left && right ? 'center' : right ? 'right' : left ? 'left' : '';
  });
}

function renderInlineInto(element, source, doc) {
  element.appendChild(nodesToDom(parseInline(source), doc));
  if (source.trim() === '') {
    element.appendChild(doc.createElement('br'));
  }
}

function listTree(entries, index, doc, editable, depth = 1) {
  const first = entries[index];
  const tag = first.ordered ? 'ol' : 'ul';
  const list = doc.createElement(tag);

  let current = index;
  while (current < entries.length) {
    const entry = entries[current];
    if (entry.depth !== first.depth || entry.ordered !== first.ordered) {
      break;
    }

    current++;
    const item = doc.createElement('li');
    if (editable) {
      item.setAttribute('contenteditable', 'true');
    }
    renderInlineInto(item, entry.text, doc);

    if (current < entries.length && entries[current].depth > entry.depth) {
      const nested = listTree(entries, current, doc, editable, depth + 1);
      item.appendChild(nested.element);
      current = nested.next;
    }

    list.appendChild(item);
  }

  return { element: list, next: current };
}

function quoteParagraphs(body) {
  const paragraphs = [];
  let current = [];
  for (const line of String(body ?? '').split('\n')) {
    if (line.trim() === '') {
      if (current.length > 0) {
        paragraphs.push(current.join('\n'));
        current = [];
      }
      continue;
    }
    current.push(line);
  }
  if (current.length > 0) {
    paragraphs.push(current.join('\n'));
  }
  return paragraphs.length > 0 ? paragraphs : [''];
}

export function renderBlock(item, doc, options = {}) {
  const wrapper = doc.createElement('div');
  wrapper.className = 'nce-block';
  wrapper.setAttribute('data-nce-block', String(item.id));
  wrapper.setAttribute('data-nce-type', item.type);

  let content = null;

  switch (item.type) {
    case 'heading': {
      content = doc.createElement('h' + Math.min(6, Math.max(2, item.level ?? 2)));
      content.className = 'nce-text';
      content.setAttribute('contenteditable', 'true');
      renderInlineInto(content, item.text ?? '', doc);
      break;
    }
    case 'paragraph': {
      content = doc.createElement('p');
      content.className = 'nce-text';
      content.setAttribute('contenteditable', 'true');
      renderInlineInto(content, item.body ?? '', doc);
      break;
    }
    case 'list': {
      content = doc.createElement('div');
      content.className = 'nce-lists';
      if (!item.entries || item.entries.length === 0) {
        const list = doc.createElement('ul');
        const li = doc.createElement('li');
        li.setAttribute('contenteditable', 'true');
        li.appendChild(doc.createElement('br'));
        list.appendChild(li);
        content.appendChild(list);
      } else {
        let index = 0;
        while (index < item.entries.length) {
          const built = listTree(item.entries, index, doc, true);
          content.appendChild(built.element);
          index = built.next;
        }
      }
      break;
    }
    case 'quote': {
      content = doc.createElement('blockquote');
      for (const paragraph of quoteParagraphs(item.body)) {
        const p = doc.createElement('p');
        p.className = 'nce-text';
        p.setAttribute('contenteditable', 'true');
        renderInlineInto(p, paragraph, doc);
        content.appendChild(p);
      }
      break;
    }
    case 'code': {
      content = doc.createElement('pre');
      content.className = 'nce-code';
      const code = doc.createElement('code');
      code.setAttribute('contenteditable', 'true');
      if (item.lang) {
        code.setAttribute('data-nce-lang', item.lang);
      }
      const text = String(item.body ?? '');
      code.textContent = text;
      if (text === '') {
        code.appendChild(doc.createElement('br'));
      }
      content.appendChild(code);
      break;
    }
    case 'table': {
      content = doc.createElement('div');
      content.className = 'nce-table';
      content.appendChild(renderTable(item.body ?? '', doc));
      break;
    }
    case 'html':
    case 'rawhtml': {
      content = doc.createElement('div');
      content.className = 'nce-html';
      const source = doc.createElement('pre');
      source.className = 'nce-html-source';
      source.setAttribute('contenteditable', 'true');
      source.textContent = item.type === 'html' ? (item.body ?? '') : String(item.raw ?? '').replace(/\n$/, '');
      const preview = doc.createElement('div');
      preview.className = 'nce-html-preview';
      preview.setAttribute('contenteditable', 'false');
      try {
        preview.innerHTML = sanitizeHtml(item.type === 'html' ? (item.body ?? '') : String(item.raw ?? ''));
      } catch (error) {
        preview.textContent = item.type === 'html' ? (item.body ?? '') : String(item.raw ?? '');
      }
      content.appendChild(source);
      content.appendChild(preview);
      break;
    }
    case 'hr': {
      content = doc.createElement('hr');
      break;
    }
    case 'directive': {
      content = doc.createElement('div');
      content.className = 'nce-directive';
      content.setAttribute('contenteditable', 'false');
      const name = doc.createElement('span');
      name.className = 'nce-directive__name';
      name.textContent = '@' + item.name;
      const args = doc.createElement('span');
      args.className = 'nce-directive__args';
      args.textContent = item.args ?? '';
      const edit = doc.createElement('button');
      edit.type = 'button';
      edit.className = 'nce-directive__edit';
      edit.setAttribute('data-nce-action', 'edit-directive');
      edit.textContent = '…';
      content.appendChild(name);
      content.appendChild(args);
      content.appendChild(edit);
      break;
    }
    default: {
      content = doc.createElement('p');
      content.setAttribute('contenteditable', 'true');
      content.textContent = String(item.raw ?? '');
      break;
    }
  }

  wrapper.appendChild(content);
  return wrapper;
}

function renderTable(body, doc) {
  const table = doc.createElement('table');
  const thead = doc.createElement('thead');
  const tbody = doc.createElement('tbody');
  const rows = [];
  let align = [];

  for (const line of String(body ?? '').split('\n')) {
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
    rows.push(['', '']);
  }

  const head = rows[0];
  const headRow = doc.createElement('tr');
  head.forEach((cell, index) => {
    const th = doc.createElement('th');
    th.setAttribute('contenteditable', 'true');
    if (align[index]) {
      th.setAttribute('data-nce-align', align[index]);
      th.style.textAlign = align[index];
    }
    renderInlineInto(th, cell, doc);
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  table.appendChild(thead);

  for (const row of rows.slice(1)) {
    const tr = doc.createElement('tr');
    head.forEach((unused, index) => {
      const td = doc.createElement('td');
      td.setAttribute('contenteditable', 'true');
      if (align[index]) {
        td.setAttribute('data-nce-align', align[index]);
        td.style.textAlign = align[index];
      }
      renderInlineInto(td, row[index] ?? '', doc);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);

  if (rows.length === 1) {
    const tr = doc.createElement('tr');
    head.forEach(() => {
      const td = doc.createElement('td');
      td.setAttribute('contenteditable', 'true');
      td.appendChild(doc.createElement('br'));
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  }

  return table;
}

export function serializeBlock(item, element) {
  switch (item.type) {
    case 'heading': {
      const text = domToSource(element).trim();
      return ':' .repeat(Math.min(6, Math.max(2, item.level ?? 2))) + ' ' + text;
    }
    case 'paragraph': {
      let text = domToSource(element).trim();
      const marker = /^(:{2,6}\s|@[a-z][a-z0-9_.-]*(?:\||$)|::(?:table|html|code|end|---+))/i.exec(text);
      if (marker) {
        text = '<offnomen>' + marker[1].trim() + '</offnomen>' + text.slice(marker[1].length);
      }
      return text;
    }
    case 'list': {
      const entries = [];
      const walk = (list, depth) => {
        for (const li of list.children) {
          if (li.tagName !== 'LI') {
            continue;
          }
          const clone = li.cloneNode(true);
          clone.querySelectorAll('ul, ol').forEach((nested) => nested.remove());
          entries.push({
            depth,
            ordered: list.tagName === 'OL',
            text: domToSource(clone).trim(),
          });
          for (const nested of li.children) {
            if (nested.tagName === 'UL' || nested.tagName === 'OL') {
              walk(nested, depth + 1);
            }
          }
        }
      };
      for (const list of element.querySelectorAll(':scope > ul, :scope > ol')) {
        walk(list, 1);
      }
      if (entries.length === 0) {
        return '::* ';
      }
      return entries.map((entry) => (
        '::' + (entry.ordered ? '#' : '*').repeat(Math.min(64, entry.depth)) + ' ' + entry.text
      )).join('\n');
    }
    case 'quote': {
      const paragraphs = [];
      for (const child of element.children) {
        const text = domToSource(child).trim();
        paragraphs.push(text);
      }
      const lines = [];
      paragraphs.forEach((paragraph, index) => {
        if (index > 0) {
          lines.push('::>');
        }
        if (paragraph === '') {
          lines.push('::>');
        } else {
          lines.push('::> ' + paragraph);
        }
      });
      return lines.length > 0 ? lines.join('\n') : '::> ';
    }
    case 'code': {
      const code = element.tagName === 'CODE' ? element : element.querySelector('code');
      const lang = (code?.getAttribute('data-nce-lang') ?? item.lang ?? '').trim();
      let body = code ? code.textContent ?? '' : '';
      if (body.trim() === '' && code && code.querySelector('br')) {
        body = '';
      }
      return '::code' + (lang !== '' ? ' ' + lang : '') + '\n' + body + '\n::end';
    }
    case 'table': {
      const table = element.tagName === 'TABLE' ? element : element.querySelector('table') ?? element;
      const head = Array.from(table.querySelectorAll('thead th'));
      const width = head.length;
      const alignCell = head[0]?.getAttribute('data-nce-align') ?? '';
      const align = head.map((cell) => cell.getAttribute('data-nce-align') ?? alignCell);
      const lines = ['::table'];
      lines.push('| ' + head.map((cell) => cellText(cell)).join(' | ') + ' |');
      lines.push('| ' + align.map((value) => {
        if (value === 'center') {
          return ':---:';
        }
        if (value === 'right') {
          return '---:';
        }
        if (value === 'left') {
          return ':---';
        }
        return '---';
      }).join(' | ') + ' |');
      for (const row of table.querySelectorAll('tbody tr')) {
        const cells = Array.from(row.children);
        const values = [];
        for (let index = 0; index < width; index++) {
          values.push(cells[index] ? cellText(cells[index]) : '');
        }
        lines.push('| ' + values.join(' | ') + ' |');
      }
      lines.push('::end');
      return lines.join('\n');
    }
    case 'html':
      return '::html\n' + (element.classList?.contains('nce-html-source')
        ? element.textContent
        : element.querySelector('.nce-html-source')?.textContent ?? '') + '\n::end';
    case 'rawhtml':
      return (element.classList?.contains('nce-html-source')
        ? element.textContent
        : element.querySelector('.nce-html-source')?.textContent ?? '') + '\n';
    case 'hr':
      return '::---';
    case 'directive':
      return '@' + item.name + (item.args ? '|' + item.args : '');
    default:
      return item.raw.replace(/\n$/, '');
  }
}

export function inlineSourceOf(element) {
  return domToSource(element);
}

export { escapeSourceText };
