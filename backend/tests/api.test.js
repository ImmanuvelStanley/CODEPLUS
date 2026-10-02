const request = require('supertest');
const app = require('../src/app');
const { deriveCodeComplexity, repairPartialJson } = require('../src/services/ai.services');
const { analyzeCodeBugs, executeCode } = require('../src/services/compiler.services');

jest.setTimeout(60000);

describe('AI Code Reviewer — Backend API Test Suite', () => {
  describe('GET /health', () => {
    it('should return 200 OK and health status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.version).toBe('3.0.0');
    });
  });

  describe('GET /api/meta', () => {
    it('should return supported languages, review modes, and AI providers', async () => {
      const res = await request(app).get('/api/meta');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.languages)).toBe(true);
      expect(Array.isArray(res.body.data.reviewModes)).toBe(true);
      expect(res.body.data.languages).toContain('python');
      expect(res.body.data.languages).toContain('javascript');
      expect(res.body.data.providers).toBeDefined();
      expect(res.body.data.providers.groq).toBeDefined();
      expect(res.body.data.providers.claude).toBeDefined();
      expect(res.body.data.providers.openai).toBeDefined();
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

    it('should execute valid Python code in native Python 3 runtime', async () => {
      const res = await request(app)
        .post('/ai/execute-code')
        .send({
          code: 'val = sum([10, 20, 30])\nprint(f"Computed: {val}")',
          language: 'python'
        });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.verified).toBe(true);
      expect(res.body.data.output).toContain('Computed: 60');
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
    }, 60000);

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
    }, 60000);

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
    }, 60000);
  });

  describe('Review Permalinks & Persistent Storage (/ai/share)', () => {
    let sharedId = '';

    it('should persist a review and return a unique permalink ID', async () => {
      const res = await request(app)
        .post('/ai/share')
        .send({
          code: 'function test() { return 42; }',
          language: 'javascript',
          reviewMode: 'clean-code',
          result: { summary: 'Code looks good', issues: [] }
        });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toMatch(/^cp_[a-f0-9]{10}$/);
      expect(res.body.data.language).toBe('javascript');
      sharedId = res.body.data.id;
    });

    it('should retrieve the persisted review by ID', async () => {
      expect(sharedId).toBeTruthy();
      const res = await request(app).get(`/ai/share/${sharedId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(sharedId);
      expect(res.body.data.code).toContain('function test()');
      expect(res.body.data.result.summary).toBe('Code looks good');
    });

    it('should return 404 for non-existent permalink ID', async () => {
      const res = await request(app).get('/ai/share/non_existent_id_999');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Device IP-Isolated History & Multi-User Concurrency (/ai/history)', () => {
    const ipUserA = '192.168.1.101';
    const ipUserB = '192.168.1.102';

    beforeAll(async () => {
      // Clear previous histories for clean state
      await request(app).delete('/ai/history').set('x-forwarded-for', ipUserA);
      await request(app).delete('/ai/history').set('x-forwarded-for', ipUserB);
    });

    it('should correctly identify requesting client IP via /ai/client-info', async () => {
      const resA = await request(app)
        .get('/ai/client-info')
        .set('x-forwarded-for', ipUserA);
      expect(resA.status).toBe(200);
      expect(resA.body.success).toBe(true);
      expect(resA.body.ip).toBe(ipUserA);

      const resB = await request(app)
        .get('/ai/client-info')
        .set('x-forwarded-for', ipUserB);
      expect(resB.status).toBe(200);
      expect(resB.body.ip).toBe(ipUserB);
    });

    it('should keep histories strictly isolated between User A and User B concurrently', async () => {
      // User A saves a review
      const saveResA = await request(app)
        .post('/ai/history')
        .set('x-forwarded-for', ipUserA)
        .send({
          code: 'const userA = "exclusive to device A";',
          language: 'javascript',
          reviewMode: 'security',
          summary: 'User A Security Review',
          result: { summary: 'User A Summary' },
        });
      expect(saveResA.status).toBe(200);
      expect(saveResA.body.clientIp).toBe(ipUserA);
      const userAEntryId = saveResA.body.data.id;

      // User B saves a different review
      const saveResB = await request(app)
        .post('/ai/history')
        .set('x-forwarded-for', ipUserB)
        .send({
          code: 'const userB = "exclusive to device B";',
          language: 'python',
          reviewMode: 'performance',
          summary: 'User B Performance Review',
          result: { summary: 'User B Summary' },
        });
      expect(saveResB.status).toBe(200);
      expect(saveResB.body.clientIp).toBe(ipUserB);

      // Verify User A only sees User A's history
      const getResA = await request(app)
        .get('/ai/history')
        .set('x-forwarded-for', ipUserA);
      expect(getResA.status).toBe(200);
      expect(getResA.body.data.length).toBe(1);
      expect(getResA.body.data[0].code).toContain('exclusive to device A');
      expect(getResA.body.data[0].code).not.toContain('device B');

      // Verify User B only sees User B's history
      const getResB = await request(app)
        .get('/ai/history')
        .set('x-forwarded-for', ipUserB);
      expect(getResB.status).toBe(200);
      expect(getResB.body.data.length).toBe(1);
      expect(getResB.body.data[0].code).toContain('exclusive to device B');
      expect(getResB.body.data[0].code).not.toContain('device A');

      // Deleting User A's item should leave User B completely untouched
      await request(app)
        .delete(`/ai/history/${userAEntryId}`)
        .set('x-forwarded-for', ipUserA);

      const checkAAfterDelete = await request(app)
        .get('/ai/history')
        .set('x-forwarded-for', ipUserA);
      expect(checkAAfterDelete.body.data.length).toBe(0);

      const checkBAfterDelete = await request(app)
        .get('/ai/history')
        .set('x-forwarded-for', ipUserB);
      expect(checkBAfterDelete.body.data.length).toBe(1);
      expect(checkBAfterDelete.body.data[0].code).toContain('exclusive to device B');
    });

    it('should clear history only for requesting IP without affecting others', async () => {
      // Re-add an item for User A
      await request(app)
        .post('/ai/history')
        .set('x-forwarded-for', ipUserA)
        .send({
          code: 'const userA_readded = true;',
          language: 'javascript',
          result: { summary: 'Re-added' },
        });

      // Clear User A history
      const clearRes = await request(app)
        .delete('/ai/history')
        .set('x-forwarded-for', ipUserA);
      expect(clearRes.status).toBe(200);
      expect(clearRes.body.cleared).toBe(true);

      // User A history is 0
      const listA = await request(app)
        .get('/ai/history')
        .set('x-forwarded-for', ipUserA);
      expect(listA.body.data.length).toBe(0);

      // User B history still intact!
      const listB = await request(app)
        .get('/ai/history')
        .set('x-forwarded-for', ipUserB);
      expect(listB.body.data.length).toBe(1);
      expect(listB.body.data[0].code).toContain('exclusive to device B');
    });
  });
});

