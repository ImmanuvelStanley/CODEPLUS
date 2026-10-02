import { describe, it, expect } from 'vitest';

function parseTextToBlocksFixed(text) {
  if (!text) return [];
  const lines = text.split('\n');
  const blocks = [];
  let i = 0;
  let iterations = 0;

  while (i < lines.length) {
    iterations++;
    if (iterations > 500) {
      throw new Error(`INFINITE LOOP DETECTED at i=${i}, line="${lines[i]}"`);
    }

    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Table (|...|)
    if (trimmed.startsWith('|')) {
      const tableRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableRows.push(lines[i].trim());
        i++;
      }
      if (tableRows.length > 0) {
        const rawHeaders = tableRows[0].split('|').slice(1, -1);
        const headers = rawHeaders.length > 0 
          ? rawHeaders.map((c) => c.trim())
          : tableRows[0].split('|').map((c) => c.trim()).filter(Boolean);
        const rows = [];
        for (let r = 1; r < tableRows.length; r++) {
          const rowLine = tableRows[r];
          if (/^\|(\s*:?-+:?\s*\|)+$/.test(rowLine)) continue;
          const rawCells = rowLine.split('|').slice(1, -1);
          const cells = rawCells.length > 0 
            ? rawCells.map((c) => c.trim())
            : rowLine.split('|').map((c) => c.trim()).filter(Boolean);
          if (cells.length > 0) rows.push(cells);
        }
        blocks.push({ type: 'table', headers: headers.length > 0 ? headers : ['Item'], rows });
      }
      continue;
    }

    // 2. Horizontal Rules (---, ***, ___)
    if (/^(\*{3,}|-{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // 3. Headings (#, ##, ###, ####)
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      blocks.push({ type: 'heading', level: headingMatch[1].length, text: headingMatch[2] });
      i++;
      continue;
    }

    // 4. Blockquotes (> ...)
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s*/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', text: quoteLines.join(' ') });
      continue;
    }

    // 5. Unordered List (- , * , + )
    if (/^[\*\-\+]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[\*\-\+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[\*\-\+]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // 6. Ordered List (1. , 2. , etc.)
    if (/^[0-9]+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[0-9]+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[0-9]+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // 7. Regular Paragraph (collect contiguous text lines)
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('|') &&
      !/^(\*{3,}|-{3,}|_{3,})$/.test(lines[i].trim()) &&
      !/^(#{1,6})\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^[\*\-\+]\s+/.test(lines[i].trim()) &&
      !/^[0-9]+\.\s+/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i++;
    }

    // Guaranteed progress: if pLines didn't consume lines[i], consume it now
    if (pLines.length === 0 && i < lines.length) {
      pLines.push(lines[i].trim());
      i++;
    }

    if (pLines.length > 0) {
      blocks.push({ type: 'p', text: pLines.join(' ') });
    }
  }
  return blocks;
}

describe('ClaudeTextSection Parser Loop Check', () => {
  it('safely handles single pipe during streaming', () => {
    const blocks = parseTextToBlocksFixed('|');
    expect(blocks.length).toBeGreaterThan(0);
    expect(blocks[0].type).toBe('table');
  });

  it('safely handles hash without space', () => {
    const blocks = parseTextToBlocksFixed('#include <stdio.h>');
    expect(blocks.length).toBeGreaterThan(0);
    expect(blocks[0].type).toBe('p');
  });

  it('safely handles partial markdown table during streaming', () => {
    const streamPartial = '| Observation | Mitigation |\n| Lack of checks |';
    const blocks = parseTextToBlocksFixed(streamPartial);
    expect(blocks.length).toBe(1);
    expect(blocks[0].type).toBe('table');
  });
});
