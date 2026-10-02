# Codeplus NOVA

Enterprise AI Code Review, Static Analysis & Multi-Model Intelligence Suite providing real-time feedback on security vulnerabilities, performance bottlenecks, asymptotic complexity, maintainability, and automated remediation.

![Node.js](https://img.shields.io/badge/Node.js-20%2B-green) ![React](https://img.shields.io/badge/React-19-blue) ![License](https://img.shields.io/badge/license-MIT-purple) ![Tests](https://img.shields.io/badge/tests-36%20passing-success) ![Status](https://img.shields.io/badge/production-ready-brightgreen)

---

## Capabilities & Architecture

### Review Modes & Personas
- **Clean Code & Maintainability**: Evaluates cyclomatic complexity, DRY principles, readability, and idiomatic refactoring.
- **Security Audit**: OWASP Top 10 detection, SQLi/XSS vulnerability identification, and mitigation recipes.
- **Performance Optimization**: Algorithmic complexity derivation (Big-O time and space), loop unrolling, and memory footprint analysis.
- **Documentation Engine**: API documentation, JSDoc/Docstring coverage, and README verification.
- **Test Generation**: Automated unit test generation for boundary conditions, edge cases, and regression suites.

### Multi-Model AI Routing & BYOK (Bring Your Own Key)
- **Groq** (Default ultra-fast inference with Llama 3.3 70B & DeepSeek R1)
- **Anthropic Claude** (Claude 3.5 Sonnet / Claude 3.5 Haiku)
- **OpenAI** (GPT-4o, GPT-4o Mini, o3-mini)
- **Google Gemini** (Gemini 2.5 Flash, Gemini 1.5 Pro)
- **Local Ollama** (Self-hosted privacy-focused DeepSeek R1 & Qwen 2.5 Coder)

### Codeplus CLI & CI/CD Quality Gate
- Direct terminal code review: `codeplus review <file>`
- Automated GitHub Actions PR audit workflow (`.github/workflows/codeplus.yml`)
- Quality Gate enforcement with `--fail-on-critical` and exit code verification

### Built-in Developer Tools
- **Side-by-Side & Unified Diff**: Review line-by-line differences and apply fixes directly to the active editor buffer.
- **Sandboxed Runtime Execution**: Run JavaScript (Node.js VM) and Python 3 natively in the browser and server.
- **Real-Time Streaming Assistant (NOVA)**: Server-Sent Events (SSE) streaming answers with automated expertise routing.
- **Device-Isolated History**: IP-isolated user session persistence with zero cross-tenant contamination.
- **Permanent Review Sharing**: One-click encrypted permalinks for PR comments and team discussions.

---

## Project Structure

```
Codeplus/
├── .github/workflows/
│   └── codeplus.yml              # CI/CD Quality Gate & automated PR review workflow
├── api/
│   └── index.js                  # Serverless function bridge for Vercel/Netlify
├── backend/
│   ├── src/
│   │   ├── config/index.js       # Environment & security configuration
│   │   ├── controllers/          # AI review, streaming, assistant, and history controllers
│   │   ├── middleware/           # Rate limiter, Zod input validator, global error handler
│   │   ├── routes/               # Express REST & SSE endpoints
│   │   ├── services/             # Multi-provider routing, AST complexity, VM compiler
│   │   └── app.js                # Express application configuration
│   ├── tests/
│   │   └── api.test.js           # 18 Jest unit & integration tests
│   ├── server.js                 # HTTP server entry point with defensive startup
│   ├── .env.example              # Environment variables template
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/client.js         # Resilient API client (fetch, SSE streaming, BYOK headers)
│   │   ├── components/           # Modular React components (Editor, ReviewPanel, etc.)
│   │   ├── hooks/useCodeReview.js# Custom review lifecycle hook
│   │   ├── utils/                # Language detection, CodeMirror diagnostics, formatters
│   │   ├── tests/                # 13 Vitest unit & integration tests
│   │   ├── App.jsx               # Main desktop/mobile interface
│   │   └── index.css             # Cyber-glass vanilla CSS design system
│   ├── index.html                # SEO-optimized HTML entry
│   ├── vite.config.js            # Vite build, chunk isolation & reverse proxy
│   └── package.json
├── cli.js                        # Codeplus standalone CLI tool
├── vercel.json                   # Zero-config Vercel production deployment
├── docker-compose.yml            # Containerized deployment manifest
└── README.md
```

---

## Quick Start

### Prerequisites
- **Node.js 20+**
- **Groq API Key** — Free tier available at [console.groq.com/keys](https://console.groq.com/keys)

### 1. Environment Setup

```bash
# Configure backend environment
cp backend/.env.example backend/.env
# Add your GROQ_API_KEY to backend/.env
```

### 2. Dependency Installation

```bash
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### 3. Launch Development Environment

```bash
# Starts both Backend (port 3000) and Frontend (port 5173) concurrently:
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Command Line Interface (CLI)

Codeplus includes an enterprise CLI for developer terminals and automated build pipelines:

```bash
# Display CLI commands and flags
node cli.js --help

# Run a clean-code review on a file
node cli.js review ./backend/server.js

# Run a security audit and fail CI if high/critical issues are detected
node cli.js review ./auth.js --mode security --fail-on-critical

# Export a Markdown summary for Pull Request comments
node cli.js review ./src/app.py --format markdown --output review.md
```

---

## Automated Test Suites

```bash
# Run Backend Test Suite (18 tests: VM sandboxes, AST parsing, concurrency, routing)
cd backend && npm test

# Run Frontend Test Suite (18 tests: streaming, infinite loop safeguards, language detection, CodeMirror diagnostics, BYOK vault)
cd frontend && npm test -- --run

# Validate Production Build
npm run build
```

---

## Production Security & Resilience

- **Device IP Isolation**: Histories and caches are strictly segregated by client IP to prevent multi-tenant contamination.
- **Rate Limiting**: Sliding window rate limits prevent API flooding.
- **Input Sanitization & Schema Validation**: Strict Zod payload validation protects API boundaries.
- **Defensive Error Handling**: Structured JSON error formatting with no raw stack traces exposed to clients.
- **Zero Secrets Leakage**: API credentials and secrets are strictly decoupled from client payloads.

---

## License

MIT License.
