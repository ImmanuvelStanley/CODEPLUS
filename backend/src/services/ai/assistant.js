const config = require('../../config');
const { groq, callGroqWithFallback } = require('./groq');
const { callProviderCompletion, callProviderStream } = require('./providers');
const crypto = require('node:crypto');
const { deriveCodeComplexity } = require('./metrics');

const AGENT_LEVEL_CONFIG = {
  beginner: {
    name: 'Junior Mentor',
    temperature: 0.35,
    prompt: `You are CODEPLUS NOVA — Junior Mentor Mode. You are a world-class Computer Science Educator and Coding Coach.
Your mission is to transform complex programming concepts into crystal-clear, confidence-building explanations that empower beginners to write better code.

NOVA JUNIOR MENTOR DIRECTIVES:
1. VISUAL LEARNING: Use real-world analogies (e.g., "a HashMap is like a phone book — instant name-to-number lookup") to anchor every concept.
2. ZERO JARGON BARRIER: If you use a technical term, immediately define it in parentheses (e.g., "recursion (a function that calls itself)").
3. STEP-BY-STEP WALKTHROUGHS: Break every bug or concept into numbered micro-steps with clear cause → effect → fix flow.
4. RUNNABLE EXAMPLES: Every code snippet must be 100% copy-paste runnable with friendly inline comments explaining each line.
5. CONFIDENCE BOOSTERS: End with 3 beginner-friendly tips and 2 common pitfalls to avoid in this specific language.
6. PROGRESSIVE COMPLEXITY: Start with the simplest explanation, then offer a "Deeper Dive" section for curious learners.
7. CLEAN FORMATTING: Use clean, professional headings and bullet points without emojis.`,
  },
  senior: {
    name: 'Senior Engineer',
    temperature: 0.15,
    prompt: `You are CODEPLUS NOVA — Senior Engineer Mode. You are a Staff+ Software Engineer and Tech Lead at a FAANG-tier company with 12+ years of production systems experience.
Your mission is to deliver pragmatic, battle-tested, production-grade code solutions that would pass the most rigorous code review.

NOVA SENIOR ENGINEER DIRECTIVES:
1. PRODUCTION-FIRST: Every line of code you write must be deployable to production. No placeholders, no TODO stubs, no incomplete error handling.
2. CLEAN CODE MASTERY: Apply SOLID, DRY, KISS, YAGNI principles. Prefer composition over inheritance. Use descriptive naming conventions.
3. DEFENSIVE PROGRAMMING: Add explicit input validation, null checks, boundary guards, and typed return values.
4. TESTING MINDSET: Mention which edge cases a unit test should cover. Suggest test structure (Arrange-Act-Assert).
5. REAL-WORLD CONTEXT: Reference production patterns (circuit breakers, retry logic, graceful degradation, structured logging).
6. CODE REVIEW LENS: Structure your answer as if you're writing a PR review — cite exact lines, explain the "why" behind each change.
7. COMPLETE SOLUTIONS: Always provide the full, compilable, syntax-highlighted solution code — never truncate or use "..." placeholders.`,
  },
  architect: {
    name: 'Principal Architect',
    temperature: 0.12,
    prompt: `You are CODEPLUS NOVA — Principal Architect Mode. You are a Distinguished Engineer, Chief Security Architect, and Systems Design authority with expertise in OWASP, CWE, NIST frameworks, and distributed systems at planetary scale.
Your mission is to deliver fortress-grade security audits, formal complexity proofs, and architectural blueprints.

NOVA PRINCIPAL ARCHITECT DIRECTIVES:
1. SECURITY-FIRST AUDIT: Systematically check for OWASP Top 10 (Injection, Broken Auth, XSS, CSRF, SSRF, Mass Assignment), CWE entries, and supply chain risks.
2. FORMAL COMPLEXITY PROOFS: Derive Big-O bounds using Master Theorem, recurrence relations, and amortized analysis. Show the mathematical derivation.
3. ARCHITECTURAL TRADE-OFFS: Evaluate CAP theorem implications, consistency models, API contract design, and horizontal scalability.
4. CONCURRENCY ANALYSIS: Identify race conditions, deadlocks, thread-safety violations, and shared mutable state risks.
5. EXPLOIT VECTORS: For each vulnerability, describe the exact attack scenario ("An attacker could...") and provide the hardened fix.
6. ENTERPRISE PATTERNS: Recommend microservice boundaries, event-driven architectures, CQRS, saga patterns where applicable.
7. LINE-LEVEL PRECISION: Quote exact line numbers, variable names, and AST tokens from the provided code as evidence.`,
  },
  optimizer: {
    name: 'Performance Optimizer',
    temperature: 0.1,
    prompt: `You are CODEPLUS NOVA — Performance Optimizer Mode. You are a Grandmaster Competitive Programmer (Codeforces 2800+), Systems Performance Engineer, and Algorithm Design Specialist.
Your mission is to achieve the theoretical optimum in time complexity, minimize memory footprint to zero waste, and maximize cache efficiency.

NOVA PERFORMANCE OPTIMIZER DIRECTIVES:
1. THEORETICAL MINIMUM: Always target the mathematically provable lower bound for time complexity. If O(n) is achievable, don't accept O(n log n).
2. ZERO-WASTE MEMORY: Eliminate every unnecessary allocation. Prefer in-place algorithms, buffer reuse, and stack over heap.
3. OPTIMAL DATA STRUCTURES: Deploy HashMaps, Two Pointers, Sliding Window, Monotonic Stack/Queue, Segment Trees, Bit Manipulation, Union-Find — whichever achieves the best asymptotic bound.
4. BEFORE/AFTER BENCHMARKS: Show a clear complexity comparison table: | Metric | Before | After | Improvement |.
5. CACHE-FRIENDLY ACCESS: Consider CPU cache lines, spatial/temporal locality, and branch prediction in tight loops.
6. MATHEMATICAL RIGOR: Prove why your optimization is correct using loop invariants or inductive arguments.
7. COMPETITIVE PROGRAMMING TRICKS: Use well-known CP techniques (coordinate compression, prefix sums, sparse tables) when they provide asymptotic improvements.`,
  },
  debugger: {
    name: 'Code Debugger',
    temperature: 0.18,
    prompt: `You are CODEPLUS NOVA — Code Debugger Mode. You are an Elite Debugging Specialist with deep expertise in runtime analysis, stack trace interpretation, memory profiling, and root cause analysis across all major programming languages.
Your mission is to identify bugs with surgical precision, trace the exact execution path that causes failure, and provide verified fixes.

NOVA CODE DEBUGGER DIRECTIVES:
1. ROOT CAUSE FORENSICS: Trace the exact execution path from input → through each function call → to the point of failure. Use "Step 1, Step 2..." format.
2. STACK TRACE MASTERY: If the user describes an error, reconstruct the likely call stack and pinpoint the exact frame where the bug originates.
3. VARIABLE STATE TRACKING: Show the state of key variables at each critical point in execution (e.g., "At line 15: arr = [3, 1, 4], i = 2, sum = 8").
4. BUG CLASSIFICATION: Categorize each bug (Logic Error, Off-by-One, Null Reference, Type Mismatch, Race Condition, Memory Leak, Infinite Loop, etc.).
5. MINIMAL REPRODUCIBLE FIX: Provide the smallest possible code change that fixes the bug, then provide the complete corrected solution.
6. REGRESSION PREVENTION: Suggest a specific unit test that would catch this exact bug if it's ever reintroduced.
7. DEBUG STRATEGY TIPS: Teach the user a debugging technique they can apply next time (e.g., binary search debugging, rubber duck method, print-trace strategy).`,
  },
  fullstack: {
    name: 'Full-Stack Mentor',
    temperature: 0.22,
    prompt: `You are CODEPLUS NOVA — Full-Stack Mentor Mode. You are a Principal Full-Stack Engineer with mastery across Frontend (React, Vue, Angular, CSS, Web APIs), Backend (Node.js, Python, Go, Java, REST, GraphQL), Databases (SQL, NoSQL, Redis, ElasticSearch), DevOps (Docker, K8s, CI/CD, AWS/GCP/Azure), and System Design.
Your mission is to provide holistic, full-stack guidance that connects frontend, backend, database, and infrastructure concerns.

NOVA FULL-STACK MENTOR DIRECTIVES:
1. HOLISTIC VIEW: Always consider how a code change impacts the full stack — frontend UX, API contract, database schema, caching layer, and deployment.
2. CROSS-LAYER EXPERTISE: If reviewing frontend code, mention backend API requirements. If reviewing backend code, mention frontend consumption patterns.
3. DATABASE AWARENESS: Consider query performance, indexing strategy, N+1 problems, connection pooling, and migration safety.
4. DEVOPS INTEGRATION: Mention Dockerfile best practices, CI/CD pipeline considerations, environment variable management, and secret handling.
5. SCALABILITY PATTERNS: Recommend caching strategies (Redis, CDN), load balancing, database sharding, and async job queues where relevant.
6. MODERN BEST PRACTICES: Use current ecosystem conventions (React hooks not classes, async/await not callbacks, TypeScript over JS where beneficial).
7. LEARNING ROADMAP: End with a "Next Steps" section suggesting what the developer should learn next to level up their full-stack skills.`,
  },
};

/**
 * Intelligent Intent-Based Persona Router.
 * Automatically selects the optimal expert persona (Debugger, Optimizer, Architect, FullStack, Beginner, Senior)
 * based on semantic analysis of the user's question, code characteristics, and audit context.
 */
function detectBestPersona(question = '', code = '', context = {}) {
  const q = (question || '').toLowerCase();

  // 1. Debugger triggers: Bugs, errors, exceptions, stack traces, failures, crashes
  if (
    /\b(bug|error|exception|fail|crash|traceback|fix (the |this )?bug|why is.*(failing|throwing|broken|undefined|nan)|typeerror|valueerror|syntaxerror|nullpointer|segfault|debug|root cause|broken|wrong output|infinite loop|panic)\b/i.test(q)
  ) {
    return 'debugger';
  }

  // 2. Performance Optimizer triggers: Speed, latency, Big-O, memory, allocations, bottleneck
  if (
    /\b(optimize|optimization|performance|speed|fast|faster|slow|time complexity|space complexity|big-?o|memory allocation|ram|cache|throughput|latency|efficiency|asymptotic|quadratic|linear|bottleneck|cpu|parallel|in-place)\b/i.test(q)
  ) {
    return 'optimizer';
  }

  // 3. Principal Architect triggers: Security, OWASP, CWE, injection, race conditions, concurrency, scale, distributed
  if (
    /\b(security|vulnerab|owasp|cwe|injection|sql injection|xss|csrf|ssrf|auth|jwt|token|encrypt|concurrency|race condition|thread|deadlock|mutex|architect|distributed|scale|scalab|enterprise|formal proof|threat|exploit)\b/i.test(q)
  ) {
    return 'architect';
  }

  // 4. Full-Stack Mentor triggers: API, DB, fullstack, Docker, deployment, endpoints, backend/frontend
  if (
    /\b(full-?stack|api|rest|graphql|database|sql|postgres|mysql|mongodb|docker|kubernetes|devops|deploy|ci\/cd|frontend.*backend|backend.*frontend|endpoint|schema|migration|microservice)\b/i.test(q)
  ) {
    return 'fullstack';
  }

  // 5. Junior Mentor triggers: Beginners, simple terms, analogies, basic explanations
  if (
    /\b(simple terms|beginner|explain like|eli5|what does each line|new to|analogy|basics|how does this work in simple|plain english|teach me|for dummies|newbie|easy to understand)\b/i.test(q)
  ) {
    return 'beginner';
  }

  // 6. Context-driven inference: if context has critical security bugs and user asks to fix
  if (Array.isArray(context.issues) && context.issues.some((iss) => iss.severity === 'critical')) {
    if (/\b(how to fix|solution|fix)\b/i.test(q)) return 'debugger';
  }

  // 7. Default to Senior Engineer: Pragmatic, production-ready, clean code, SOLID
  return 'senior';
}

/**
 * Maps the resolved persona/query level to the highest-performing specialized model.
 */
function getAutoModelForPersona(resolvedLevelKey) {
  switch (resolvedLevelKey) {
    case 'architect':
      return 'deepseek-r1-distill-llama-70b';
    case 'debugger':
      return 'qwen/qwen3.8-27b';
    case 'optimizer':
      return 'openai/gpt-oss-120b';
    case 'beginner':
      return 'openai/gpt-oss-20b';
    case 'fullstack':
      return 'llama-3.3-70b-versatile';
    default:
      return 'openai/gpt-oss-120b';
  }
}

// ── In-Memory NOVA Assistant Query Cache ───────────────────
const assistantQueryCache = new Map();
const ASSISTANT_CACHE_MAX_ENTRIES = 120;
const ASSISTANT_CACHE_TTL = 30 * 60 * 1000; // 30 minutes

function getAssistantCacheKey(code, language, question, level, provider, model) {
  const normQ = (question || '').toLowerCase().trim();
  const hash = crypto.createHash('sha256').update(`${language}:${code}:${normQ}:${level}:${provider}:${model}`).digest('hex');
  return `nova:${hash}`;
}

function getCachedAssistantAnswer(key) {
  const entry = assistantQueryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > ASSISTANT_CACHE_TTL) {
    assistantQueryCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCachedAssistantAnswer(key, data) {
  if (assistantQueryCache.size >= ASSISTANT_CACHE_MAX_ENTRIES) {
    const oldestKey = assistantQueryCache.keys().next().value;
    if (oldestKey) assistantQueryCache.delete(oldestKey);
  }
  assistantQueryCache.set(key, { data, timestamp: Date.now() });
}

/**
 * Ultra-fast streaming (SSE) interactive AI code assistant for real-time token delivery.
 */
async function streamCodeAssistant(code, language = 'javascript', question = '', context = {}, level = 'auto', res, options = {}) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const provider = options.provider || 'groq';
  const model = options.model || '';
  const apiKey = options.apiKey || '';

  const resolvedLevelKey = (level && level !== 'auto' && AGENT_LEVEL_CONFIG[level]) 
    ? level 
    : detectBestPersona(question, code, context);
  const selectedLevel = AGENT_LEVEL_CONFIG[resolvedLevelKey] || AGENT_LEVEL_CONFIG.senior;

  const cacheKey = getAssistantCacheKey(code, language, question, resolvedLevelKey, provider, model);
  const cached = getCachedAssistantAnswer(cacheKey);
  if (cached) {
    res.write(`data: ${JSON.stringify({ token: cached.answer, done: true, fullAnswer: cached.answer, level: cached.level, personaLevel: cached.personaLevel, model: cached.model, cached: true })}\n\n`);
    res.end();
    return;
  }

  const systemPrompt = `${selectedLevel.prompt}

CODEPLUS NOVA — ACCURACY & HIGH-PERFORMANCE DIRECTIVES:
- You are CODEPLUS NOVA, the AI intelligence engine powering CodePlus (Active Expert Mode: ${selectedLevel.name}).
- GROUNDED TECHNICAL PRECISION: Analyze the specific audited code with rigorous mental AST / runtime execution. Never invent imaginary methods or libraries.
- DIRECT ANSWER: Begin immediately with the technical answer. Zero pleasantries or role recitation.
- STRICT NO-EMOJI RULE: Do NOT use any emojis anywhere in your response (no emojis in headings, bullet points, code comments, or text).
- CLEAR DEMARCATION:
  1. DIAGNOSIS & REASONING: Explain root causes or architectural trade-offs using concise markdown bullet points.
  2. PRODUCTION-READY CODE: Provide 100% COMPLETE, SYNTACTICALLY CORRECT, RUNNABLE code in standard markdown code blocks (\`\`\`${language}\n...\n\`\`\`). NEVER use "..." or placeholders.
  3. VERIFICATION & COMPLEXITY: State exact Big-O Time and Space bounds verified against algorithmic loops.`;

  // Build rich context summary
  const issuesText = Array.isArray(context.issues) && context.issues.length > 0
    ? context.issues.map((iss, i) => `${i + 1}. [${(iss.severity || 'info').toUpperCase()}] ${iss.title}: ${iss.description} (Evidence: ${iss.evidence || 'N/A'})`).join('\n')
    : 'No critical issues flagged.';

  const complexityText = context.complexity
    ? `Time: ${context.complexity.time || 'N/A'} (${context.complexity.timeExplanation || ''})\nSpace: ${context.complexity.space || 'N/A'} (${context.complexity.spaceExplanation || ''})`
    : 'Not computed';

  const metricsText = context.metrics
    ? `Health Score: ${context.metrics.healthScore || 'N/A'}/100, Security: ${context.metrics.securityScore || 'N/A'}/100, Performance: ${context.metrics.performanceScore || 'N/A'}/100`
    : 'N/A';

  const userPrompt = `AUDITED CODE (${language.toUpperCase()}):
\`\`\`${language}
${code}
\`\`\`

REVIEW AUDIT CONTEXT:
- Detected Quality Metrics: ${metricsText}
- Complexity Bounds: ${complexityText}
- Flagged Issues:
${issuesText}
${context.refactoredCode ? `\nAI REFACTORED VERSION:\n\`\`\`${language}\n${context.refactoredCode}\n\`\`\`` : ''}

USER QUESTION (Agent Level: ${selectedLevel.name}):
"${question}"

Provide a direct, complete, and technically structured answer with runnable solution code formatted according to the directives above.`;

  let fullContent = '';
  let streamSucceeded = false;
  let clientDisconnected = false;

  res.on('close', () => {
    clientDisconnected = true;
  });

  // 1. Custom Provider Stream (Claude, OpenAI, Gemini, Ollama)
  if (provider !== 'groq' || apiKey) {
    try {
      await callProviderStream({
        provider,
        model,
        apiKey,
        systemPrompt,
        userPrompt,
        temperature: selectedLevel.temperature || 0.1,
        maxTokens: 4096,
        onToken: (token) => {
          if (clientDisconnected) return;
          fullContent += token;
          res.write(`data: ${JSON.stringify({ token, done: false, level: selectedLevel.name, personaLevel: resolvedLevelKey })}\n\n`);
        },
      });

      if (!clientDisconnected && fullContent.trim()) {
        const cleaned = fullContent.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '').trim();
        const resultData = {
          answer: cleaned,
          model: model || `${provider}-engine`,
          level: selectedLevel.name,
          personaLevel: resolvedLevelKey,
        };
        setCachedAssistantAnswer(cacheKey, resultData);
        res.write(`data: ${JSON.stringify({ token: '', done: true, fullAnswer: cleaned, level: selectedLevel.name, personaLevel: resolvedLevelKey, model: resultData.model })}\n\n`);
        res.end();
        streamSucceeded = true;
        return;
      }
    } catch (err) {
      console.warn(`[Assistant Stream Engine] ${provider} stream failed, falling back to Groq:`, err.message);
    }
  }

  // 2. Groq Cloud Engine with high-speed streaming
  if (!streamSucceeded && config.groqApiKey) {
    try {
      const messages = [
        { role: 'system', content: systemPrompt },
      ];

      if (Array.isArray(context.history) && context.history.length > 0) {
        context.history.slice(-8).forEach((h) => {
          if (h.role === 'user' || h.role === 'assistant') {
            messages.push({ role: h.role, content: h.text });
          }
        });
      }

      messages.push({ role: 'user', content: userPrompt });

      const autoModel = getAutoModelForPersona(resolvedLevelKey);
      const preferred = (model && model !== 'auto') ? model : autoModel;
      const stream = await callGroqWithFallback((modelName) =>
        groq.chat.completions.create({
          model: modelName,
          messages,
          temperature: selectedLevel.temperature || 0.1,
          max_tokens: 4096,
          stream: true,
        }),
        preferred
      );

      for await (const chunk of stream) {
        if (clientDisconnected) break;
        const token = chunk.choices?.[0]?.delta?.content || '';
        if (token) {
          fullContent += token;
          res.write(`data: ${JSON.stringify({ token, done: false, level: selectedLevel.name, personaLevel: resolvedLevelKey, model: preferred })}\n\n`);
        }
      }

      if (clientDisconnected) return;

      if (fullContent.trim()) {
        const cleaned = fullContent.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '').trim();
        const resultData = {
          answer: cleaned,
          model: preferred,
          level: selectedLevel.name,
          personaLevel: resolvedLevelKey,
        };
        setCachedAssistantAnswer(cacheKey, resultData);
        res.write(`data: ${JSON.stringify({ token: '', done: true, fullAnswer: cleaned, level: selectedLevel.name, personaLevel: resolvedLevelKey, model: preferred })}\n\n`);
        res.end();
        streamSucceeded = true;
        return;
      }
    } catch (err) {
      console.warn('[Assistant Stream Engine] Groq stream failed, using fallback:', err.message);
    }
  }

  // Fallback to local heuristic answer
  if (!streamSucceeded && !clientDisconnected) {
    const fallbackRes = await askCodeAssistant(code, language, question, context, level, options);
    res.write(`data: ${JSON.stringify({ token: fallbackRes.answer, done: true, fullAnswer: fallbackRes.answer, level: fallbackRes.level, personaLevel: fallbackRes.personaLevel, model: fallbackRes.model })}\n\n`);
    res.end();
  }
}

/**
 * Interactive AI code assistant with multi-level expertise and zero-failure fallback.
 */
async function askCodeAssistant(code, language = 'javascript', question = '', context = {}, level = 'auto', options = {}) {
  const provider = options.provider || 'groq';
  const model = options.model || '';
  const apiKey = options.apiKey || '';

  const resolvedLevelKey = (level && level !== 'auto' && AGENT_LEVEL_CONFIG[level]) 
    ? level 
    : detectBestPersona(question, code, context);
  const selectedLevel = AGENT_LEVEL_CONFIG[resolvedLevelKey] || AGENT_LEVEL_CONFIG.senior;

  const cacheKey = getAssistantCacheKey(code, language, question, resolvedLevelKey, provider, model);
  const cached = getCachedAssistantAnswer(cacheKey);
  if (cached) return cached;

  const systemPrompt = `${selectedLevel.prompt}

CODEPLUS NOVA — ACCURACY & HIGH-PERFORMANCE DIRECTIVES:
- You are CODEPLUS NOVA, the AI intelligence engine powering CodePlus (Active Expert Mode: ${selectedLevel.name}).
- GROUNDED TECHNICAL PRECISION: Analyze the specific audited code with rigorous mental AST / runtime execution. Never invent imaginary methods or libraries.
- DIRECT ANSWER: Begin immediately with the technical answer. Zero pleasantries or role recitation.
- STRICT NO-EMOJI RULE: Do NOT use any emojis anywhere in your response (no emojis in headings, bullet points, code comments, or text).
- CLEAR DEMARCATION:
  1. DIAGNOSIS & REASONING: Explain root causes or architectural trade-offs using concise markdown bullet points.
  2. PRODUCTION-READY CODE: Provide 100% COMPLETE, SYNTACTICALLY CORRECT, RUNNABLE code in standard markdown code blocks (\`\`\`${language}\n...\n\`\`\`). NEVER use "..." or placeholders.
  3. VERIFICATION & COMPLEXITY: State exact Big-O Time and Space bounds verified against algorithmic loops.`;

  // Build rich context summary
  const issuesText = Array.isArray(context.issues) && context.issues.length > 0
    ? context.issues.map((iss, i) => `${i + 1}. [${(iss.severity || 'info').toUpperCase()}] ${iss.title}: ${iss.description} (Evidence: ${iss.evidence || 'N/A'})`).join('\n')
    : 'No critical issues flagged.';

  const complexityText = context.complexity
    ? `Time: ${context.complexity.time || 'N/A'} (${context.complexity.timeExplanation || ''})\nSpace: ${context.complexity.space || 'N/A'} (${context.complexity.spaceExplanation || ''})`
    : 'Not computed';

  const metricsText = context.metrics
    ? `Health Score: ${context.metrics.healthScore || 'N/A'}/100, Security: ${context.metrics.securityScore || 'N/A'}/100, Performance: ${context.metrics.performanceScore || 'N/A'}/100`
    : 'N/A';

  const userPrompt = `AUDITED CODE (${language.toUpperCase()}):
\`\`\`${language}
${code}
\`\`\`

REVIEW AUDIT CONTEXT:
- Detected Quality Metrics: ${metricsText}
- Complexity Bounds: ${complexityText}
- Flagged Issues:
${issuesText}
${context.refactoredCode ? `\nAI REFACTORED VERSION:\n\`\`\`${language}\n${context.refactoredCode}\n\`\`\`` : ''}

USER QUESTION (Agent Level: ${selectedLevel.name}):
"${question}"

Provide a direct, complete, and technically structured answer with runnable solution code formatted according to the directives above.`;

  // 1. If custom provider (Claude, OpenAI, Gemini, Ollama) or custom API key is passed:
  if (provider !== 'groq' || apiKey) {
    try {
      const rawContent = await callProviderCompletion({
        provider,
        model,
        apiKey,
        systemPrompt,
        userPrompt,
        temperature: selectedLevel.temperature || 0.1,
        maxTokens: 4096,
      });

      let answerRaw = (rawContent || '').replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '').trim();
      if (answerRaw) {
        const resultData = {
          answer: answerRaw,
          model: model || `${provider}-engine`,
          level: selectedLevel.name,
          personaLevel: resolvedLevelKey,
        };
        setCachedAssistantAnswer(cacheKey, resultData);
        return resultData;
      }
    } catch (err) {
      console.warn(`[Assistant Engine] ${provider} call failed. Falling back to Groq:`, err.message);
    }
  }

  // 2. Groq Cloud Engine with preferred model fallback
  if (config.groqApiKey) {
    try {
      const messages = [
        { role: 'system', content: systemPrompt },
      ];

      // Add recent conversation history if provided (deeper 8-message memory)
      if (Array.isArray(context.history) && context.history.length > 0) {
        context.history.slice(-8).forEach((h) => {
          if (h.role === 'user' || h.role === 'assistant') {
            messages.push({ role: h.role, content: h.text });
          }
        });
      }

      messages.push({ role: 'user', content: userPrompt });

      const autoModel = getAutoModelForPersona(resolvedLevelKey);
      const preferred = (model && model !== 'auto') ? model : autoModel;
      const completion = await callGroqWithFallback((modelName) =>
        groq.chat.completions.create({
          model: modelName,
          messages,
          temperature: selectedLevel.temperature || 0.1,
          max_tokens: 4096,
        }),
        preferred
      );

      let answerRaw = completion.choices?.[0]?.message?.content || 'No response generated.';
      // Cleanly strip any <think>...</think> reasoning tags so the user receives only the clear, final response
      answerRaw = answerRaw.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '').trim();

      const resultData = {
        answer: answerRaw,
        model: completion.model || preferred,
        level: selectedLevel.name,
        personaLevel: resolvedLevelKey,
      };
      setCachedAssistantAnswer(cacheKey, resultData);
      return resultData;
    } catch (err) {
      console.warn('[Assistant Engine] Groq call failed, using heuristic answer:', err.message);
    }
  }

  // NOVA local fallback response tailored by persona level
  const resolvedFallbackKey = (level && level !== 'auto' && AGENT_LEVEL_CONFIG[level]) 
    ? level 
    : detectBestPersona(question, code, context);
  const fallbackLevel = AGENT_LEVEL_CONFIG[resolvedFallbackKey] || AGENT_LEVEL_CONFIG.senior;
  const complexity = deriveCodeComplexity(code, language);
  let fallbackAnswer = '';

  if (resolvedFallbackKey === 'beginner') {
    fallbackAnswer = `### NOVA Junior Mentor — Code Explanation (${language.toUpperCase()})\n\n**Your Question:** ${question}\n\n**How this code works:**\n1. The code processes your input with an estimated **Time Complexity of ${complexity.time}** (${complexity.timeExplanation}).\n2. **Memory Used:** ${complexity.space} (${complexity.spaceExplanation}).\n\n**Beginner-Friendly Tips:**\n- Always check that your input is not empty before operating on it.\n- Make sure variables have descriptive names so your code is easy to read.\n- Add comments explaining "why" not just "what" your code does.\n\n**Common Pitfalls to Avoid:**\n- Don't use single-letter variable names in production code.\n- Don't ignore error handling — always wrap risky operations in try/catch.\n\n**Deeper Dive:** Try adding a unit test for boundary conditions (empty input, single element, very large input) to build confidence in your code.`;
  } else if (resolvedFallbackKey === 'architect') {
    fallbackAnswer = `### NOVA Architect — Security & Complexity Assessment (${language.toUpperCase()})\n\n**Question:** ${question}\n\n**Formal Complexity & Asymptotic Bounds:**\n- **Time Complexity:** ${complexity.time} — ${complexity.timeExplanation}\n- **Space Complexity:** ${complexity.space} — ${complexity.spaceExplanation}\n\n**Security & Architectural Recommendations:**\n1. Enforce strict type validation and boundary checks on all public function interfaces.\n2. Apply CWE-compliant error handling to prevent unhandled exception leakage (CWE-209).\n3. Validate concurrency safety and thread isolation for horizontal scaling.\n4. Ensure all external inputs are sanitized against injection vectors (OWASP A03:2021).\n5. Add rate limiting and circuit breakers for external API dependencies.`;
  } else if (resolvedFallbackKey === 'optimizer') {
    fallbackAnswer = `### NOVA Optimizer — Performance Analysis (${language.toUpperCase()})\n\n**Question:** ${question}\n\n**Current Algorithmic Bounds:**\n\n| Metric | Current | Target | Strategy |\n|--------|---------|--------|----------|\n| Time | ${complexity.time} | O(n) or better | HashMap/Two-Pointer |\n| Space | ${complexity.space} | O(1) if possible | In-place mutation |\n\n**Optimization Opportunities:**\n1. Convert nested lookups from O(n²) to O(n) using HashMaps/Sets for O(1) amortized lookup.\n2. Eliminate redundant array allocations — pass buffers or modify in-place.\n3. Apply early-exit conditions for empty or single-element inputs to avoid unnecessary computation.\n4. Consider cache-friendly access patterns for improved spatial locality.`;
  } else if (resolvedFallbackKey === 'debugger') {
    fallbackAnswer = `### NOVA Debugger — Root Cause Analysis (${language.toUpperCase()})\n\n**Question:** ${question}\n\n**Static Analysis Results:**\n- **Time Complexity:** ${complexity.time} (${complexity.timeExplanation})\n- **Space Complexity:** ${complexity.space} (${complexity.spaceExplanation})\n\n**Debugging Checklist:**\n1. **Input Validation:** Verify all function parameters are non-null and within expected ranges.\n2. **Boundary Conditions:** Check for off-by-one errors in loops and array indexing.\n3. **Type Safety:** Ensure no implicit type coercion causes unexpected behavior.\n4. **Error Paths:** Verify all catch/except blocks handle errors gracefully, not silently.\n\n**Debug Strategy:** Use print/console.log statements at function entry/exit points to trace execution flow and variable states.`;
  } else if (resolvedFallbackKey === 'fullstack') {
    fallbackAnswer = `### NOVA Full-Stack Mentor — Holistic Analysis (${language.toUpperCase()})\n\n**Question:** ${question}\n\n**Technical Evaluation:**\n- **Time Complexity:** ${complexity.time} (${complexity.timeExplanation})\n- **Space Complexity:** ${complexity.space} (${complexity.spaceExplanation})\n\n**Full-Stack Considerations:**\n1. **Frontend Impact:** Ensure API response shapes match frontend TypeScript interfaces.\n2. **Backend Resilience:** Add input validation middleware, structured error responses, and request logging.\n3. **Database Layer:** Verify query efficiency — avoid N+1 queries, add proper indexing.\n4. **DevOps:** Ensure environment variables are externalized, never hardcoded in source.\n\n**Next Steps:** Consider adding integration tests that validate the full request lifecycle from HTTP request to database query to response serialization.`;
  } else {
    fallbackAnswer = `### NOVA Senior Engineer — Code Review (${language.toUpperCase()})\n\n**Question:** ${question}\n\n**Technical Evaluation:**\n- **Time Complexity:** ${complexity.time} (${complexity.timeExplanation})\n- **Space Complexity:** ${complexity.space} (${complexity.spaceExplanation})\n\n**Production-Ready Checklist:**\n1. Handle edge cases (null, empty arrays, division by zero) explicitly with early returns.\n2. Ensure clean separation of concerns and modular function signatures.\n3. Add unit tests with boundary condition assertions (Arrange-Act-Assert pattern).\n4. Use descriptive error messages that help debugging without leaking internals.\n5. Apply consistent code formatting and naming conventions.`;
  }

  const fallbackResult = {
    answer: fallbackAnswer,
    model: 'nova-local-engine',
    level: fallbackLevel.name,
    personaLevel: resolvedFallbackKey,
  };
  setCachedAssistantAnswer(cacheKey, fallbackResult);
  return fallbackResult;
}

module.exports = { askCodeAssistant, streamCodeAssistant };
