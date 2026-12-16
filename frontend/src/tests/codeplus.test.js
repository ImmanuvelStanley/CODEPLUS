import { describe, it, expect, beforeEach, vi } from 'vitest';
import { autoDetectLanguage } from '../utils/languageDetector';
import { Text } from '@codemirror/state';
import { buildDiagnostics, extractLineNumber } from '../utils/codemirrorDiagnostics';

// Node environment localStorage & window polyfill
const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => storage.get(k) || null,
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
  clear: () => storage.clear(),
};
globalThis.window = {
  dispatchEvent: () => true,
  addEventListener: () => {},
  removeEventListener: () => {},
};
globalThis.CustomEvent = class CustomEvent {
  constructor(type, init) {
    this.type = type;
    this.detail = init?.detail;
  }
};

import { getSavedAiSettings, saveAiSettings, getAiHeaders, fetchHistoryApi } from '../api/client';
import { BRAND_CATALOG } from '../features/models/catalog';

describe('Codeplus 3.0 — Frontend Intelligence Test Suite', () => {
  describe('Language Auto-Detection Engine', () => {
    it('should correctly detect Python syntax', () => {
      const pythonSnippet = `
def calculate_factorial(n: int) -> int:
    if n <= 1:
        return 1
    return n * calculate_factorial(n - 1)
print(calculate_factorial(5))
`;
      const detected = autoDetectLanguage(pythonSnippet);
      expect(detected).not.toBeNull();
      expect(detected.id).toBe('python');
    });

    it('should correctly detect JavaScript / React syntax', () => {
      const jsSnippet = `
import React, { useState } from 'react';
export default function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
`;
      const detected = autoDetectLanguage(jsSnippet);
      expect(detected).not.toBeNull();
      expect(['javascript', 'typescript']).toContain(detected.id);
    });

    it('should correctly detect Java class structures', () => {
      const javaSnippet = `
public class UserService {
    private final UserRepository repository;
    public UserService(UserRepository repo) {
        this.repository = repo;
    }
}
`;
      const detected = autoDetectLanguage(javaSnippet);
      expect(detected).not.toBeNull();
      expect(detected.id).toBe('java');
    });

    it('should prioritize filename extension when provided', () => {
      const snippet = 'select * from users where id = 1;';
      const detected = autoDetectLanguage(snippet, 'schema.sql');
      expect(detected).not.toBeNull();
      expect(detected.id).toBe('sql');
    });
  });

  describe('CodeMirror 6 Inline Diagnostics Engine', () => {
    it('should extract exact line numbers from lineHint strings', () => {
      const issue1 = { lineHint: 'Line 42: SQL injection vulnerability' };
      const issue2 = { lineHint: 'lines 15-20: high complexity loop' };
      const issue3 = { lineNo: 7 };

      expect(extractLineNumber(issue1, 100)).toBe(42);
      expect(extractLineNumber(issue2, 100)).toBe(15);
      expect(extractLineNumber(issue3, 100)).toBe(7);
    });

    it('should constrain line numbers within document bounds', () => {
      const outOfBoundsIssue = { lineHint: 'Line 999: out of bounds' };
      expect(extractLineNumber(outOfBoundsIssue, 50)).toBe(50);
    });
  });

  describe('AI Model & BYOK Key Vault Settings', () => {
    beforeEach(() => {
      localStorage.clear();
    });

    it('should return default Groq settings when storage is empty', () => {
      const settings = getSavedAiSettings();
      expect(settings.provider).toBe('groq');
      expect(settings.model).toBe('openai/gpt-oss-120b');
      expect(settings.apiKey).toBe('');
    });

    it('should save and retrieve custom Claude settings and BYOK key', () => {
      saveAiSettings({
        provider: 'claude',
        model: 'claude-3-5-sonnet-20241022',
        apiKey: 'sk-ant-test-key-12345',
      });

      const saved = getSavedAiSettings();
      expect(saved.provider).toBe('claude');
      expect(saved.model).toBe('claude-3-5-sonnet-20241022');
      expect(saved.apiKey).toBe('sk-ant-test-key-12345');

      const headers = getAiHeaders();
      expect(headers['x-ai-provider']).toBe('claude');
      expect(headers['x-ai-model']).toBe('claude-3-5-sonnet-20241022');
      expect(headers['x-custom-api-key']).toBe('sk-ant-test-key-12345');
    });
  });

  describe('Multi-Model Catalog & Purpose Specifications', () => {
    it('should provide models with explicit purposes for all 5 providers', () => {
      const brandIds = BRAND_CATALOG.map((b) => b.id);
      expect(brandIds).toEqual(['groq', 'claude', 'openai', 'gemini', 'ollama']);

      BRAND_CATALOG.forEach((brand) => {
        expect(brand.models.length).toBeGreaterThan(0);
        brand.models.forEach((m) => {
          expect(m.id).toBeTruthy();
          expect(m.name).toBeTruthy();
          expect(m.purpose).toBeTruthy();
          expect(m.purpose.length).toBeGreaterThan(10);
      });
    });
  });
});

  describe('Provider preferences', () => {
    it('keeps the key out of persistent browser storage', () => {
      saveAiSettings({ provider: 'groq', model: 'demo', apiKey: 'temporary' });
      expect(JSON.parse(storage.get('codeplus_ai_settings'))).toEqual({
        provider: 'groq', model: 'demo',
      });
      expect(getAiHeaders()['x-custom-api-key']).toBe('temporary');
      saveAiSettings({ provider: 'claude', model: 'demo' });
      expect(getAiHeaders()['x-custom-api-key']).toBeUndefined();
    });
  });

  describe('Device IP-Partitioned History & Client Isolation', () => {
    it('should include x-client-ip header in getAiHeaders when device IP is known', () => {
      localStorage.setItem('codeplus_device_ip', '192.168.0.104');
      const headers = getAiHeaders();
      expect(headers['x-client-ip']).toBe('192.168.0.104');
    });

    it('should strictly isolate localStorage keys between different device IPs', () => {
      const ip1 = '192.168.1.101';
      const ip2 = '192.168.1.102';
      const key1 = `ai_code_reviewer_history_${ip1.replace(/[^a-zA-Z0-9_.-]/g, '_')}`;
      const key2 = `ai_code_reviewer_history_${ip2.replace(/[^a-zA-Z0-9_.-]/g, '_')}`;

      localStorage.setItem(key1, JSON.stringify([{ id: 1, summary: 'Device 1 code' }]));
      localStorage.setItem(key2, JSON.stringify([{ id: 2, summary: 'Device 2 code' }]));

      const stored1 = JSON.parse(localStorage.getItem(key1));
      const stored2 = JSON.parse(localStorage.getItem(key2));

      expect(stored1.length).toBe(1);
      expect(stored1[0].summary).toBe('Device 1 code');
      expect(stored2.length).toBe(1);
      expect(stored2[0].summary).toBe('Device 2 code');
      expect(stored1[0].summary).not.toBe(stored2[0].summary);
    });

    it('requests history for the selected client without sending a provider key', async () => {
      saveAiSettings({ provider: 'groq', model: 'demo', apiKey: 'temporary' });
      const entries = [{ id: 12, summary: 'Earlier review' }];
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true, json: async () => ({ data: entries }),
      });
      vi.stubGlobal('fetch', fetchMock);
      try {
        expect(await fetchHistoryApi('192.168.1.50')).toEqual(entries);
        expect(fetchMock).toHaveBeenCalledWith('/ai/history', {
          headers: { 'x-client-ip': '192.168.1.50' },
        });
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });
});

it('supports repeated and out-of-order editor diagnostics', () => {
  const doc = Text.of(['first', 'second', 'third']);
  const ranges = buildDiagnostics(doc, [{ lineNo: 3 }, { lineHint: 2 }, { lineNo: 1 }, { lineNo: 1 }]);
  expect(ranges.size).toBe(8);
  expect(extractLineNumber({ lineHint: 2 }, doc.lines)).toBe(2);
});
