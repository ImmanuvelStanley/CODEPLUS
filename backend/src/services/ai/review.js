const config = require('../../config');
const { groq, callGroqWithFallback } = require('./groq');
const { callProviderCompletion, callProviderStream } = require('./providers');
const { buildSystemPrompt } = require('./prompts');
const { getCachedReview, setCachedReview } = require('./reviewCache');
const { generateLocalAnalysisFallback } = require('./localReview');
const { parseJsonFromResponse } = require('./responses');

async function getCodeReview(code, language = 'python', reviewMode = 'general', options = {}) {
  const provider = options.provider || 'groq';
  const model = options.model || '';
  const apiKey = options.apiKey || '';
  const isComparison = Boolean(options.isComparison);
  const clientIp = options.clientIp || 'default';

  // Check cache first (isolated per client device IP)
  const cacheKey = `${provider}:${model}:${isComparison ? 'comp:' : ''}${code}`;
  const cached = getCachedReview(cacheKey, language, reviewMode, clientIp);
  if (cached) return cached;

  const systemPrompt = buildSystemPrompt(language, reviewMode, isComparison);
  const userPrompt = `Review the following ${language} code:\n\n${code}`;
  const maxTokens = isComparison ? 2500 : 8192;
  const timeoutMs = isComparison ? 15000 : 30000;

  // 1. If custom provider (Claude, OpenAI, Gemini, Ollama) or custom API key is passed:
  if (provider !== 'groq' || apiKey) {
    try {
      const rawContent = await callProviderCompletion({
        provider,
        model,
        apiKey,
        systemPrompt,
        userPrompt,
        temperature: 0.1,
        maxTokens,
        timeoutMs,
      });
      const parsed = parseJsonFromResponse(rawContent, code, language);
      if (parsed) {
        setCachedReview(cacheKey, language, reviewMode, parsed, clientIp);
        return parsed;
      }
    } catch (err) {
      console.warn(`[AI Review Engine] ${provider} call failed. Falling back:`, err.message);
    }
  }

  // 2. Groq Cloud Engine with dynamic model failover
  if (config.groqApiKey) {
    try {
      const preferred = (model && (model.startsWith('openai/') || model.startsWith('qwen/'))) ? model : 'openai/gpt-oss-120b';
      const chatCompletion = await callGroqWithFallback((modelName) =>
        groq.chat.completions.create({
          model: modelName,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.1,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' },
        }),
        preferred
      );
      const rawContent = chatCompletion.choices?.[0]?.message?.content || '';

      const parsed = parseJsonFromResponse(rawContent, code, language);
      if (parsed) {
        setCachedReview(cacheKey, language, reviewMode, parsed, clientIp);
        return parsed;
      }
    } catch (err) {
      console.warn('[AI Review Engine] Groq API call failed. Using local heuristic review engine:', err.message);
    }
  }

  // Fallback to local heuristic engine
  const fallbackResult = generateLocalAnalysisFallback(code, language, reviewMode);
  setCachedReview(cacheKey, language, reviewMode, fallbackResult, clientIp);
  return fallbackResult;
}

/**
 * Stream code review response using Server-Sent Events with multi-model support, auto fallback, and zero-failure guarantee.
 */
async function streamCodeReview(code, language, reviewMode, res, options = {}) {
  const provider = options.provider || 'groq';
  const model = options.model || '';
  const apiKey = options.apiKey || '';
  const clientIp = options.clientIp || 'default';

  const cacheKey = `${provider}:${model}:${code}`;
  const cached = getCachedReview(cacheKey, language, reviewMode, clientIp);
  if (cached) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
    res.write(`data: ${JSON.stringify({ token: '', done: true, result: cached })}\n\n`);
    res.end();
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  let fullContent = '';
  let clientDisconnected = false;
  let streamSucceeded = false;
  const systemPrompt = buildSystemPrompt(language, reviewMode);
  const userPrompt = `Review the following ${language} code:\n\n${code}`;

  res.on('close', () => {
    clientDisconnected = true;
  });

  // 1. If custom provider (Claude, OpenAI, Gemini, Ollama) or custom API key is passed:
  if (provider !== 'groq' || apiKey) {
    try {
      await callProviderStream({
        provider,
        model,
        apiKey,
        systemPrompt,
        userPrompt,
        temperature: 0.1,
        maxTokens: 8192,
        onToken: (token) => {
          if (!clientDisconnected) {
            fullContent += token;
            res.write(`data: ${JSON.stringify({ token, done: false })}\n\n`);
          }
        },
      });

      if (clientDisconnected) return;
      const parsed = parseJsonFromResponse(fullContent, code, language);
      if (parsed) {
        setCachedReview(cacheKey, language, reviewMode, parsed, clientIp);
        res.write(`data: ${JSON.stringify({ token: '', done: true, result: parsed })}\n\n`);
        res.end();
        streamSucceeded = true;
        return;
      }
    } catch (err) {
      console.warn(`[AI Stream Engine] ${provider} stream interrupted:`, err.message);
    }
  }

  // 2. Default Groq Cloud Engine with dynamic stream failover
  if (!streamSucceeded && config.groqApiKey) {
    try {
      const preferred = (model && (model.startsWith('openai/') || model.startsWith('qwen/'))) ? model : 'openai/gpt-oss-120b';
      const stream = await callGroqWithFallback((modelName) =>
        groq.chat.completions.create({
          model: modelName,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.1,
          max_tokens: 8192,
          response_format: { type: 'json_object' },
          stream: true,
        }),
        preferred
      );

      res.on('close', () => {
        clientDisconnected = true;
        if (stream.controller) {
          try { stream.controller.abort(); } catch {}
        }
      });

      for await (const chunk of stream) {
        if (clientDisconnected) break;
        const token = chunk.choices?.[0]?.delta?.content || '';
        if (token) {
          fullContent += token;
          res.write(`data: ${JSON.stringify({ token, done: false })}\n\n`);
        }
      }

      if (clientDisconnected) return;

      const parsed = parseJsonFromResponse(fullContent, code, language);
      if (parsed) {
        setCachedReview(cacheKey, language, reviewMode, parsed, clientIp);
        res.write(`data: ${JSON.stringify({ token: '', done: true, result: parsed })}\n\n`);
        res.end();
        streamSucceeded = true;
        return;
      }
    } catch (err) {
      console.warn('[AI Stream Engine] Groq stream interrupted. Engaging local fallback:', err.message);
    }
  }

  if (clientDisconnected || streamSucceeded) return;

  // Fallback to local heuristic engine
  const fallbackResult = generateLocalAnalysisFallback(code, language, reviewMode);
  setCachedReview(cacheKey, language, reviewMode, fallbackResult, clientIp);

  res.write(`data: ${JSON.stringify({ token: '', done: true, result: fallbackResult })}\n\n`);
  res.end();
}

module.exports = { getCodeReview, streamCodeReview };
