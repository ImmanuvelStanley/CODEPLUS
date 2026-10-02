const { z } = require('zod');

/**
 * Supported programming languages for review.
 */
const SUPPORTED_LANGUAGES = [
  'python', 'javascript', 'typescript', 'java', 'cpp', 'c',
  'go', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'scala',
  'r', 'sql', 'shell', 'dart', 'lua', 'csharp',
];

/**
 * Supported review focus modes.
 */
const REVIEW_MODES = [
  'general',
  'documentation',
  'security',
  'performance',
  'clean-code',
  'test-generation',
];

/**
 * Zod schema for the /ai/get-review endpoint request body.
 */
const reviewRequestSchema = z.object({
  code: z
    .string()
    .min(1, 'Code cannot be empty.')
    .max(100000, 'Code exceeds the character limit.'),
  language: z
    .string()
    .default('python'),
  reviewMode: z
    .string()
    .default('general'),
  provider: z
    .string()
    .optional(),
  model: z
    .string()
    .optional(),
  apiKey: z
    .string()
    .optional(),
});

/**
 * Express middleware that validates the request body against the schema.
 */
const validateReviewRequest = (req, res, next) => {
  const result = reviewRequestSchema.safeParse(req.body);
  if (!result.success) {
    const messages = result.error.errors.map((e) => e.message).join('; ');
    return res.status(400).json({ success: false, error: messages });
  }
  req.validatedBody = result.data;
  next();
};

module.exports = {
  validateReviewRequest,
  SUPPORTED_LANGUAGES,
  REVIEW_MODES,
};
