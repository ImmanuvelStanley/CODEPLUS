import { describe, it, expect } from 'vitest';
import React from 'react';
import ReactDOMServer from 'react-dom/server';

// Polyfills
globalThis.localStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
  clear: () => {},
};

import ReviewPanel from '../features/reviews/ReviewPanel';

describe('ReviewPanel & CODEPLUS NOVA Rendering', () => {
  const mockResult = {
    detectedLanguage: 'javascript',
    summary: 'Analysis complete',
    metrics: { healthScore: 90, grade: 'A' },
    issues: [],
    testCases: [],
  };

  it('should render ReviewPanel with empty chatLog without error', () => {
    const html = ReactDOMServer.renderToString(
      <ReviewPanel
        result={mockResult}
        originalCode="function add(a, b) { return a + b; }"
        reviewMode="clean-code"
      />
    );

    expect(html).toContain('CODEPLUS NOVA');
    expect(html).toContain('Suggested Queries &amp; One-Click Audits');
  });

  it('renders correctly with test suite in test-generation mode', () => {
    const richResult = {
      ...mockResult,
      testCases: [
        { name: 'Boundary test', description: 'Handles 0 values', code: 'expect(add(0, 0)).toBe(0);' }
      ],
      learningResources: [
        { title: 'MDN JavaScript Functions', url: 'https://developer.mozilla.org' }
      ]
    };

    const html = ReactDOMServer.renderToString(
      <ReviewPanel
        result={richResult}
        originalCode="function add(a, b) { return a + b; }"
        reviewMode="test-generation"
      />
    );

    expect(html).toContain('Boundary test');
    expect(html).toContain('CODEPLUS NOVA');
  });
});
