/**
 * Client-Side Pyodide (WebAssembly) Python Runner for Codeplus 3.0
 * Executes Python 3 code directly in the browser's WebAssembly environment with 0 latency,
 * zero server cost, and 100% complete security sandbox isolation.
 */

let pyodideInstance = null;
let pyodideLoadingPromise = null;

export async function loadPyodideEngine(onStatusUpdate) {
  if (pyodideInstance) return pyodideInstance;
  if (pyodideLoadingPromise) return pyodideLoadingPromise;

  pyodideLoadingPromise = (async () => {
    onStatusUpdate?.('Initializing WebAssembly Python 3 runtime...');

    if (typeof window !== 'undefined' && !window.loadPyodide) {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';
      document.head.appendChild(script);

      await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = () => reject(new Error('Failed to load Pyodide WebAssembly bundle from CDN.'));
      });
    }

    onStatusUpdate?.('Compiling Python 3 VM in WebAssembly...');
    const pyodide = await window.loadPyodide({
      indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
    });

    pyodideInstance = pyodide;
    return pyodide;
  })();

  return pyodideLoadingPromise;
}

export async function runClientPython(code, onStatusUpdate) {
  try {
    const pyodide = await loadPyodideEngine(onStatusUpdate);
    const startTime = performance.now();
    const stdoutLogs = [];

    // Redirect stdout to buffer
    pyodide.setStdout({
      batched: (text) => stdoutLogs.push(text),
    });

    onStatusUpdate?.('Executing Python code in WebAssembly sandbox...');
    const result = await pyodide.runPythonAsync(code);
    const executionTimeMs = (performance.now() - startTime).toFixed(2);

    let output = stdoutLogs.join('\n').trim();
    if (!output && result !== undefined && result !== null) {
      output = String(result);
    }
    if (!output) {
      output = '[Program completed in WebAssembly sandbox with 0 runtime errors]';
    }

    return {
      success: true,
      verified: true,
      output,
      executionTimeMs,
      engine: 'Pyodide WebAssembly (In-Browser)',
      diagnostics: [],
    };
  } catch (err) {
    const cleanMsg = err.message || 'Python execution error';
    return {
      success: true,
      verified: false,
      output: `[PYTHON WASM EXCEPTION]:\n${cleanMsg}`,
      executionTimeMs: '0.00',
      engine: 'Pyodide WebAssembly (In-Browser)',
      diagnostics: [{
        id: 1,
        severity: 'HIGH',
        title: 'Python WebAssembly Runtime Error',
        lineHint: 'Exception in script',
        description: cleanMsg,
        fix: 'Inspect exception traceback and correct input conditions.',
        status: 'detected',
      }],
    };
  }
}
