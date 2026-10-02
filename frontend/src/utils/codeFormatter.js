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
  if (!code || typeof code !== 'string') return '';

  let normalized = code
    .replace(/\r\n/g, '\n')
    .replace(/\s*\{\s*/g, ' {\n')
    .replace(/\s*\}\s*else\s*\{\s*/gi, ' } else {\n')
    .replace(/\s*\}\s*catch\s*(\([^)]*\))\s*\{\s*/gi, ' } catch $1 {\n')
    .replace(/\s*\}\s*finally\s*\{\s*/gi, ' } finally {\n')
    .replace(/\s*\}\s*/g, '\n}\n')
    .replace(/;\s*(?!\s*[\)\w$])/g, ';\n');

  let formatted = '';
  let indent = 0;
  const pad = () => '  '.repeat(indent);
  const lines = normalized.split('\n');

  lines.forEach((l) => {
    const trimmed = l.trim();
    if (!trimmed) return;

    if (trimmed.startsWith('}') || trimmed.startsWith(']') || trimmed.startsWith(')')) {
      indent = Math.max(0, indent - 1);
    }

    formatted += pad() + trimmed + '\n';

    if (trimmed.endsWith('{') && !trimmed.startsWith('{') && !trimmed.includes('}')) {
      indent++;
    } else if (trimmed === '{') {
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
