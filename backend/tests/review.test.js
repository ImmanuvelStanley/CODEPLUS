const { generateLocalAnalysisFallback } = require('../src/services/ai/localReview');
const { computeModelConsensus } = require('../src/services/ai/comparison.services');
const { callProviderCompletion } = require('../src/services/ai/providers');

const sample = 'def add(a, b):\n    return a + b';
const local = generateLocalAnalysisFallback(sample, 'python', 'test-generation');

test('local reviews identify test ideas and do not claim verification', () => {
  expect(local.source).toBe('local');
  expect(local.metrics).not.toHaveProperty('criticVerification');
  expect(local.metrics).not.toHaveProperty('groundedAccuracy');
  expect(local.testCases.length).toBeGreaterThan(0);
  expect(local.testCases.every(testCase => !testCase.code)).toBe(true);
});

test('local checks never count as independent model responses', () => {
  const run = result => ({ status: 'fulfilled', value: { name: 'Review', result } });
  expect(computeModelConsensus([run(local), run(local)]).agreementScore).toBeNull();
  expect(computeModelConsensus([run(local), run({ issues: [] })]).agreementScore).toBeNull();
});

test('a comparison uses the requested Groq model and personal key without substitution', async () => {
  const request = jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true, json: async () => ({ choices: [{ message: { content: 'sample' } }] }),
  });
  try {
    const response = await callProviderCompletion({
      provider: 'groq', model: 'test-model', apiKey: 'test-token', strictModel: true,
      systemPrompt: 'test', userPrompt: sample,
    });
    expect(response).toBe('sample');
    const options = request.mock.calls[0][1];
    expect(options.headers.Authorization).toBe('Bearer test-token');
    expect(JSON.parse(options.body).model).toBe('test-model');
  } finally {
    request.mockRestore();
  }
});
