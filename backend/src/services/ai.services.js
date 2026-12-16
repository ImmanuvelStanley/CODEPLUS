// Public service contract used by the HTTP controllers, comparisons and CLI.
const { getCodeReview, streamCodeReview } = require('./ai/review');
const { buildSystemPrompt } = require('./ai/prompts');
const { askCodeAssistant, streamCodeAssistant } = require('./ai/assistant');
const { generateLocalAnalysisFallback } = require('./ai/localReview');
const { deriveCodeComplexity } = require('./ai/metrics');
const { repairPartialJson } = require('./ai/responses');

module.exports = {
  getCodeReview,
  streamCodeReview,
  buildSystemPrompt,
  askCodeAssistant,
  streamCodeAssistant,
  generateLocalAnalysisFallback,
  deriveCodeComplexity,
  repairPartialJson,
};
