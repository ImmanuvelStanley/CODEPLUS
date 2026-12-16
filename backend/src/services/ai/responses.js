const { deriveCodeComplexity, calculateQualityScores } = require('./metrics');
const { cleanRefactoredCode } = require('./formatting');

function sanitizeParsedObject(obj, rawCode = '', language = 'javascript') {
  let summary = typeof obj.summary === 'string' ? obj.summary.trim() : 'Code analysis complete.';

  if (summary.startsWith('```') || summary.startsWith('{') || summary.includes('"detectedLanguage"') || summary.includes('"issues"')) {
    summary = summary
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .replace(/\{\s*"detectedLanguage"[\s\S]*?"summary"\s*:\s*"/i, '')
      .replace(/",\s*"issues"[\s\S]*/i, '')
      .trim();

    if (!summary || summary.includes('{')) {
      summary = 'Code review complete. Review the detected issues, refactored code, and complexity analysis below.';
    }
  }

  let complexity = obj.complexity && typeof obj.complexity === 'object' ? obj.complexity : {};
  const codeToAnalyze = obj.refactoredCode || rawCode || '';

  if (!complexity.time || complexity.time === 'Unknown' || !complexity.space || complexity.space === 'Unknown') {
    const derived = deriveCodeComplexity(codeToAnalyze, obj.detectedLanguage || language);
    complexity = {
      time: (!complexity.time || complexity.time === 'Unknown') ? derived.time : complexity.time,
      space: (!complexity.space || complexity.space === 'Unknown') ? derived.space : complexity.space,
      timeExplanation: complexity.timeExplanation || derived.timeExplanation,
      spaceExplanation: complexity.spaceExplanation || derived.spaceExplanation,
    };
  }

  const rawIssues = Array.isArray(obj.issues) ? obj.issues : [];
  const issuesList = rawIssues.map((issue) => {
    const rawConf = issue.confidence;
    let confidence = 96;
    if (typeof rawConf === 'number') {
      confidence = rawConf <= 1 ? Math.round(rawConf * 100) : Math.min(100, Math.round(rawConf));
    } else if (typeof rawConf === 'string') {
      const parsed = parseInt(rawConf.replace('%', ''), 10);
      if (!isNaN(parsed)) confidence = Math.min(100, Math.max(50, parsed));
    }

    return {
      severity: typeof issue.severity === 'string' ? issue.severity.toLowerCase() : 'info',
      title: typeof issue.title === 'string' ? issue.title : 'Code Issue',
      description: typeof issue.description === 'string' ? issue.description : '',
      lineHint: typeof issue.lineHint === 'string' ? issue.lineHint : '',
      ruleId: typeof issue.ruleId === 'string' && issue.ruleId ? issue.ruleId : 'AST-STATIC-CHECK',
      confidence,
      evidence: typeof issue.evidence === 'string' ? issue.evidence : '',
      suggestion: typeof issue.suggestion === 'string' ? issue.suggestion : '',
    };
  });

  const rawResources = Array.isArray(obj.learningResources) ? obj.learningResources : [];
  const learningResources = rawResources.map((res) => {
    const title = typeof res.title === 'string' && res.title ? res.title : `${(obj.detectedLanguage || language).toUpperCase()} Documentation & Standards`;
    const url = typeof res.url === 'string' && res.url.startsWith('http') ? res.url : (language === 'python' ? 'https://docs.python.org/3/' : 'https://developer.mozilla.org/');
    const reason = typeof res.reason === 'string' && res.reason ? res.reason : 'Key documentation reference for syntax, type safety, and best practices.';
    
    let category = typeof res.category === 'string' && res.category ? res.category : '';
    if (!category) {
      const lower = (title + ' ' + reason).toLowerCase();
      if (lower.includes('owasp') || lower.includes('security') || lower.includes('cwe') || lower.includes('injection') || lower.includes('vulnerability')) {
        category = 'Security Standard';
      } else if (lower.includes('performance') || lower.includes('complexity') || lower.includes('big-o') || lower.includes('memory') || lower.includes('optimization')) {
        category = 'Performance Guide';
      } else if (lower.includes('clean') || lower.includes('pep') || lower.includes('eslint') || lower.includes('refactor') || lower.includes('solid') || lower.includes('style')) {
        category = 'Best Practice';
      } else {
        category = 'Official Documentation';
      }
    }

    const keyTakeaway = typeof res.keyTakeaway === 'string' && res.keyTakeaway ? res.keyTakeaway : reason;

    return {
      title,
      category,
      keyTakeaway,
      reason,
      url,
    };
  });

  const metrics = calculateQualityScores(issuesList, complexity, rawCode, obj.detectedLanguage || language, obj.metrics);

  const criticalCount = issuesList.filter((i) => (i.severity || '').toLowerCase() === 'critical').length;
  const highCount = issuesList.filter((i) => (i.severity || '').toLowerCase() === 'high').length;
  const mediumCount = issuesList.filter((i) => (i.severity || '').toLowerCase() === 'medium').length;
  const lowCount = issuesList.filter((i) => (i.severity || '').toLowerCase() === 'low').length;

  return {
    detectedLanguage: typeof obj.detectedLanguage === 'string' && obj.detectedLanguage ? obj.detectedLanguage : language,
    summary,
    issues: issuesList,
    refactoredCode: typeof obj.refactoredCode === 'string' ? cleanRefactoredCode(obj.refactoredCode, rawCode, obj.detectedLanguage || language) : rawCode,
    complexity,
    metrics,
    overallScore: metrics.healthScore,
    healthScore: metrics.healthScore,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    testCases: Array.isArray(obj.testCases) ? obj.testCases : [],
    learningResources,
  };
}

/**
 * Character-level JSON string repair & extraction tool.
 */
function repairPartialJson(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  let str = rawText.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  const startIdx = str.indexOf('{');
  if (startIdx === -1) return null;
  str = str.substring(startIdx);

  let inString = false;
  let escaped = false;
  let stack = [];
  let cleaned = '';

  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    if (inString) {
      if (char === '\\' && !escaped) {
        escaped = true;
      } else if (char === '"' && !escaped) {
        inString = false;
        cleaned += char;
      } else {
        if (escaped) {
          escaped = false;
          // In standard JSON, valid escapes are: ", \, /, b, f, n, r, t, u
          if (['"', '\\', '/', 'b', 'f', 'n', 'r', 't', 'u'].includes(char)) {
            cleaned += '\\' + char;
          } else {
            // For invalid escape sequences like \d, \s, \', \+ -> escape the backslash
            cleaned += '\\\\' + char;
          }
        } else if (char === '\n') {
          cleaned += '\\n';
        } else if (char === '\r') {
          cleaned += '\\r';
        } else if (char === '\t') {
          cleaned += '\\t';
        } else {
          cleaned += char;
        }
      }
    } else {
      if (char === '"') {
        inString = true;
        cleaned += char;
      } else if (char === '{' || char === '[') {
        stack.push(char === '{' ? '}' : ']');
        cleaned += char;
      } else if (char === '}' || char === ']') {
        if (stack.length > 0 && stack[stack.length - 1] === char) {
          stack.pop();
        }
        cleaned += char;
      } else {
        cleaned += char;
      }
    }
  }

  if (inString) {
    cleaned += '"';
  }

  cleaned = cleaned.replace(/,\s*([\}\]])/g, '$1');
  cleaned = cleaned.replace(/,\s*"[^"]*"?\s*:\s*$/g, '');
  cleaned = cleaned.replace(/,\s*$/g, '');

  while (stack.length > 0) {
    cleaned += stack.pop();
  }

  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return sanitizeParsedObject(parsed);
    }
  } catch (err) {
    try {
      // Secondary attempt: sanitize any remaining unescaped backslashes
      const sanitized = cleaned.replace(/\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})/g, '\\\\');
      const parsed = JSON.parse(sanitized);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return sanitizeParsedObject(parsed);
      }
    } catch {}
  }
  return null;
}

/**
 * Extracts complete issue objects from raw text if JSON root is partially cut off or malformed.
 */
function extractPartialPayload(rawText, originalCode = '', language = 'javascript') {
  if (!rawText || typeof rawText !== 'string') return null;
  try {
    const issues = [];
    const issueBlockRegex = /\{[^{}]*"severity"\s*:\s*"([^"]+)"[^{}]*"title"\s*:\s*"([^"]+)"[^{}]*\}/g;
    let match;
    while ((match = issueBlockRegex.exec(rawText)) !== null) {
      try {
        const issueObj = JSON.parse(match[0]);
        if (issueObj && issueObj.title) {
          issues.push(issueObj);
          continue;
        }
      } catch {}

      const sevMatch = match[0].match(/"severity"\s*:\s*"([^"]+)"/i);
      const titleMatch = match[0].match(/"title"\s*:\s*"([^"]+)"/i);
      const descMatch = match[0].match(/"description"\s*:\s*"([^"]+)"/i);
      const lineMatch = match[0].match(/"lineHint"\s*:\s*"([^"]+)"/i);
      const ruleMatch = match[0].match(/"ruleId"\s*:\s*"([^"]+)"/i);
      const suggMatch = match[0].match(/"suggestion"\s*:\s*"([^"]+)"/i);

      if (titleMatch) {
        issues.push({
          severity: sevMatch ? sevMatch[1].toLowerCase() : 'high',
          title: titleMatch[1],
          description: descMatch ? descMatch[1] : '',
          lineHint: lineMatch ? lineMatch[1] : '',
          ruleId: ruleMatch ? ruleMatch[1] : 'CODE-AUDIT',
          confidence: 96,
          evidence: '',
          suggestion: suggMatch ? suggMatch[1] : '',
        });
      }
    }

    if (issues.length > 0) {
      const summaryMatch = rawText.match(/"summary"\s*:\s*"([^"]+)"/i);
      return {
        detectedLanguage: language,
        summary: summaryMatch ? summaryMatch[1] : `Comprehensive review completed. Identified ${issues.length} actionable issues and optimization points.`,
        issues,
        refactoredCode: originalCode,
      };
    }
  } catch {}
  return null;
}

function parseJsonFromResponse(rawText, originalCode = '', language = 'javascript') {
  if (!rawText || typeof rawText !== 'string') return null;
  let text = rawText.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');

  const startIdx = text.indexOf('{');
  const endIdx = text.lastIndexOf('}');
  if (startIdx !== -1 && endIdx > startIdx) {
    const candidate = text.substring(startIdx, endIdx + 1);
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return sanitizeParsedObject(parsed, originalCode, language);
      }
    } catch {
      try {
        const sanitized = candidate.replace(/\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})/g, '\\\\');
        const parsed = JSON.parse(sanitized);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return sanitizeParsedObject(parsed, originalCode, language);
        }
      } catch {}
    }
  }

  const repaired = repairPartialJson(text);
  if (repaired) {
    return sanitizeParsedObject(repaired, originalCode, language);
  }

  const extracted = extractPartialPayload(text, originalCode, language);
  if (extracted && extracted.issues && extracted.issues.length > 0) {
    return sanitizeParsedObject(extracted, originalCode, language);
  }

  return null;
}

module.exports = { parseJsonFromResponse, repairPartialJson };
