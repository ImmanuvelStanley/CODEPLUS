import React, { useMemo } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { getLanguageById } from '../utils/languages';

export default function CodeEditor({ code, onChange, language, readOnly = false }) {
  const extensions = useMemo(() => {
    const lang = getLanguageById(language);
    try {
      const ext = lang.extension();
      return [ext];
    } catch {
      return [];
    }
  }, [language]);

  return (
    <div className="editor-wrapper">
      <CodeMirror
        value={code}
        onChange={onChange}
        theme="light"
        extensions={extensions}
        readOnly={readOnly}
        height="auto"
        minHeight="350px"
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
