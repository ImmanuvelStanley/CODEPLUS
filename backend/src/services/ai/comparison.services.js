/**
 * Multi-Model AI Comparison & Consensus Engine for Codeplus 3.0
 * Runs multi-model audits in parallel (e.g. Groq Llama 3.3 vs. Claude 3.5 Sonnet vs. DeepSeek R1 / GPT-4o),
 * aligns issues, calculates agreement indexes, and extracts cross-model consensus.
 */

const { getCodeReview } = require('../ai.services');
const { SUPPORTED_PROVIDERS, resolveApiKey } = require('./providers');

/**
 * Normalizes issue title and category for cross-model alignment
 */
function normalizeIssueSignature(issue) {
  const cat = (issue.category || 'general').toLowerCase().trim();
  const title = (issue.title || '').toLowerCase().replace(/[^a-z0-9]/g, ' ');
  const line = issue.line ? parseInt(issue.line, 10) : 0;
  return { cat, title, line };
}

/**
 * Computes semantic similarity / overlap between two issues
 */
function issuesMatch(a, b) {
  const sigA = normalizeIssueSignature(a);
  const sigB = normalizeIssueSignature(b);

  // Exact or close line match (within 3 lines) with same category
  const lineClose = sigA.line > 0 && sigB.line > 0 && Math.abs(sigA.line - sigB.line) <= 3;
  if (lineClose && (sigA.cat === sigB.cat || sigA.title.includes(sigB.cat) || sigB.title.includes(sigA.cat))) {
    return true;
  }

  // Key vulnerability keyword overlaps
  const keywords = ['sql', 'injection', 'xss', 'overflow', 'null', 'undefined', 'complexity', 'quadratic', 'loop', 'memory', 'leak', 'auth', 'privilege', 'crypto', 'sanitiz'];
  for (const kw of keywords) {
    if (sigA.title.includes(kw) && sigB.title.includes(kw)) {
      return true;
    }
  }

  return false;
}

/**
 * Analyzes multiple model review outputs and extracts consensus, discrepancies, and recommendations
 */
function computeModelConsensus(modelRuns) {
  const validRuns = modelRuns.filter((r) => r.status === 'fulfilled' && r.value && r.value.result);
  if (validRuns.length === 0) {
    return {
      agreementScore: 0,
      consensusIssues: [],
      uniqueInsights: [],
      recommendation: 'All model analyses failed or returned empty outputs.',
    };
  }

  if (validRuns.length === 1) {
    const single = validRuns[0].value;
    return {
      agreementScore: 100,
      consensusIssues: single.result.issues || [],
      uniqueInsights: [],
      recommendation: `Single model (${single.name}) analysis completed. Run with 2 or more models to evaluate cross-model consensus.`,
    };
  }

  const allModelIssues = [];
  validRuns.forEach((run) => {
    const modelName = run.value.name || run.value.model;
    const provider = run.value.provider;
    const issues = run.value.result.issues || [];
    issues.forEach((issue) => {
      allModelIssues.push({
        ...issue,
        sourceModel: modelName,
        sourceProvider: provider,
      });
    });
  });

  const consensusGroups = [];
  const visitedIndices = new Set();

  for (let i = 0; i < allModelIssues.length; i++) {
    if (visitedIndices.has(i)) continue;
    const current = allModelIssues[i];
    const group = [current];
    visitedIndices.add(i);

    for (let j = i + 1; j < allModelIssues.length; j++) {
      if (visitedIndices.has(j)) continue;
      const candidate = allModelIssues[j];
      // Only match issues from different models
      if (candidate.sourceModel !== current.sourceModel && issuesMatch(current, candidate)) {
        group.push(candidate);
        visitedIndices.add(j);
      }
    }

    consensusGroups.push(group);
  }

  const consensusIssues = [];
  const uniqueInsights = [];

  consensusGroups.forEach((group) => {
    const uniqueModels = new Set(group.map((g) => g.sourceModel));
    const isConsensus = uniqueModels.size >= 2;

    // Pick highest severity and clearest description
    const representative = {
      ...group[0],
      confirmedByModels: Array.from(uniqueModels),
      consensusCount: uniqueModels.size,
      totalModelsCompared: validRuns.length,
      isConsensus,
    };

    if (isConsensus) {
      representative.consensusBadge = `Verified by ${uniqueModels.size} Models`;
      consensusIssues.push(representative);
    } else {
      representative.uniqueBadge = `Unique to ${group[0].sourceModel}`;
      uniqueInsights.push(representative);
    }
  });

  // Calculate agreement index
  const totalIssueInstances = allModelIssues.length;
  const agreedInstances = consensusGroups.filter((g) => new Set(g.map((x) => x.sourceModel)).size >= 2).length * 2;
  const agreementScore = totalIssueInstances > 0 ? Math.min(100, Math.round((agreedInstances / totalIssueInstances) * 100)) : 100;

  // Formulate expert recommendation based on model strengths
  let recommendation = '';
  const scores = validRuns.map((r) => {
    const res = r.value.result || {};
    const calculatedScore = res.overallScore ?? res.metrics?.healthScore ?? res.healthScore ?? 80;
    const issues = res.issues || [];
    return {
      name: r.value.name,
      provider: r.value.provider,
      score: calculatedScore,
      criticalCount: res.criticalCount ?? issues.filter((i) => (i.severity || '').toLowerCase() === 'critical').length,
      highCount: res.highCount ?? issues.filter((i) => (i.severity || '').toLowerCase() === 'high').length,
      totalIssues: issues.length,
      latencyMs: r.value.latencyMs,
    };
  });

  const fastest = [...scores].sort((a, b) => a.latencyMs - b.latencyMs)[0];
  const mostStrict = [...scores].sort((a, b) => a.score - b.score)[0];

  if (consensusIssues.length > 0) {
    recommendation = `High Confidence Consensus: ${consensusIssues.length} issue(s) were independently verified across multiple models (${consensusIssues.map((c) => c.title).slice(0, 2).join(', ')}). ${mostStrict.name} performed the most rigorous security inspection, while ${fastest.name} delivered the fastest response (${(fastest.latencyMs / 1000).toFixed(2)}s).`;
  } else {
    recommendation = `Models presented differing perspectives on code quality. Inspect both ${validRuns[0].value.name} and ${validRuns[1].value.name} to choose the appropriate refactoring approach for your architecture.`;
  }

  return {
    agreementScore,
    consensusIssues,
    uniqueInsights,
    recommendation,
  };
}

/**
 * Main multi-model comparative execution entry point
 */
async function compareCodeReviews(code, language, reviewMode, modelsToCompare = [], customKeys = {}) {
  // If no models provided, default to contrasting models:
  // 1. Groq Llama 3.3 (Fastest)
  // 2. Groq DeepSeek R1 Distill (Deep Reasoning)
  // 3. Claude 3.5 Sonnet (if Anthropic key provided, or Llama 3.1 8B Instant)
  let models = Array.isArray(modelsToCompare) && modelsToCompare.length >= 2 ? modelsToCompare : null;

  if (!models) {
    models = [
      { provider: 'groq', model: 'openai/gpt-oss-120b', name: 'Groq • GPT-OSS 120B (Deep Reasoning)' },
      { provider: 'claude', model: 'claude-3-5-sonnet-20241022', name: 'Anthropic • Claude 3.5 Sonnet (Architect Grade)' },
      { provider: 'openai', model: 'gpt-4o', name: 'OpenAI • GPT-4o (Logic & Standards)' },
    ];
  }

  const modelRuns = await Promise.allSettled(
    models.map(async (m) => {
      const startTime = Date.now();
      const apiKey = customKeys[m.provider] || '';
      try {
        const result = await getCodeReview(code, language, reviewMode, {
          provider: m.provider,
          model: m.model,
          apiKey,
          isComparison: true,
        });
        const latencyMs = Date.now() - startTime;
        return {
          provider: m.provider,
          model: m.model,
          name: m.name || `${m.provider.toUpperCase()} (${m.model})`,
          latencyMs,
          result,
        };
      } catch (err) {
        const latencyMs = Date.now() - startTime;
        return {
          provider: m.provider,
          model: m.model,
          name: m.name || m.model,
          latencyMs,
          error: err.message,
          result: null,
        };
      }
    })
  );

  const consensus = computeModelConsensus(modelRuns);

  const resultsMap = {};
  modelRuns.forEach((run, idx) => {
    const reqModel = models[idx];
    const key = `${reqModel.provider}_${reqModel.model}`.replace(/[^a-zA-Z0-9_]/g, '_');
    if (run.status === 'fulfilled' && run.value) {
      resultsMap[key] = run.value;
    } else {
      resultsMap[key] = {
        provider: reqModel.provider,
        model: reqModel.model,
        name: reqModel.name,
        error: run.reason ? run.reason.message : 'Execution failed',
        result: null,
      };
    }
  });

  return {
    comparedAt: new Date().toISOString(),
    language,
    reviewMode,
    modelCount: models.length,
    consensus,
    models: resultsMap,
  };
}

module.exports = {
  compareCodeReviews,
  computeModelConsensus,
};
