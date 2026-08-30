/**
 * File filtering and sorting utilities for Repository Explorer.
 * Filters and sorts repository files based on the selected Review Focus Mode,
 * surfacing the most relevant files for each review type.
 */

// ── Extension sets for each review mode ────────────────────────────

const DOC_EXTENSIONS = new Set([
  'md', 'txt', 'rst', 'adoc', 'org', 'wiki', 'rdoc',
]);

const DOC_NAME_PATTERNS = [
  /readme/i, /changelog/i, /license/i, /contributing/i,
  /doc/i, /guide/i, /faq/i, /todo/i, /authors/i, /history/i,
];

const SECURITY_RELEVANT_EXTENSIONS = new Set([
  'env', 'yml', 'yaml', 'json', 'toml', 'ini', 'cfg', 'conf',
  'xml', 'properties', 'lock', 'dockerfile',
]);

const SECURITY_RELEVANT_NAMES = [
  /dockerfile/i, /docker-compose/i, /\.env/i, /config/i,
  /auth/i, /security/i, /secret/i, /credential/i, /password/i,
  /permission/i, /middleware/i, /cors/i, /helmet/i, /rate.?limit/i,
  /encrypt/i, /decrypt/i, /token/i, /jwt/i, /oauth/i, /session/i,
  /sanitiz/i, /validat/i, /firewall/i, /policy/i,
];

const TEST_NAME_PATTERNS = [
  /\.test\./i, /\.spec\./i, /test_/i, /_test\./i,
  /\.tests\./i, /\.specs\./i, /tests\//i, /spec\//i,
  /__tests__/i, /__test__/i,
];

const PURE_STYLE_EXTENSIONS = new Set([
  'css', 'scss', 'sass', 'less', 'styl',
]);

const MARKUP_EXTENSIONS = new Set([
  'html', 'htm', 'svg',
]);

// ── Helper functions ───────────────────────────────────────────────

function getExtension(filename) {
  if (!filename) return '';
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

function matchesAnyPattern(str, patterns) {
  return patterns.some((pattern) => pattern.test(str));
}

function isDocFile(file) {
  const ext = getExtension(file.name);
  if (DOC_EXTENSIONS.has(ext)) return true;
  return matchesAnyPattern(file.name, DOC_NAME_PATTERNS) || matchesAnyPattern(file.path, DOC_NAME_PATTERNS);
}

function isSecurityRelevant(file) {
  const ext = getExtension(file.name);
  if (SECURITY_RELEVANT_EXTENSIONS.has(ext)) return true;
  return matchesAnyPattern(file.name, SECURITY_RELEVANT_NAMES) || matchesAnyPattern(file.path, SECURITY_RELEVANT_NAMES);
}

function isTestFile(file) {
  return matchesAnyPattern(file.name, TEST_NAME_PATTERNS) || matchesAnyPattern(file.path, TEST_NAME_PATTERNS);
}

function isStyleFile(file) {
  const ext = getExtension(file.name);
  return PURE_STYLE_EXTENSIONS.has(ext) || MARKUP_EXTENSIONS.has(ext);
}

// ── Main filter/sort function ──────────────────────────────────────

/**
 * Filter and sort repository files based on the selected review mode.
 *
 * Strategy:
 *  - Relevant files are sorted to the TOP
 *  - All other files remain available below (never hidden)
 *  - Returns { sortedFiles, relevantCount } so UI can show "X of Y relevant"
 *
 * @param {Array} files       - Array of file objects ({ name, path, ... })
 * @param {string} reviewMode - The active review mode id
 * @returns {{ sortedFiles: Array, relevantCount: number, modeLabel: string }}
 */
export function filterAndSortFiles(files, reviewMode) {
  if (!files || files.length === 0) {
    return { sortedFiles: [], relevantCount: 0, modeLabel: '' };
  }

  let relevanceFn;
  let modeLabel = '';

  switch (reviewMode) {
    case 'documentation':
      relevanceFn = isDocFile;
      modeLabel = 'Doc / README Review';
      break;

    case 'security':
      relevanceFn = (file) => isSecurityRelevant(file) && !isStyleFile(file);
      modeLabel = 'Security Audit';
      break;

    case 'test-generation':
      relevanceFn = isTestFile;
      modeLabel = 'Test Generation';
      break;

    case 'performance':
      // Performance: all code files are relevant, but deprioritize pure style/markup
      relevanceFn = (file) => !isStyleFile(file) && !isDocFile(file);
      modeLabel = 'Performance';
      break;

    case 'clean-code':
      // Clean code: all code files are relevant, deprioritize config/docs
      relevanceFn = (file) => !isDocFile(file);
      modeLabel = 'Clean Code';
      break;

    case 'general':
    default:
      // General: all files are relevant, no special sorting
      return {
        sortedFiles: [...files],
        relevantCount: files.length,
        modeLabel: 'Code Review',
      };
  }

  const relevant = [];
  const others = [];

  for (const file of files) {
    if (relevanceFn(file)) {
      relevant.push(file);
    } else {
      others.push(file);
    }
  }

  return {
    sortedFiles: [...relevant, ...others],
    relevantCount: relevant.length,
    modeLabel,
  };
}

/**
 * Find the best file to auto-select when the review mode changes.
 * If the current file is still in the relevant set, keep it.
 * Otherwise, select the first relevant file.
 *
 * @param {Array} sortedFiles     - The sorted file list from filterAndSortFiles
 * @param {number} relevantCount  - Count of relevant files
 * @param {string} currentPath    - Currently active file path
 * @returns {Object|null}         - The file to auto-select, or null if current is fine
 */
export function getAutoSelectFile(sortedFiles, relevantCount, currentPath) {
  if (!sortedFiles || sortedFiles.length === 0) return null;

  const relevantFiles = sortedFiles.slice(0, relevantCount);

  // If current file is still relevant, keep it
  if (currentPath && relevantFiles.some((f) => f.path === currentPath)) {
    return null; // No change needed
  }

  // Auto-select first relevant file
  return relevantFiles.length > 0 ? relevantFiles[0] : sortedFiles[0];
}
