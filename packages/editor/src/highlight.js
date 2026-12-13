const KEYWORDS = {
  javascript: ['const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'class', 'extends', 'new', 'import', 'export', 'from', 'await', 'async', 'try', 'catch', 'finally', 'throw', 'typeof', 'instanceof', 'null', 'undefined', 'true', 'false', 'this', 'super', 'switch', 'case', 'break', 'continue', 'default', 'delete', 'in', 'of', 'do', 'yield', 'static', 'get', 'set'],
  typescript: ['interface', 'type', 'enum', 'implements', 'public', 'private', 'protected', 'readonly', 'namespace', 'declare', 'as', 'satisfies', 'keyof', 'unknown', 'never', 'any', 'string', 'number', 'boolean'],
  php: ['abstract', 'and', 'array', 'as', 'break', 'callable', 'case', 'catch', 'class', 'clone', 'const', 'continue', 'declare', 'default', 'do', 'echo', 'else', 'elseif', 'empty', 'enddeclare', 'endfor', 'endforeach', 'endif', 'endswitch', 'endwhile', 'extends', 'final', 'finally', 'fn', 'for', 'foreach', 'function', 'global', 'goto', 'if', 'implements', 'include', 'include_once', 'instanceof', 'insteadof', 'interface', 'isset', 'list', 'match', 'namespace', 'new', 'or', 'print', 'private', 'protected', 'public', 'readonly', 'require', 'require_once', 'return', 'static', 'switch', 'throw', 'trait', 'try', 'unset', 'use', 'var', 'while', 'xor', 'yield', 'true', 'false', 'null'],
  python: ['and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield', 'True', 'False', 'None'],
  bash: ['if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'until', 'do', 'done', 'case', 'esac', 'function', 'in', 'select', 'time', 'local', 'export', 'return', 'break', 'continue', 'set', 'unset', 'readonly', 'declare', 'source'],
  sql: ['select', 'from', 'where', 'and', 'or', 'not', 'insert', 'into', 'values', 'update', 'set', 'delete', 'create', 'table', 'alter', 'drop', 'index', 'join', 'left', 'right', 'inner', 'outer', 'on', 'group', 'by', 'order', 'having', 'limit', 'offset', 'as', 'distinct', 'union', 'all', 'case', 'when', 'then', 'else', 'end', 'null', 'is', 'in', 'exists', 'between', 'like', 'primary', 'key', 'foreign', 'references', 'default'],
  c: ['auto', 'break', 'case', 'char', 'const', 'continue', 'default', 'do', 'double', 'else', 'enum', 'extern', 'float', 'for', 'goto', 'if', 'inline', 'int', 'long', 'register', 'restrict', 'return', 'short', 'signed', 'sizeof', 'static', 'struct', 'switch', 'typedef', 'union', 'unsigned', 'void', 'volatile', 'while'],
  go: ['break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else', 'fallthrough', 'for', 'func', 'go', 'goto', 'if', 'import', 'interface', 'map', 'package', 'range', 'return', 'select', 'struct', 'switch', 'type', 'var', 'true', 'false', 'nil'],
  rust: ['as', 'async', 'await', 'break', 'const', 'continue', 'crate', 'dyn', 'else', 'enum', 'extern', 'false', 'fn', 'for', 'if', 'impl', 'in', 'let', 'loop', 'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return', 'self', 'Self', 'static', 'struct', 'super', 'trait', 'true', 'type', 'unsafe', 'use', 'where', 'while'],
  java: ['abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const', 'continue', 'default', 'do', 'double', 'else', 'enum', 'extends', 'final', 'finally', 'float', 'for', 'if', 'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'native', 'new', 'package', 'private', 'protected', 'public', 'return', 'short', 'static', 'strictfp', 'super', 'switch', 'synchronized', 'this', 'throw', 'throws', 'transient', 'try', 'void', 'volatile', 'while', 'true', 'false', 'null'],
  json: ['true', 'false', 'null'],
  css: [],
  markup: [],
  yaml: ['true', 'false', 'null', 'yes', 'no'],
};

const FAMILY = {
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  php: 'php',
  py: 'python',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  ps1: 'bash',
  sql: 'sql',
  mysql: 'sql',
  c: 'c',
  h: 'c',
  cpp: 'c',
  'c++': 'c',
  cs: 'java',
  java: 'java',
  go: 'go',
  rs: 'rust',
  json: 'json',
  jsonc: 'json',
  html: 'markup',
  xml: 'markup',
  svg: 'markup',
  css: 'css',
  scss: 'css',
  yml: 'yaml',
  yaml: 'yaml',
};

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function keywordSet(lang) {
  const family = FAMILY[lang] ?? lang;
  const list = KEYWORDS[family];
  return new Set((list ?? []).map((word) => word.toLowerCase()));
}

/**
 * Small dependency-free highlighter for the editor surface. It is not a
 * parser: comments, strings, numbers and keywords are enough to read code.
 */
export function highlight(source, lang) {
  const text = String(source ?? '');
  const family = FAMILY[lang] ?? lang;
  const keywords = keywordSet(lang);
  const slashComments = !['php', 'sql', 'python', 'yaml', 'bash'].includes(family) || family === 'php' || family === 'sql';
  const hashComments = ['python', 'yaml', 'bash'].includes(family);
  const dashComments = family === 'sql' || family === 'yaml';

  let out = '';
  let index = 0;

  while (index < text.length) {
    const char = text[index];
    const rest = text.slice(index);

    if (slashComments && rest.startsWith('//') || (slashComments && rest.startsWith('/*'))) {
      const end = rest.startsWith('/*') ? text.indexOf('*/', index + 2) : text.indexOf('\n', index);
      const stop = end === -1 ? text.length : end + (rest.startsWith('/*') ? 2 : 0);
      out += '<span class="nce-tok-comment">' + escapeHtml(text.slice(index, stop)) + '</span>';
      index = stop;
      continue;
    }

    if (hashComments && char === '#') {
      const end = text.indexOf('\n', index);
      const stop = end === -1 ? text.length : end;
      out += '<span class="nce-tok-comment">' + escapeHtml(text.slice(index, stop)) + '</span>';
      index = stop;
      continue;
    }

    if (dashComments && rest.startsWith('--')) {
      const end = text.indexOf('\n', index);
      const stop = end === -1 ? text.length : end;
      out += '<span class="nce-tok-comment">' + escapeHtml(text.slice(index, stop)) + '</span>';
      index = stop;
      continue;
    }

    if (char === '"' || char === "'" || char === '`') {
      let stop = index + 1;
      while (stop < text.length) {
        if (text[stop] === '\\') {
          stop += 2;
          continue;
        }
        if (text[stop] === char) {
          stop++;
          break;
        }
        if (text[stop] === '\n' && char !== '`') {
          break;
        }
        stop++;
      }
      out += '<span class="nce-tok-string">' + escapeHtml(text.slice(index, stop)) + '</span>';
      index = stop;
      continue;
    }

    if (/[0-9]/.test(char)) {
      let stop = index + 1;
      while (stop < text.length && /[0-9a-fx._]/i.test(text[stop])) {
        stop++;
      }
      out += '<span class="nce-tok-number">' + escapeHtml(text.slice(index, stop)) + '</span>';
      index = stop;
      continue;
    }

    if (/[A-Za-z_$]/.test(char)) {
      let stop = index + 1;
      while (stop < text.length && /[A-Za-z0-9_$-]/.test(text[stop])) {
        stop++;
      }
      const word = text.slice(index, stop);
      if (keywords.has(word.toLowerCase())) {
        out += '<span class="nce-tok-keyword">' + escapeHtml(word) + '</span>';
      } else {
        out += escapeHtml(word);
      }
      index = stop;
      continue;
    }

    out += escapeHtml(char);
    index++;
  }

  return out;
}
