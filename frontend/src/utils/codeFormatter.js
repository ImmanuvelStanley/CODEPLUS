/**
 * Strips git patch / diff symbols (+, -, @@) and extracts clean, compilable source code.
 */
export function stripGitDiffSymbols(code) {
  if (!code || typeof code !== 'string') return '';
  const lines = code.split('\n');

  // Check if this snippet contains git diff artifacts
  const hasHunkHeader = lines.some((l) => l.trim().startsWith('@@'));
  const hasPatchHeader = lines.some((l) => l.startsWith('--- ') || l.startsWith('+++ ') || l.startsWith('diff --git'));
  const markedLines = lines.filter((l) => l.startsWith('+') || l.startsWith('-'));

  if (hasHunkHeader || hasPatchHeader || (markedLines.length >= 2 && markedLines.length / lines.length > 0.25)) {
    const cleanLines = [];
    for (let rawLine of lines) {
      const trimmed = rawLine.trim();
      // Drop diff headers and hunk range markers
      if (trimmed.startsWith('@@') || trimmed.startsWith('--- ') || trimmed.startsWith('+++ ') || trimmed.startsWith('diff --git') || trimmed.startsWith('index ')) {
        continue;
      }
      // Drop removed lines (-)
      if (rawLine.startsWith('-')) {
        continue;
      }
      // Strip leading '+' from added/refactored lines
      if (rawLine.startsWith('+')) {
        cleanLines.push(rawLine.substring(1));
      } else {
        // Keep context line; if it starts with a leading space (standard in unified diffs), strip that single space
        if (rawLine.startsWith(' ') && (hasHunkHeader || hasPatchHeader)) {
          cleanLines.push(rawLine.substring(1));
        } else {
          cleanLines.push(rawLine);
        }
      }
    }
    return cleanLines.join('\n');
  }

  // Handle case where every non-empty line has a leading +
  const nonEmpty = lines.filter((l) => l.trim().length > 0);
  if (nonEmpty.length > 0 && nonEmpty.every((l) => l.startsWith('+'))) {
    return lines.map((l) => (l.startsWith('+') ? l.substring(1) : l)).join('\n');
  }

  return code;
}

/**
 * Strips HTML diff tags (<del>, <ins>, <span>, <font>) and extracts 100% clean,
 * unadulterated source code with proper syntax and structure.
 */
export function stripHtmlDiffTags(str) {
  if (!str || typeof str !== 'string') return '';
  let text = str;

  // Check if text contains HTML diff artifacts (<del> or <ins>)
  if (/<(?:del|ins)\b/i.test(text)) {
    const lines = text.split('\n');
    let inDel = false;
    const cleanLines = [];

    for (let l of lines) {
      let line = l;
      const hasDelOpen = /<del\b/i.test(line);
      const hasDelClose = /<\/del>/i.test(line);

      if (hasDelOpen && hasDelClose) {
        // Line has both open and close del - remove the del segment
        line = line.replace(/<del\b[^>]*>[\s\S]*?<\/del>/gi, '');
        if (!line.trim()) continue; // line was purely deleted content
      } else if (hasDelOpen) {
        inDel = true;
        continue;
      } else if (inDel) {
        if (hasDelClose) inDel = false;
        continue;
      }

      // Strip <ins...> and </ins>
      line = line.replace(/<\/?ins\b[^>]*\/?>/gi, '');
      // Strip any other stray HTML tags
      line = line.replace(/<\/?[a-zA-Z0-9]+(?:\s+[^>]*?)?\/?>/g, '');
      // Decode HTML entities
      line = line
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ');

      cleanLines.push(line);
    }
    text = cleanLines.join('\n');
  } else {
    // If no <del>/<ins>, still strip any stray HTML tags
    text = text.replace(/<\/?(?:del|ins|span|font|div|p|br|b|i|strong|em)\b[^>]*\/?>/gi, '');
    text = text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ');
  }

  return text;
}

/**
 * Universal Code Formatter & Multi-Line Syntax Normalizer
 * Permanently formats code into clean, idiomatic, multi-line syntax with proper indentation.
 */
export function formatCodeSyntax(code, language = '') {
  if (!code || typeof code !== 'string') return '';
  let text = code.trim();

  // Strip HTML diff tags first (<del>, <ins>, etc.) so code is pure source syntax
  text = stripHtmlDiffTags(text);

  // Strip wrapping markdown code fences if present
  text = text.replace(/^```(?:[a-zA-Z0-9_\-\+]+)?\s*\n?/i, '').replace(/\n?```\s*$/i, '');

  // Strip git diff / patch artifacts (+, -, @@) to ensure 100% clean source code
  text = stripGitDiffSymbols(text);

  // Handle double-escaped newlines leaked from raw JSON
  if (text.includes('\\n') && !text.includes('\n')) {
    text = text.replace(/\\n/g, '\n').replace(/\\t/g, '  ').replace(/\\"/g, '"');
  }

  const lang = (language || '').toLowerCase().trim();

  // 1. JSON
  if (lang === 'json' || (text.startsWith('{') && text.endsWith('}')) || (text.startsWith('[') && text.endsWith(']'))) {
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      // Not JSON, continue to other formatters
    }
  }

  // 2. CSS / SCSS / LESS
  if (lang === 'css' || lang === 'scss' || lang === 'less' || (!lang && (text.includes(' {') || text.includes('font-family:') || text.includes('margin:')) && text.includes(';'))) {
    return formatCss(text);
  }

  // 3. HTML / XML / SVG
  if (lang === 'html' || lang === 'xml' || lang === 'svg' || (!lang && text.startsWith('<') && text.includes('</'))) {
    return formatHtml(text);
  }

  // 4. SQL
  if (lang === 'sql' || (!lang && /\b(SELECT|INSERT|UPDATE|DELETE|CREATE TABLE)\b/i.test(text))) {
    return formatSql(text);
  }

  // 5. Python / Ruby
  if (lang === 'python' || lang === 'py') {
    return formatPython(text);
  }

  // 6. C-Family, JS, TS, Java, C++, C#, Go, Rust, PHP, Swift, Kotlin, Dart, Solidity
  const isCStyle = [
    'javascript', 'typescript', 'js', 'ts', 'jsx', 'tsx',
    'java', 'c', 'cpp', 'c++', 'csharp', 'c#', 'cs',
    'php', 'go', 'rust', 'kotlin', 'swift', 'dart', 'solidity'
  ].includes(lang);

  if (isCStyle || (!lang && text.includes(';') && (text.includes('{') || text.includes('function') || text.includes('class')))) {
    return formatCStyleSmart(text, lang);
  }

  return text;
}

/**
 * Format Python: 4-space indent normalization, semicolons split, blank line compaction
 */
function formatPython(code) {
  const rawLines = code.replace(/\r\n/g, '\n').replace(/\t/g, '    ').split('\n');
  const cleaned = [];
  for (let i = 0; i < rawLines.length; i++) {
    let l = rawLines[i].trimEnd();
    // Unpack chained semicolons if any outside strings: e.g. a = 1; b = 2
    if (l.includes(';') && !l.includes('#') && !l.includes('"') && !l.includes("'")) {
      const parts = l.split(';').map((p) => p.trim()).filter(Boolean);
      const indentMatch = rawLines[i].match(/^(\s*)/);
      const indent = indentMatch ? indentMatch[1] : '';
      parts.forEach((p) => cleaned.push(indent + p));
      continue;
    }
    cleaned.push(l);
  }

  // Clean excessive empty lines (more than 2 consecutive)
  const result = [];
  let blankCount = 0;
  for (const line of cleaned) {
    if (!line.trim()) {
      blankCount++;
      if (blankCount <= 2) result.push('');
    } else {
      blankCount = 0;
      result.push(line);
    }
  }
  return result.join('\n').trim();
}

/**
 * Format CSS with selector linebreaks and property indentation
 */
function formatCss(css) {
  let cleaned = css
    .replace(/\s*\{\s*/g, ' {\n  ')
    .replace(/\s*;\s*/g, ';\n  ')
    .replace(/\s*\}\s*/g, '\n}\n\n')
    .replace(/\n\s*\n\s*\}/g, '\n}')
    .replace(/  \}/g, '}');

  // Clean trailing spaces and excessive blank lines
  const lines = cleaned.split('\n');
  const result = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '' && (result.length === 0 || result[result.length - 1].trim() === '')) {
      continue;
    }
    result.push(line);
  }
  return result.join('\n').trim();
}

/**
 * Format HTML / XML with tag indentation
 */
function formatHtml(html) {
  let formatted = '';
  let indent = 0;
  const pad = () => '  '.repeat(indent);
  const tokens = html.replace(/>\s*</g, '>\n<').split('\n');

  tokens.forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) return;

    if (line.match(/^<\/\w/)) {
      indent = Math.max(0, indent - 1);
    }

    formatted += pad() + line + '\n';

    // Tags that open a block and are not self-closing or void elements
    const isOpeningTag =
      line.match(/^<([a-zA-Z0-9_-]+)[^>]*[^\/]?>$/) &&
      !line.startsWith('<!') &&
      !line.startsWith('<?') &&
      !line.match(/^<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)/i);

    if (isOpeningTag && !line.includes('</')) {
      indent++;
    }
  });

  return formatted.trim();
}

/**
 * Format SQL statements
 */
function formatSql(sql) {
  return sql
    .replace(
      /\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|LEFT JOIN|RIGHT JOIN|INNER JOIN|OUTER JOIN|JOIN|UNION|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM)\b/gi,
      '\n$1'
    )
    .trim();
}

/**
 * Universal C-style, JS, TS, Java, C++, C#, Go, Rust, PHP Smart Multi-Line Formatter.
 * Automatically expands collapsed single-line interfaces, types, classes, functions, and statements
 * into standard, multi-line, 2-space indented source code with clean blank lines between declarations.
 */
function formatCStyleSmart(code, lang = 'javascript') {
  if (!code || typeof code !== 'string') return '';
  const text = code.replace(/\r\n/g, '\n');

  let uncollapsed = '';
  let i = 0;
  const len = text.length;
  let parenDepth = 0;

  function isSingleLineObject(startIdx) {
    let depth = 0;
    const before = text.slice(Math.max(0, startIdx - 30), startIdx);
    if (/\b(?:interface|class|enum|namespace)\s+[a-zA-Z0-9_$<>,\s]+$/i.test(before)) {
      return false;
    }
    for (let k = startIdx; k < len; k++) {
      const c = text[k];
      if (c === '\n') return false;
      if (c === '{') depth++;
      else if (c === '}') {
        depth--;
        if (depth === 0) return true;
      } else if (c === ';' && depth === 1) {
        return false;
      }
    }
    return false;
  }

  while (i < len) {
    const ch = text[i];
    const next = text[i + 1] || '';

    // Single-line comment
    if (ch === '/' && next === '/') {
      const end = text.indexOf('\n', i);
      if (end === -1) {
        uncollapsed += text.slice(i);
        break;
      }
      uncollapsed += text.slice(i, end + 1);
      i = end + 1;
      continue;
    }

    // Multi-line comment
    if (ch === '/' && next === '*') {
      const end = text.indexOf('*/', i + 2);
      if (end === -1) {
        uncollapsed += text.slice(i);
        break;
      }
      uncollapsed += text.slice(i, end + 2);
      i = end + 2;
      continue;
    }

    // String literals: "...", '...', `...`
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      uncollapsed += quote;
      i++;
      while (i < len) {
        const c = text[i];
        uncollapsed += c;
        if (c === '\\') {
          i++;
          if (i < len) uncollapsed += text[i];
        } else if (c === quote) {
          break;
        }
        i++;
      }
      i++;
      continue;
    }

    // Regex literal check: /.../
    if (ch === '/' && (i === 0 || /[\s\(=,:;!&|\[]/.test(text[i - 1]))) {
      let j = i + 1;
      let isRegex = false;
      while (j < len && text[j] !== '\n') {
        if (text[j] === '\\') {
          j += 2;
          continue;
        }
        if (text[j] === '/') {
          isRegex = true;
          j++;
          break;
        }
        j++;
      }
      if (isRegex) {
        while (j < len && /[gimsuy]/.test(text[j])) j++;
        uncollapsed += text.slice(i, j);
        i = j;
        continue;
      }
    }

    // Parentheses (inside for loops, conditions, parameter lists, etc.)
    if (ch === '(') {
      parenDepth++;
      uncollapsed += ch;
      i++;
      continue;
    }
    if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      uncollapsed += ch;
      i++;
      continue;
    }

    // Semicolon outside parens -> ensure newline if followed by code on the same line
    if (ch === ';') {
      uncollapsed += ch;
      if (parenDepth === 0) {
        let k = i + 1;
        while (k < len && (text[k] === ' ' || text[k] === '\t')) k++;
        if (k < len && text[k] !== '\n' && text[k] !== '}') {
          uncollapsed += '\n';
        }
      }
      i++;
      continue;
    }

    // Opening brace
    if (ch === '{') {
      // Check if empty {}
      let k = i + 1;
      while (k < len && (text[k] === ' ' || text[k] === '\t')) k++;
      if (k < len && text[k] === '}') {
        uncollapsed += '{}';
        i = k + 1;
        continue;
      }
      // Check if simple single-line object literal without semicolons like { a: 1, b: 2 }
      if (isSingleLineObject(i)) {
        uncollapsed += ch;
        i++;
        continue;
      }

      // Avoid double space before '{'
      const endsWithSpace = uncollapsed.endsWith(' ') || uncollapsed.endsWith('\n');
      uncollapsed += endsWithSpace ? '{\n' : ' {\n';
      i++;
      while (i < len && (text[i] === ' ' || text[i] === '\t')) i++;
      continue;
    }

    // Closing brace
    if (ch === '}') {
      // If preceded by a single-line object literal that was left intact on this line
      const lastLineBreak = uncollapsed.lastIndexOf('\n');
      const curLine = lastLineBreak === -1 ? uncollapsed : uncollapsed.slice(lastLineBreak + 1);
      if (curLine.includes('{') && !curLine.includes('\n')) {
        uncollapsed += ch;
        i++;
        continue;
      }

      // Check if followed by ';' like '};'
      let k = i + 1;
      while (k < len && (text[k] === ' ' || text[k] === '\t')) k++;
      if (k < len && text[k] === ';') {
        uncollapsed += '\n};\n';
        i = k + 1;
        continue;
      }
      uncollapsed += '\n}\n';
      i++;
      continue;
    }

    uncollapsed += ch;
    i++;
  }

  // Second pass: Indentation and clean lines
  const rawLines = uncollapsed.split('\n');
  const cleanedLines = [];
  let indent = 0;
  const indentStr = '  ';

  for (let rawLine of rawLines) {
    let line = rawLine.trim();
    if (!line) continue;

    // Handle lines starting with closing tokens
    if (line.startsWith('}') || line.startsWith(']') || line.startsWith(')')) {
      indent = Math.max(0, indent - 1);
    }

    // Clean up '} else {' or '} catch'
    line = line.replace(/^\}\s*else\s*\{/i, '} else {');
    line = line.replace(/^\}\s*catch\s*(\([^)]*\))\s*\{/i, '} catch $1 {');
    line = line.replace(/^\}\s*finally\s*\{/i, '} finally {');

    cleanedLines.push(indentStr.repeat(indent) + line);

    // Increase indent if line ends with '{' or '['
    // But NOT if it's '{}' or '[]'
    if (
      (line.endsWith('{') || line.endsWith('[') || line.endsWith('(')) &&
      !line.endsWith('{}') &&
      !line.endsWith('[]') &&
      !line.endsWith('()')
    ) {
      indent++;
    }
  }

  // Third pass: Add clean empty lines between top-level declarations
  const formatted = [];
  for (let idx = 0; idx < cleanedLines.length; idx++) {
    const cur = cleanedLines[idx];
    const prev = cleanedLines[idx - 1] || '';

    // Add empty line before top-level interface, class, function, export, or comment header
    if (idx > 0 && !cur.startsWith('  ')) {
      const isTopLevelDef = /^(interface|class|export|function|const|let|var|type|enum)\b/.test(cur) || cur.startsWith('//');
      const prevWasClosingBrace = prev.trim() === '}' || prev.trim() === '};' || prev.trim().endsWith('}');
      if (isTopLevelDef && prevWasClosingBrace) {
        formatted.push('');
      }
    }
    formatted.push(cur);
  }

  return formatted.join('\n').trim();
}
