export type HighlightTokenType =
  | 'plain'
  | 'keyword'
  | 'string'
  | 'comment'
  | 'number'
  | 'type'
  | 'property'
  | 'tag'
  | 'operator';

export interface HighlightToken {
  type: HighlightTokenType;
  text: string;
}

const JS_KEYWORDS = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do',
  'switch', 'case', 'break', 'continue', 'import', 'export', 'from', 'default',
  'as', 'new', 'class', 'extends', 'implements', 'interface', 'type', 'enum',
  'async', 'await', 'try', 'catch', 'finally', 'throw', 'typeof', 'instanceof',
  'in', 'of', 'true', 'false', 'null', 'undefined', 'void', 'this', 'super',
]);

const PY_KEYWORDS = new Set([
  'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'break',
  'continue', 'import', 'from', 'as', 'pass', 'try', 'except', 'finally',
  'raise', 'with', 'lambda', 'yield', 'async', 'await', 'and', 'or', 'not',
  'in', 'is', 'True', 'False', 'None', 'self',
]);

const BASH_KEYWORDS = new Set([
  'if', 'then', 'elif', 'else', 'fi', 'for', 'in', 'do', 'done', 'while',
  'case', 'esac', 'function', 'return', 'export', 'local', 'readonly', 'echo',
  'cd', 'ls', 'mkdir', 'rm', 'cp', 'mv', 'cat', 'grep', 'npm', 'npx', 'cargo',
  'git', 'sudo', 'curl',
]);

const RUST_KEYWORDS = new Set([
  'fn', 'let', 'mut', 'const', 'pub', 'use', 'mod', 'struct', 'enum', 'impl',
  'trait', 'for', 'in', 'while', 'loop', 'if', 'else', 'match', 'return',
  'async', 'await', 'where', 'true', 'false', 'Some', 'None', 'Ok', 'Err', 'self',
]);

function normalizeLang(lang: string): string {
  const l = lang.trim().toLowerCase();
  if (l === 'javascript' || l === 'jsx' || l === 'mjs' || l === 'cjs') return 'js';
  if (l === 'typescript' || l === 'tsx' || l === 'mts') return 'ts';
  if (l === 'python' || l === 'py') return 'python';
  if (l === 'yml') return 'yaml';
  if (l === 'sh' || l === 'shell' || l === 'zsh' || l === 'powershell' || l === 'ps1') return 'bash';
  if (l === 'xml' || l === 'svg') return 'html';
  if (l === 'rs') return 'rust';
  return l;
}

function pushToken(tokens: HighlightToken[], type: HighlightTokenType, text: string) {
  if (!text) return;
  const last = tokens[tokens.length - 1];
  if (last && last.type === type) {
    last.text += text;
  } else {
    tokens.push({ type, text });
  }
}

function tokenizeGenericLine(
  line: string,
  lang: string,
  keywords: Set<string>,
  hashComments: boolean,
  slashComments: boolean
): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let i = 0;

  while (i < line.length) {
    const ch = line[i];
    const next = line[i + 1];

    // Comments
    if (slashComments && ch === '/' && next === '/') {
      pushToken(tokens, 'comment', line.slice(i));
      break;
    }
    if (hashComments && ch === '#' && (lang !== 'bash' || i === 0 || /\s/.test(line[i - 1]))) {
      pushToken(tokens, 'comment', line.slice(i));
      break;
    }

    // Strings
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      pushToken(tokens, 'string', line.slice(i, j));
      i = j;
      continue;
    }

    // Bash variables ($VAR)
    if (lang === 'bash' && ch === '$') {
      let j = i + 1;
      while (j < line.length && /[A-Za-z0-9_{}]/.test(line[j])) j += 1;
      pushToken(tokens, 'property', line.slice(i, j));
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) && (i === 0 || !/[A-Za-z_]/.test(line[i - 1]))) {
      let j = i + 1;
      while (j < line.length && /[0-9._xXa-fA-F]/.test(line[j])) j += 1;
      pushToken(tokens, 'number', line.slice(i, j));
      i = j;
      continue;
    }

    // Identifiers / keywords
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[A-Za-z0-9_$]/.test(line[j])) j += 1;
      const word = line.slice(i, j);
      if (keywords.has(word)) {
        pushToken(tokens, 'keyword', word);
      } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word) && word.length > 1) {
        pushToken(tokens, 'type', word);
      } else if (line[j] === ':' && (lang === 'js' || lang === 'ts')) {
        pushToken(tokens, 'property', word);
      } else {
        pushToken(tokens, 'plain', word);
      }
      i = j;
      continue;
    }

    // Operators & punctuation
    if (/[=+\-*/<>!&|?:]/.test(ch)) {
      pushToken(tokens, 'operator', ch);
      i += 1;
      continue;
    }

    pushToken(tokens, 'plain', ch);
    i += 1;
  }

  return tokens;
}

function tokenizeJsonLine(line: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    if (ch === '"') {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === '"') {
          j += 1;
          break;
        }
        j += 1;
      }
      const rest = line.slice(j).trimStart();
      const isKey = rest.startsWith(':');
      pushToken(tokens, isKey ? 'property' : 'string', line.slice(i, j));
      i = j;
      continue;
    }

    if (/-?[0-9]/.test(ch) && (ch !== '-' || /[0-9]/.test(line[i + 1] || ''))) {
      let j = i + 1;
      while (j < line.length && /[0-9.eE+-]/.test(line[j])) j += 1;
      pushToken(tokens, 'number', line.slice(i, j));
      i = j;
      continue;
    }

    const rest = line.slice(i);
    const lit = /^(true|false|null)\b/.exec(rest);
    if (lit) {
      pushToken(tokens, 'keyword', lit[1]);
      i += lit[1].length;
      continue;
    }

    pushToken(tokens, 'plain', ch);
    i += 1;
  }

  return tokens;
}

function tokenizeYamlLine(line: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  const trimmed = line.trimStart();
  if (trimmed.startsWith('#')) {
    return [{ type: 'comment', text: line }];
  }

  const kvMatch = /^(\s*(?:-\s+)?)([A-Za-z0-9_.-]+)(\s*:)(\s*.*)$/.exec(line);
  if (kvMatch) {
    pushToken(tokens, 'plain', kvMatch[1]);
    pushToken(tokens, 'property', kvMatch[2]);
    pushToken(tokens, 'operator', kvMatch[3]);
    const val = kvMatch[4];
    const hashIdx = val.indexOf(' #');
    const mainVal = hashIdx >= 0 ? val.slice(0, hashIdx) : val;
    const comment = hashIdx >= 0 ? val.slice(hashIdx) : '';

    if (/^\s*(true|false|null|~)\s*$/i.test(mainVal)) {
      pushToken(tokens, 'keyword', mainVal);
    } else if (/^\s*-?\d+(?:\.\d+)?\s*$/.test(mainVal)) {
      pushToken(tokens, 'number', mainVal);
    } else if (/^\s*['"].*['"]\s*$/.test(mainVal)) {
      pushToken(tokens, 'string', mainVal);
    } else {
      pushToken(tokens, 'string', mainVal);
    }
    if (comment) pushToken(tokens, 'comment', comment);
    return tokens;
  }

  return tokenizeGenericLine(line, 'yaml', new Set(['true', 'false', 'null']), true, false);
}

function tokenizeHtmlLine(line: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let i = 0;

  while (i < line.length) {
    if (line.startsWith('<!--', i)) {
      const end = line.indexOf('-->', i + 4);
      if (end >= 0) {
        pushToken(tokens, 'comment', line.slice(i, end + 3));
        i = end + 3;
      } else {
        pushToken(tokens, 'comment', line.slice(i));
        break;
      }
      continue;
    }

    if (line[i] === '<') {
      const close = line.indexOf('>', i);
      if (close < 0) {
        pushToken(tokens, 'plain', line.slice(i));
        break;
      }
      const tagBody = line.slice(i + 1, close);
      pushToken(tokens, 'operator', '<');
      const nameMatch = /^(\/?[A-Za-z0-9:_-]+)/.exec(tagBody);
      if (nameMatch) {
        pushToken(tokens, 'tag', nameMatch[1]);
        const rest = tagBody.slice(nameMatch[1].length);
        let j = 0;
        while (j < rest.length) {
          if (rest[j] === '"' || rest[j] === "'") {
            const q = rest[j];
            let k = j + 1;
            while (k < rest.length && rest[k] !== q) k += 1;
            pushToken(tokens, 'string', rest.slice(j, k + 1));
            j = k + 1;
          } else if (/[A-Za-z_-]/.test(rest[j])) {
            let k = j + 1;
            while (k < rest.length && /[A-Za-z0-9_:-]/.test(rest[k])) k += 1;
            pushToken(tokens, 'property', rest.slice(j, k));
            j = k;
          } else {
            pushToken(tokens, 'plain', rest[j]);
            j += 1;
          }
        }
      } else {
        pushToken(tokens, 'plain', tagBody);
      }
      pushToken(tokens, 'operator', '>');
      i = close + 1;
      continue;
    }

    pushToken(tokens, 'plain', line[i]);
    i += 1;
  }

  return tokens;
}

function tokenizeCssLine(line: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  if (line.trim().startsWith('/*')) {
    return [{ type: 'comment', text: line }];
  }
  const propMatch = /^(\s*)([a-zA-Z-]+)(\s*:)([^;]*)(;?)(.*)$/.exec(line);
  if (propMatch) {
    pushToken(tokens, 'plain', propMatch[1]);
    pushToken(tokens, 'property', propMatch[2]);
    pushToken(tokens, 'operator', propMatch[3]);
    pushToken(tokens, 'string', propMatch[4]);
    pushToken(tokens, 'plain', propMatch[5] + propMatch[6]);
    return tokens;
  }
  const selMatch = /^(\s*)([^{]+)(\{.*)$/.exec(line);
  if (selMatch) {
    pushToken(tokens, 'plain', selMatch[1]);
    pushToken(tokens, 'tag', selMatch[2]);
    pushToken(tokens, 'plain', selMatch[3]);
    return tokens;
  }
  return [{ type: 'plain', text: line }];
}

export function highlightCodeLine(line: string, rawLang: string): HighlightToken[] {
  const lang = normalizeLang(rawLang);
  if (!lang || lang === 'text' || lang === 'plain') {
    return [{ type: 'plain', text: line }];
  }
  if (lang === 'json') return tokenizeJsonLine(line);
  if (lang === 'yaml') return tokenizeYamlLine(line);
  if (lang === 'html') return tokenizeHtmlLine(line);
  if (lang === 'css') return tokenizeCssLine(line);
  if (lang === 'python') return tokenizeGenericLine(line, lang, PY_KEYWORDS, true, false);
  if (lang === 'bash') return tokenizeGenericLine(line, lang, BASH_KEYWORDS, true, false);
  if (lang === 'rust') return tokenizeGenericLine(line, lang, RUST_KEYWORDS, false, true);
  if (lang === 'js' || lang === 'ts') return tokenizeGenericLine(line, lang, JS_KEYWORDS, false, true);
  return tokenizeGenericLine(line, lang, JS_KEYWORDS, true, true);
}

/**
 * Returns theme-friendly token colors that remain crisp on both dark and light surfaces.
 */
export function getTokenColor(type: HighlightTokenType, isDark: boolean): string | undefined {
  switch (type) {
    case 'keyword':
      return isDark ? '#C084FC' : '#7E22CE';
    case 'string':
      return isDark ? '#4ADE80' : '#15803D';
    case 'comment':
      return isDark ? '#71717A' : '#94A3B8';
    case 'number':
      return isDark ? '#FB923C' : '#C2410C';
    case 'type':
      return isDark ? '#38BDF8' : '#0369A1';
    case 'property':
      return isDark ? '#60A5FA' : '#1D4ED8';
    case 'tag':
      return isDark ? '#F472B6' : '#BE185D';
    case 'operator':
      return isDark ? '#94A3B8' : '#64748B';
    default:
      return undefined;
  }
}
