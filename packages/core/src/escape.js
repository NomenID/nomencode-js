const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  copy: '\u00a9',
  reg: '\u00ae',
  trade: '\u2122',
  hellip: '\u2026',
  mdash: '\u2014',
  ndash: '\u2013',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201c',
  rdquo: '\u201d',
  laquo: '\u00ab',
  raquo: '\u00bb',
  times: '\u00d7',
  divide: '\u00f7',
  deg: '\u00b0',
  middot: '\u00b7',
  bull: '\u2022',
  euro: '\u20ac',
  pound: '\u00a3',
  yen: '\u00a5',
  sect: '\u00a7',
  para: '\u00b6',
};

const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;',
};

const encoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

export function utf8Length(value) {
  if (encoder) {
    return encoder.encode(value).length;
  }

  let length = 0;
  for (const char of String(value)) {
    const code = char.codePointAt(0);
    length += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return length;
}

export function decodeEntities(value) {
  const text = String(value);
  let out = '';
  let index = 0;

  while (index < text.length) {
    const amp = text.indexOf('&', index);
    if (amp === -1) {
      out += text.slice(index);
      break;
    }

    out += text.slice(index, amp);
    const semi = text.indexOf(';', amp + 1);
    if (semi === -1 || semi - amp > 32) {
      out += '&';
      index = amp + 1;
      continue;
    }

    const body = text.slice(amp + 1, semi);
    let decoded = null;

    if (body.startsWith('#')) {
      const hex = body[1] === 'x' || body[1] === 'X';
      const digits = body.slice(hex ? 2 : 1);
      const valid = hex ? /^[0-9a-fA-F]+$/.test(digits) : /^[0-9]+$/.test(digits);

      if (valid) {
        const code = parseInt(digits, hex ? 16 : 10);
        if (code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)) {
          decoded = String.fromCodePoint(code);
        }
      }
    } else if (Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, body)) {
      decoded = NAMED_ENTITIES[body];
    }

    if (decoded === null) {
      out += '&';
      index = amp + 1;
      continue;
    }

    out += decoded;
    index = semi + 1;
  }

  return out;
}

export function stripTags(value) {
  return String(value).replace(/<[^>]*>/g, '');
}
