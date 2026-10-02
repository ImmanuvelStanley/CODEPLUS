import { Decoration, ViewPlugin } from '@codemirror/view';
import { RangeSetBuilder } from '@codemirror/state';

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
    const match = hint.match(/(?:lines?|L)\s*(\d+)/i);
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
        const builder = new RangeSetBuilder();
        const doc = view.state.doc;
        const totalLines = doc.lines;

        // Collect and sort decorations by position
        const sortedMarks = [];

        issues.forEach((issue) => {
          const lineNum = extractLineNumber(issue, totalLines);
          if (lineNum > 0 && lineNum <= totalLines) {
            const line = doc.line(lineNum);
            const sev = (issue.severity || 'high').toLowerCase();

            // Line decoration (subtle tinted background and left border)
            builder.add(
              line.from,
              line.from,
              Decoration.line({
                class: `cm-diagnostic-line cm-diagnostic-line--${sev}`,
                attributes: { 'data-issue-title': issue.title || 'Issue' },
              })
            );

            // Text mark decoration (wavy squiggly underline)
            if (line.length > 0) {
              sortedMarks.push({
                from: line.from,
                to: line.to,
                severity: sev,
              });
            }
          }
        });

        // Add sorted text squiggly marks
        sortedMarks.sort((a, b) => a.from - b.from);
        sortedMarks.forEach((mark) => {
          builder.add(
            mark.from,
            mark.to,
            Decoration.mark({
              class: `cm-diagnostic-squiggly cm-diagnostic--${mark.severity}`,
            })
          );
        });

        return builder.finish();
      }
    },
    {
      decorations: (v) => v.decorations,
    }
  );
}
