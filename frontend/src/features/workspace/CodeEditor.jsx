import '../../styles/diagnostics.css';
import React, { useMemo, useRef } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { getLanguageById } from '../../utils/languages';
import { createDiagnosticsExtension } from '../../utils/codemirrorDiagnostics';

export default function CodeEditor({
  code,
  onChange,
  language,
  readOnly = false,
  issues = [],
  height = '460px',
  minHeight = '320px',
}) {
  const editorRef = useRef(null);

  const extensions = useMemo(() => {
    const lang = getLanguageById(language);
    const exts = [];
    try {
      const ext = lang.extension();
      if (ext) exts.push(ext);
    } catch {}

    if (issues && issues.length > 0) {
      const diagExt = createDiagnosticsExtension(issues);
      if (diagExt) exts.push(diagExt);
    }

    return exts;
  }, [language, issues]);

  // Determine effective height style to prevent infinite vertical runaway on long code
  const effectiveHeight = height || '460px';

  return (
    <div className="editor-wrapper">
      <CodeMirror
        placeholder="Paste your code here…"
        ref={editorRef}
        value={code}
        onChange={onChange}
        theme="dark"
        extensions={extensions}
        readOnly={readOnly}
        height={effectiveHeight}
        minHeight={minHeight}
        maxHeight={effectiveHeight}
        basicSetup={{
          lineNumbers: true,
          highlightActiveLineGutter: true,
          highlightActiveLine: true,
          foldGutter: true,
          bracketMatching: true,
          autocompletion: true,
          closeBrackets: true,
          indentOnInput: true,
        }}
      />
    </div>
  );
}
