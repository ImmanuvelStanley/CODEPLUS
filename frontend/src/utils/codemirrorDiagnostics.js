import { Decoration, ViewPlugin } from '@codemirror/view';

/**
 * Extracts 1-indexed line number from issue lineHint or evidence
 */
export function extractLineNumber(issue, totalLines = 1) {
  if (!issue) return 1;

  if (typeof issue.lineNo === 'number' && issue.lineNo > 0) {
    return Math.min(issue.lineNo, totalLines);
  }

  const hint = issue.lineHint || issue.origLineNumber || '';
  if (hint) {
    if (/^\d+$/.test(hint)) return Math.max(1, Math.min(Number(hint), totalLines));
    const match = String(hint).match(/(?:lines?|L)\s*(\d+)/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > 0) return Math.min(num, totalLines);
    }
  }

  return 1;
}

/**
 * Creates CodeMirror 6 extension for inline squiggly underlines and line markers
 */
export function createDiagnosticsExtension(issues = []) {
  if (!Array.isArray(issues) || issues.length === 0) {
    return [];
  }

  return ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.decorations = this.buildDecorations(view);
      }

      update(update) {
        if (update.docChanged || update.viewportChanged) {
          this.decorations = this.buildDecorations(update.view);
        }
      }

      buildDecorations(view) {
        return buildDiagnostics(view.state.doc, issues);
      }
    },
    {
      decorations: (v) => v.decorations,
    }
  );
}

// A provider can return findings in severity order and several on the same line.
// Sort the line and text ranges together before handing them to CodeMirror.
export function buildDiagnostics(doc, issues) {
  const ranges = [];
  for (const issue of issues) {
    const line = doc.line(extractLineNumber(issue, doc.lines));
    const severity = String(issue.severity || 'info').toLowerCase();
    ranges.push(Decoration.line({
      class: `cm-diagnostic-line cm-diagnostic-line--${severity}`,
      attributes: { 'data-issue-title': issue.title || 'Issue' },
    }).range(line.from));
    if (line.length) {
      ranges.push(Decoration.mark({
        class: `cm-diagnostic-squiggly cm-diagnostic--${severity}`,
      }).range(line.from, line.to));
    }
  }
  return Decoration.set(ranges, true);
}
