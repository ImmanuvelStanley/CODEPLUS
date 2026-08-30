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

export function formatCodeSyntax(code, language = '') {
  if (!code || typeof code !== 'string') return '';
  let text = code.trim();

  // Strip wrapping markdown code fences if present
  text = text.replace(/^```(?:[a-zA-Z0-9_\-\+]+)?\s*\n?/i, '').replace(/\n?```\s*$/i, '');

  // Strip git diff / patch artifacts (+, -, @@) to ensure 100% clean source code
  text = stripGitDiffSymbols(text);

  // Handle double-escaped newlines leaked from raw JSON
  if (text.includes('\\n') && !text.includes('\n')) {
    text = text.replace(/\\n/g, '\n').replace(/\\t/g, '  ').replace(/\\"/g, '"');
  }

  const lang = (language || '').toLowerCase().trim();

  // 1. CSS / SCSS / LESS
  if (lang === 'css' || lang === 'scss' || lang === 'less' || (!lang && (text.includes(' {') || text.includes('font-family:') || text.includes('margin:')) && text.includes(';'))) {
    // If CSS is on 1 line or poorly formatted
    if (text.split('\n').length <= 3 && text.includes('{')) {
      return formatCss(text);
    }
  }

  // 2. JSON
  if (lang === 'json' || (text.startsWith('{') && text.endsWith('}')) || (text.startsWith('[') && text.endsWith(']'))) {
    if (text.split('\n').length <= 2) {
      try {
        return JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // Fall through
      }
    }
  }

  // 3. HTML / XML / SVG
  if (lang === 'html' || lang === 'xml' || lang === 'svg' || (!lang && text.startsWith('<') && text.includes('</'))) {
    if (text.split('\n').length <= 3) {
      return formatHtml(text);
    }
  }

  // 4. SQL
  if (lang === 'sql' || (!lang && /\b(SELECT|INSERT|UPDATE|DELETE|CREATE TABLE)\b/i.test(text))) {
    if (text.split('\n').length <= 2) {
      return formatSql(text);
    }
  }

  // 5. C-family / JS / TS / Java / C++ / C# / PHP / Go / Rust / Kotlin / Swift / Dart
  const isCStyle = [
    'javascript', 'typescript', 'js', 'ts', 'jsx', 'tsx',
    'java', 'c', 'cpp', 'c++', 'csharp', 'c#', 'cs',
    'php', 'go', 'rust', 'kotlin', 'swift', 'dart', 'solidity'
  ].includes(lang);

  if (isCStyle || (!lang && text.includes(';') && (text.includes('{') || text.includes('function') || text.includes('class')))) {
    if (text.split('\n').length <= 3 && (text.includes(';') || text.includes('{'))) {
      return formatCStyle(text);
    }
  }

  // 6. Python / Ruby / YAML (Indent preservation)
  if (lang === 'python' || lang === 'py') {
    // Ensure 4-space tabs
    return text.replace(/\t/g, '    ');
  }

  return text;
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
    const isOpeningTag = line.match(/^<([a-zA-Z0-9_-]+)[^>]*[^\/]?>$/) &&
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
 * Format C-family and JavaScript / TypeScript code
 */
function formatCStyle(code) {
  let normalized = code
    .replace(/\s*\{\s*/g, ' {\n')
    .replace(/\s*\}\s*/g, '\n}\n')
    .replace(/;\s*(?!\s*\))/g, ';\n');

  let formatted = '';
  let indent = 0;
  const pad = () => '  '.repeat(indent);
  const lines = normalized.split('\n');

  lines.forEach((l) => {
    const trimmed = l.trim();
    if (!trimmed) return;

    if (trimmed.startsWith('}')) {
      indent = Math.max(0, indent - 1);
    }

    formatted += pad() + trimmed + '\n';

    if (trimmed.endsWith('{')) {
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
    .replace(/\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|LEFT JOIN|RIGHT JOIN|INNER JOIN|OUTER JOIN|JOIN|UNION|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM)\b/gi, '\n$1')
    .trim();
}
