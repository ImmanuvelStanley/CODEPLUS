#!/usr/bin/env node

/**
 * CODEPLUS NOVA v3.0 - Enterprise Code Intelligence CLI
 * High-precision AI code reviews, AST security audits, & CI/CD quality gates.
 *
 * Usage:
 *   codeplus review <file> [options]
 *   codeplus check <file> --fail-on-critical
 *   cat file.js | codeplus review - --mode security
 */

const fs = require('fs');
const path = require('path');

// Auto-load environment variables from backend/.env or root .env
try {
  const dotenv = require('dotenv');
  const backendEnv = path.resolve(__dirname, 'backend', '.env');
  const rootEnv = path.resolve(__dirname, '.env');
  if (fs.existsSync(backendEnv)) {
    dotenv.config({ path: backendEnv });
  } else if (fs.existsSync(rootEnv)) {
    dotenv.config({ path: rootEnv });
  }
} catch {
  // Dotenv optional in standalone CLI if env vars are already exported
}

const VERSION = '3.0.0';

// ANSI Styling Helper
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  italic: '\x1b[3m',
  underline: '\x1b[4m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
  bgMagenta: '\x1b[45m',
};

// Map file extensions to Codeplus supported languages
function detectLanguageFromPath(filePath) {
  if (!filePath || filePath === '-') return 'javascript';
  const ext = path.extname(filePath).toLowerCase();
  const map = {
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.mjs': 'javascript',
    '.cjs': 'javascript',
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.py': 'python',
    '.pyw': 'python',
    '.java': 'java',
    '.cpp': 'cpp',
    '.cc': 'cpp',
    '.cxx': 'cpp',
    '.hpp': 'cpp',
    '.h': 'c',
    '.c': 'c',
    '.cs': 'csharp',
    '.go': 'go',
    '.rs': 'rust',
    '.php': 'php',
    '.rb': 'ruby',
    '.swift': 'swift',
    '.kt': 'kotlin',
    '.kts': 'kotlin',
    '.html': 'html',
    '.htm': 'html',
    '.css': 'css',
    '.scss': 'css',
    '.sql': 'sql',
    '.sh': 'bash',
    '.bash': 'bash',
    '.json': 'json',
    '.md': 'documentation',
    '.markdown': 'documentation',
  };
  return map[ext] || 'javascript';
}

function printHelp() {
  console.log(`
${c.cyan}${c.bold}CODEPLUS NOVA v${VERSION}${c.reset} ${c.dim}— Enterprise AI Code Review & Intelligence CLI${c.reset}

${c.bold}USAGE:${c.reset}
  ${c.green}codeplus review${c.reset} <file|-> [flags]     Run AI code review on a file or stdin
  ${c.green}codeplus check${c.reset} <file|-> [flags]      Review code and fail (exit code 1) on critical flaws
  ${c.green}codeplus health${c.reset}                    Check API status and connectivity
  ${c.green}codeplus list-models${c.reset}               Display supported AI routing providers

${c.bold}FLAGS:${c.reset}
  ${c.yellow}-m, --mode <mode>${c.reset}         Review persona mode:
                           ${c.dim}[clean-code | security | performance | test-generation | documentation]${c.reset}
                           (default: clean-code)
  ${c.yellow}-l, --lang <lang>${c.reset}         Target language (auto-detected if omitted)
  ${c.yellow}-p, --provider <name>${c.reset}     AI Provider: groq, anthropic, openai, gemini, ollama
  ${c.yellow}--model <model>${c.reset}           Specific model identifier (e.g. claude-3-5-sonnet-20241022)
  ${c.yellow}-k, --api-key <key>${c.reset}       BYOK custom API key (or use env vars like GROQ_API_KEY)
  ${c.yellow}-f, --format <format>${c.reset}     Output format: ${c.dim}[terminal | json | markdown]${c.reset} (default: terminal)
  ${c.yellow}--fail-on-critical${c.reset}        Exit with code 1 if critical or high severity issues found
  ${c.yellow}--min-score <score>${c.reset}       Exit with code 1 if overall score is below threshold (0-100)
  ${c.yellow}-o, --output <file>${c.reset}       Save output to file
  ${c.yellow}--api-url <url>${c.reset}           Remote Codeplus API URL (default: in-process direct engine)
  ${c.yellow}-v, --version${c.reset}             Display CLI version
  ${c.yellow}-h, --help${c.reset}                Display this help screen

${c.bold}EXAMPLES:${c.reset}
  ${c.dim}# 1. Security audit on a file with CI/CD failure trigger:${c.reset}
  ${c.green}codeplus review ./src/auth.js --mode security --fail-on-critical${c.reset}

  ${c.dim}# 2. Review git staged changes via stdin:${c.reset}
  ${c.green}git diff --cached | codeplus review - --mode security${c.reset}

  ${c.dim}# 3. Export GitHub PR-ready Markdown comment:${c.reset}
  ${c.green}codeplus review ./api/payments.py --format markdown -o pr-comment.md${c.reset}

  ${c.dim}# 4. Multi-model review with Claude 3.5 Sonnet (BYOK):${c.reset}
  ${c.green}codeplus review ./algo.py --provider anthropic --model claude-3-5-sonnet-20241022 -k sk-ant-...${c.reset}
`);
}

// Parse command line arguments
function parseArgs(args) {
  const options = {
    command: 'review',
    filePath: '',
    mode: 'clean-code',
    lang: '',
    provider: process.env.AI_PROVIDER || 'groq',
    model: process.env.AI_MODEL || '',
    apiKey: process.env.GROQ_API_KEY || '',
    format: 'terminal',
    failOnCritical: false,
    minScore: null,
    outputFile: '',
    apiUrl: process.env.CODEPLUS_API_URL || '',
  };

  let i = 0;
  while (i < args.length) {
    const arg = args[i];

    if (arg === '-h' || arg === '--help') {
      printHelp();
      process.exit(0);
    }
    if (arg === '-v' || arg === '--version') {
      console.log(`codeplus v${VERSION}`);
      process.exit(0);
    }

    if (arg === 'review' || arg === 'check' || arg === 'health' || arg === 'list-models') {
      options.command = arg;
      if (arg === 'check') options.failOnCritical = true;
      i++;
      continue;
    }

    if (arg === '-m' || arg === '--mode') {
      options.mode = args[++i];
    } else if (arg === '-l' || arg === '--lang' || arg === '--language') {
      options.lang = args[++i];
    } else if (arg === '-p' || arg === '--provider') {
      options.provider = args[++i];
    } else if (arg === '--model') {
      options.model = args[++i];
    } else if (arg === '-k' || arg === '--api-key') {
      options.apiKey = args[++i];
    } else if (arg === '-f' || arg === '--format') {
      options.format = args[++i];
    } else if (arg === '--fail-on-critical') {
      options.failOnCritical = true;
    } else if (arg === '--min-score') {
      options.minScore = parseInt(args[++i], 10);
    } else if (arg === '-o' || arg === '--output') {
      options.outputFile = args[++i];
    } else if (arg === '--api-url') {
      options.apiUrl = args[++i];
    } else if (!arg.startsWith('-') && !options.filePath) {
      options.filePath = arg;
    }
    i++;
  }

  return options;
}

// Read code from file or standard input
async function readInputCode(filePath) {
  if (!filePath || filePath === '-') {
    return new Promise((resolve, reject) => {
      let data = '';
      if (process.stdin.isTTY) {
        return resolve('');
      }
      process.stdin.setEncoding('utf-8');
      process.stdin.on('data', (chunk) => { data += chunk; });
      process.stdin.on('end', () => resolve(data));
      process.stdin.on('error', reject);
    });
  }

  const resolved = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Target file not found: ${resolved}`);
  }
  return fs.readFileSync(resolved, 'utf-8');
}

// Execute review via backend API or direct in-process engine
async function executeReview(code, language, mode, options) {
  // If remote or local API URL is provided, call via HTTP
  if (options.apiUrl) {
    const url = `${options.apiUrl.replace(/\/+$/, '')}/ai/get-review`;
    const headers = {
      'Content-Type': 'application/json',
      'x-ai-provider': options.provider,
    };
    if (options.model) headers['x-ai-model'] = options.model;
    if (options.apiKey) headers['x-custom-api-key'] = options.apiKey;

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ code, language, reviewMode: mode }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`API error (${res.status}): ${errText}`);
    }

    const json = await res.json();
    return json.data || json;
  }

  // Otherwise, use direct in-process engine
  const aiServicePath = path.resolve(__dirname, 'backend', 'src', 'services', 'ai.services.js');
  if (fs.existsSync(aiServicePath)) {
    const aiService = require(aiServicePath);
    return await aiService.getCodeReview(code, language, mode, {
      provider: options.provider,
      model: options.model,
      apiKey: options.apiKey,
    });
  }

  throw new Error('Codeplus review engine not found. Please run within Codeplus root directory or specify --api-url.');
}

// Render formatted Terminal Output
function renderTerminalOutput(result, options, filePath, language) {
  const issues = result.issues || [];
  const issueCriticals = issues.filter((i) => (i.severity || '').toLowerCase() === 'critical').length;
  const issueHighs = issues.filter((i) => (i.severity || '').toLowerCase() === 'high').length;
  const issueMeds = issues.filter((i) => (i.severity || '').toLowerCase() === 'medium').length;
  const issueLows = issues.filter((i) => (i.severity || '').toLowerCase() === 'low').length;

  const critical = Math.max(result.criticalCount || 0, issueCriticals);
  const high = Math.max(result.highCount || 0, issueHighs);
  const med = Math.max(result.mediumCount || 0, issueMeds);
  const low = Math.max(result.lowCount || 0, issueLows);

  let score = result.metrics?.healthScore ?? result.overallScore;
  if (score === undefined || score === null) {
    score = Math.max(15, 100 - (critical * 25 + high * 15 + med * 8 + low * 3));
  }
  let scoreColor = c.green;
  if (score < 50) scoreColor = c.red;
  else if (score < 75) scoreColor = c.yellow;

  console.log(`\n${c.cyan}${c.bold}┌────────────────────────────────────────────────────────────────────────┐${c.reset}`);
  console.log(`${c.cyan}${c.bold}│${c.reset}  ${c.bold}CODEPLUS NOVA v${VERSION}${c.reset} ${c.dim}• Enterprise Code Intelligence Audit${c.reset}           ${c.cyan}${c.bold}│${c.reset}`);
  console.log(`${c.cyan}${c.bold}└────────────────────────────────────────────────────────────────────────┘${c.reset}\n`);

  console.log(`  ${c.dim}Target:${c.reset}       ${c.bold}${filePath || 'stdin'}${c.reset} (${language})`);
  console.log(`  ${c.dim}Audit Mode:${c.reset}   ${c.magenta}${options.mode}${c.reset}`);
  console.log(`  ${c.dim}Engine:${c.reset}    ${c.blue}${result.source === 'local' ? 'Local checks' : options.provider}${c.reset} ${result.source !== 'local' && options.model ? `(${options.model})` : ''}`);
  console.log(`  ${c.dim}Overall Score:${c.reset}${scoreColor}${c.bold} ${score}/100${c.reset}`);

  const pills = [];
  if (critical > 0) pills.push(`${c.bgRed}${c.white}${c.bold} CRITICAL: ${critical} ${c.reset}`);
  if (high > 0) pills.push(`${c.yellow}${c.bold}HIGH: ${high}${c.reset}`);
  if (med > 0) pills.push(`${c.cyan}MEDIUM: ${med}${c.reset}`);
  if (low > 0) pills.push(`${c.gray}LOW: ${low}${c.reset}`);
  if (pills.length === 0) pills.push(`${c.green}${c.bold}No issues reported${c.reset}`);

  console.log(`  ${c.dim}Flaw Summary:${c.reset} ${pills.join('  ')}`);

  if (result.complexity && result.complexity.time) {
    console.log(`  ${c.dim}Complexity:${c.reset}   Time: ${c.bold}${result.complexity.time}${c.reset} | Space: ${c.bold}${result.complexity.space || 'O(1)'}${c.reset}`);
  }

  console.log(`\n${c.bold}AUDIT SUMMARY:${c.reset}`);
  console.log(`  ${result.summary || 'Code analysis completed successfully.'}\n`);
  if (issues.length > 0) {
    console.log(`${c.bold}DIAGNOSTIC FINDINGS (${issues.length}):${c.reset}`);
    console.log(`${c.gray}────────────────────────────────────────────────────────────────────────${c.reset}`);

    issues.forEach((issue, idx) => {
      let sevLabel = `[${issue.severity.toUpperCase()}]`;
      let sevColor = c.yellow;
      if (issue.severity === 'critical') {
        sevLabel = `${c.bgRed}${c.white}${c.bold} CRITICAL ${c.reset}`;
        sevColor = c.red;
      } else if (issue.severity === 'high') {
        sevColor = c.red;
      } else if (issue.severity === 'medium') {
        sevColor = c.yellow;
      } else {
        sevColor = c.blue;
      }

      console.log(`\n  ${c.bold}#${idx + 1}${c.reset} ${sevLabel} ${issue.line ? `${c.dim}Line ${issue.line}:${c.reset} ` : ''}${c.bold}${issue.title}${c.reset}`);
      if (issue.category) console.log(`     ${c.dim}Category:${c.reset} ${issue.category}`);
      if (issue.description) console.log(`     ${c.dim}Analysis:${c.reset} ${issue.description}`);
      if (issue.suggestion) console.log(`     ${c.green}Fix:      ${issue.suggestion}${c.reset}`);
      if (issue.fixSnippet) {
        console.log(`     ${c.dim}Suggested Code:${c.reset}`);
        issue.fixSnippet.split('\n').forEach((l) => console.log(`       ${c.green}+ ${l}${c.reset}`));
      }
    });
    console.log(`\n${c.gray}────────────────────────────────────────────────────────────────────────${c.reset}`);
  }

  if (result.testCases && result.testCases.length > 0) {
    console.log(`\n${c.bold}SUGGESTED TESTS (${result.testCases.length}):${c.reset}`);
    result.testCases.forEach((tc, idx) => {
      console.log(`  ${c.cyan}✓${c.reset} ${c.bold}${tc.name || `Test #${idx + 1}`}${c.reset}: ${c.dim}${tc.description || ''}${c.reset}`);
    });
  }
}

// Render GitHub PR-ready Markdown Output
function renderMarkdownOutput(result, options, filePath, language) {
  const issues = result.issues || [];
  const issueCriticals = issues.filter((i) => (i.severity || '').toLowerCase() === 'critical').length;
  const issueHighs = issues.filter((i) => (i.severity || '').toLowerCase() === 'high').length;
  const issueMeds = issues.filter((i) => (i.severity || '').toLowerCase() === 'medium').length;
  const issueLows = issues.filter((i) => (i.severity || '').toLowerCase() === 'low').length;

  const critical = Math.max(result.criticalCount || 0, issueCriticals);
  const high = Math.max(result.highCount || 0, issueHighs);
  const med = Math.max(result.mediumCount || 0, issueMeds);
  const low = Math.max(result.lowCount || 0, issueLows);

  let score = result.metrics?.healthScore ?? result.overallScore;
  if (score === undefined || score === null) {
    score = Math.max(15, 100 - (critical * 25 + high * 15 + med * 8 + low * 3));
  }

  let md = `## 🛡️ Codeplus AI Code Review Report\n\n`;
  md += `**Target File:** \`${filePath || 'stdin'}\` (${language})\n`;
  md += `**Review Mode:** \`${options.mode}\` | **Provider:** \`${result.source === 'local' ? 'Local checks' : options.provider}\`\n\n`;

  md += `### 📊 Quality & Security Scorecard\n\n`;
  md += `| Overall Score | Critical | High | Medium | Low | Time Complexity | Space Complexity |\n`;
  md += `|:---:|:---:|:---:|:---:|:---:|:---:|:---:|\n`;
  md += `| **${score}/100** | ${critical > 0 ? `🚨 **${critical}**` : '0'} | ${high > 0 ? `⚠️ **${high}**` : '0'} | ${med} | ${low} | \`${result.complexity?.time || 'N/A'}\` | \`${result.complexity?.space || 'N/A'}\` |\n\n`;

  md += `### 📝 Executive Summary\n\n`;
  md += `${result.summary || 'Code analysis completed.'}\n\n`;

  if (issues.length > 0) {
    md += `### 🔍 Diagnostic Findings (${issues.length})\n\n`;
    issues.forEach((issue, idx) => {
      const badge = issue.severity === 'critical' ? '🔴 **CRITICAL**' :
                    issue.severity === 'high' ? '🟠 **HIGH**' :
                    issue.severity === 'medium' ? '🟡 **MEDIUM**' : '🔵 **LOW**';

      md += `<details ${issue.severity === 'critical' || issue.severity === 'high' ? 'open' : ''}>\n`;
      md += `<summary>${badge} <b>${issue.line ? `Line ${issue.line}: ` : ''}${issue.title}</b></summary>\n\n`;
      md += `- **Category:** \`${issue.category || 'General'}\`\n`;
      md += `- **Description:** ${issue.description}\n`;
      md += `- **Remediation:** ${issue.suggestion}\n`;
      if (issue.fixSnippet) {
        md += `\n\`\`\`${language}\n${issue.fixSnippet}\n\`\`\`\n`;
      }
      md += `</details>\n\n`;
    });
  }

  if (result.refactoredCode) {
    md += `### 💡 Refactored Implementation\n\n`;
    md += `\`\`\`${language}\n${result.refactoredCode}\n\`\`\`\n\n`;
  }

  if (result.testCases && result.testCases.length > 0) {
    md += `### 🧪 Recommended Unit Tests\n\n`;
    result.testCases.forEach((tc) => {
      md += `#### ${tc.name}\n${tc.description || ''}\n\n`;
      if (tc.code) {
        md += `\`\`\`${language}\n${tc.code}\n\`\`\`\n\n`;
      }
    });
  }

  md += `---\n*Generated automatically by [Codeplus](https://github.com/ImmanuvelStanley/CODEPLUS) Enterprise Code Intelligence.*`;
  return md;
}

// Health check command
async function checkHealth(options) {
  console.log(`${c.cyan}${c.bold}Checking Codeplus System Health...${c.reset}`);
  if (options.apiUrl) {
    try {
      const res = await fetch(`${options.apiUrl.replace(/\/+$/, '')}/health`);
      const data = await res.json();
      console.log(`\n${c.green}✓ API Online:${c.reset} ${options.apiUrl}`);
      console.log(`  Version: ${data.version || '3.0.0'}`);
      console.log(`  Status:  ${data.status}`);
      process.exit(0);
    } catch (err) {
      console.error(`\n${c.red}✗ Cannot connect to API (${options.apiUrl}):${c.reset} ${err.message}`);
      process.exit(1);
    }
  }

  console.log(`\n${c.green}✓ Direct In-Process Engine Available${c.reset}`);
  console.log(`  Groq API Key: ${process.env.GROQ_API_KEY ? `${c.green}Configured (Env)${c.reset}` : `${c.yellow}Not Found (Fallback active)${c.reset}`}`);
  console.log(`  Node Runtime: ${process.version}`);
  console.log(`  CLI Version:  v${VERSION}`);
  process.exit(0);
}

// List supported providers command
function listModels() {
  console.log(`\n${c.cyan}${c.bold}CODEPLUS NOVA — Supported Multi-Model AI Routing Providers${c.reset}\n`);
  const providers = [
    { name: 'Groq (Default)', env: 'GROQ_API_KEY', models: 'llama-3.3-70b-versatile, llama-3.1-8b-instant, deepseek-r1-distill-llama-70b' },
    { name: 'Anthropic Claude', env: 'ANTHROPIC_API_KEY', models: 'claude-3-5-sonnet-20241022, claude-3-5-haiku-20241022' },
    { name: 'OpenAI', env: 'OPENAI_API_KEY', models: 'gpt-4o, gpt-4o-mini, o3-mini' },
    { name: 'Google Gemini', env: 'GEMINI_API_KEY', models: 'gemini-2.5-flash, gemini-1.5-pro' },
    { name: 'Local Ollama', env: 'OLLAMA_BASE_URL', models: 'deepseek-r1:8b, codellama, qwen2.5-coder' },
  ];

  providers.forEach((p) => {
    console.log(`  ${c.bold}• ${p.name}${c.reset}`);
    console.log(`    Key / URL: ${c.dim}${p.env}${c.reset}`);
    console.log(`    Models:    ${c.cyan}${p.models}${c.reset}\n`);
  });
}

// Main execution entry point
async function main() {
  const args = process.argv.slice(2);
  const options = parseArgs(args);

  if (options.command === 'health') {
    return await checkHealth(options);
  }

  if (options.command === 'list-models') {
    return listModels();
  }

  let code = '';
  try {
    code = await readInputCode(options.filePath);
  } catch (err) {
    console.error(`\n${c.red}${c.bold}File Read Error:${c.reset} ${err.message}`);
    process.exit(1);
  }

  if (!code || !code.trim()) {
    console.error(`\n${c.red}${c.bold}Error:${c.reset} No input code provided. Pass a file path or pipe code via stdin.`);
    console.log(`Usage: ${c.green}codeplus review <filepath>${c.reset} or ${c.green}cat file.js | codeplus review -${c.reset}`);
    process.exit(1);
  }

  const language = options.lang || detectLanguageFromPath(options.filePath);

  if (options.format === 'terminal') {
    console.log(`${c.dim}Analyzing ${options.filePath || 'stdin'} with CodePlus (${options.provider})...${c.reset}`);
  }

  let result;
  try {
    result = await executeReview(code, language, options.mode, options);
  } catch (err) {
    console.error(`\n${c.red}${c.bold}Review Analysis Failed:${c.reset} ${err.message}`);
    process.exit(1);
  }

  // Handle Output Formats
  let outputContent = '';
  if (options.format === 'json') {
    outputContent = JSON.stringify(result, null, 2);
    if (!options.outputFile) console.log(outputContent);
  } else if (options.format === 'markdown') {
    outputContent = renderMarkdownOutput(result, options, options.filePath, language);
    if (!options.outputFile) console.log(outputContent);
  } else {
    renderTerminalOutput(result, options, options.filePath, language);
  }

  // Write to output file if requested
  if (options.outputFile) {
    const outPath = path.resolve(process.cwd(), options.outputFile);
    const parentDir = path.dirname(outPath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    fs.writeFileSync(outPath, outputContent || renderMarkdownOutput(result, options, options.filePath, language), 'utf-8');
    if (options.format === 'terminal') {
      console.log(`\n${c.green}✓ Saved report to ${outPath}${c.reset}`);
    }
  }

  // Check Quality Gates & Exit Codes
  const issueCriticals = (result.issues || []).filter((i) => (i.severity || '').toLowerCase() === 'critical').length;
  const issueHighs = (result.issues || []).filter((i) => (i.severity || '').toLowerCase() === 'high').length;
  const criticalCount = Math.max(result.criticalCount || 0, issueCriticals);
  const highCount = Math.max(result.highCount || 0, issueHighs);
  const overallScore = result.overallScore ?? Math.max(15, 100 - (criticalCount * 25 + highCount * 15));

  if (options.failOnCritical && (criticalCount > 0 || highCount > 0)) {
    if (options.format === 'terminal') {
      console.log(`\n${c.bgRed}${c.white}${c.bold} QUALITY GATE FAILED ${c.reset} ${c.red}${criticalCount} critical, ${highCount} high flaws detected.${c.reset}\n`);
    }
    process.exitCode = 1;
    return;
  }

  if (options.minScore !== null && overallScore < options.minScore) {
    if (options.format === 'terminal') {
      console.log(`\n${c.bgRed}${c.white}${c.bold} QUALITY GATE FAILED ${c.reset} ${c.red}Score (${overallScore}) is below minimum threshold (${options.minScore}).${c.reset}\n`);
    }
    process.exitCode = 1;
    return;
  }

  process.exitCode = 0;
}

main().catch((err) => {
  console.error(`\n${c.red}${c.bold}Unexpected Error:${c.reset}`, err);
  process.exit(1);
});
