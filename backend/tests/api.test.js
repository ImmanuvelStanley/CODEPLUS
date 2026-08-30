const request = require('supertest');
const app = require('../src/app');
const { deriveCodeComplexity, repairPartialJson } = require('../src/services/ai.services');
const { analyzeCodeBugs, executeCode } = require('../src/services/compiler.services');

jest.setTimeout(30000);

describe('AI Code Reviewer — Backend API Test Suite', () => {
  describe('GET /health', () => {
    it('should return 200 OK and health status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.version).toBe('2.0.0');
    });
  });

  describe('GET /api/meta', () => {
    it('should return supported languages and review modes', async () => {
      const res = await request(app).get('/api/meta');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.languages)).toBe(true);
      expect(Array.isArray(res.body.data.reviewModes)).toBe(true);
      expect(res.body.data.languages).toContain('python');
      expect(res.body.data.languages).toContain('javascript');
    });
  });

  describe('POST /ai/get-review validation', () => {
    it('should reject empty code with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/ai/get-review')
        .send({ code: '', language: 'python', reviewMode: 'general' });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /ai/ask-assistant validation', () => {
    it('should reject missing question with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/ai/ask-assistant')
        .send({ code: 'def foo(): pass', language: 'python', question: '' });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /ai/execute-code', () => {
    it('should execute valid JavaScript code in Node.js VM sandbox', async () => {
      const res = await request(app)
        .post('/ai/execute-code')
        .send({
          code: 'const a = 10; const b = 20; console.log("Sum is:", a + b);',
          language: 'javascript'
        });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.verified).toBe(true);
      expect(res.body.data.output).toContain('Sum is: 30');
    });

    it('should catch runtime syntax errors safely in sandbox', async () => {
      const res = await request(app)
        .post('/ai/execute-code')
        .send({
          code: 'function broken() { if (true) { return }',
          language: 'javascript'
        });
      expect(res.status).toBe(200);
      expect(res.body.data.verified).toBe(false);
    });
  });

  describe('AST & Static Complexity Analysis', () => {
    it('should calculate O(n) for single loops and O(n^2) for nested loops', () => {
      const linearCode = 'for (let i = 0; i < n; i++) { sum += i; }';
      const quadCode = 'for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { sum += i * j; } }';

      const linearComp = deriveCodeComplexity(linearCode, 'javascript');
      const quadComp = deriveCodeComplexity(quadCode, 'javascript');

      expect(linearComp.time).toBe('O(n)');
      expect(quadComp.time).toBe('O(n^2)');
    });
  });

  describe('JSON Partial Stream Repair', () => {
    it('should successfully repair unclosed JSON objects and arrays', () => {
      const brokenJson = '{"summary": "Code review complete", "issues": [{"title": "Null Pointer"';
      const repaired = repairPartialJson(brokenJson);
      expect(repaired).not.toBeNull();
      expect(repaired.summary).toBe('Code review complete');
      expect(repaired.issues[0].title).toBe('Null Pointer');
    });
  });

  describe('Persona Auto-Routing Engine', () => {
    it('should auto-route bug queries to Code Debugger', async () => {
      const res = await request(app)
        .post('/ai/ask-assistant')
        .send({
          code: 'def foo(): pass',
          language: 'python',
          question: 'Why is this function failing with a TypeError on line 5? Fix the bug'
        });
      expect(res.status).toBe(200);
      expect(res.body.data.personaLevel).toBe('debugger');
      expect(res.body.data.level).toBe('Code Debugger');
    });

    it('should auto-route optimization queries to Performance Optimizer', async () => {
      const res = await request(app)
        .post('/ai/ask-assistant')
        .send({
          code: 'def foo(): pass',
          language: 'python',
          question: 'How to optimize time complexity and Big-O memory footprint?'
        });
      expect(res.status).toBe(200);
      expect(res.body.data.personaLevel).toBe('optimizer');
      expect(res.body.data.level).toBe('Performance Optimizer');
    });

    it('should auto-route security queries to Principal Architect', async () => {
      const res = await request(app)
        .post('/ai/ask-assistant')
        .send({
          code: 'def foo(): pass',
          language: 'python',
          question: 'Audit this code for OWASP SQL injection and concurrency race conditions'
        });
      expect(res.status).toBe(200);
      expect(res.body.data.personaLevel).toBe('architect');
      expect(res.body.data.level).toBe('Principal Architect');
    });
  });
});
