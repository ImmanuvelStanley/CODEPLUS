# Codeplus

A modern code review and static analysis suite providing real-time feedback on security vulnerabilities, performance bottlenecks, code quality, documentation, and automated test generation.

![Node.js](https://img.shields.io/badge/Node.js-20%2B-green) ![React](https://img.shields.io/badge/React-19-blue) ![License](https://img.shields.io/badge/license-MIT-purple) ![Tests](https://img.shields.io/badge/tests-11%20passing-success)

---

## Features

### Review Modes
- **Code Review**: Overall code quality and structure review
- **Security Audit**: OWASP vulnerability detection and security remediations
- **Performance**: Big-O complexity analysis and optimization recommendations
- **Clean Code**: DRY principles, readability, and idiomatic refactoring
- **Documentation**: Markdown, API documentation, and README reviews
- **Test Generation**: Automated unit test generation

### 19 Supported Languages
Python, JavaScript, TypeScript, Java, C++, C, C#, Go, Rust, Ruby, PHP, Swift, Kotlin, Scala, R, SQL, Shell/Bash, Dart, Lua.

### Built-in Tools
- **Side-by-Side & Unified Diff**: Review differences and apply changes directly to the editor.
- **In-Browser Sandbox**: Run code snippets and inspect output.
- **Interactive Assistant**: Ask questions and inspect specific code blocks.
- **GitHub Import**: Load repositories and source files directly from GitHub.
- **History**: Local storage history with review restore.

---

## 📁 Project Structure

```
Codeplus/
├── backend/
│   ├── src/
│   │   ├── config/index.js           # Environment & security configuration
│   │   ├── controllers/              # Route controllers (AI review, streaming, assistant)
│   │   ├── middleware/               # Rate limiter, Zod validator, error handler
│   │   ├── routes/                   # Express routes
│   │   ├── services/                 # Groq AI service, compiler, GitHub integration
│   │   └── app.js                    # Express application instance
│   ├── tests/
│   │   └── api.test.js               # Jest integration & unit test suite (11 tests)
│   ├── server.js                     # HTTP server entry point
│   ├── .env.example                  # Backend environment template
│   ├── Dockerfile                    # Multi-stage production container
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/client.js             # Resilient API client (fetch, SSE, GitHub)
│   │   ├── components/               # React UI components (Editor, Panel, History, etc.)
│   │   ├── hooks/useCodeReview.js    # Custom review lifecycle hook
│   │   ├── utils/                    # Languages, detector, AST filters, code formatter
│   │   ├── App.jsx                   # Main application interface
│   │   ├── main.jsx                  # React DOM entry point
│   │   └── index.css                 # Cyber-glass design system
│   ├── index.html                    # SEO-optimized HTML entry
│   ├── vite.config.js                # Vite build & proxy config
│   ├── .env.example                  # Frontend environment template
│   ├── Dockerfile                    # Nginx production container
│   └── package.json
├── docker-compose.yml                # Docker compose deployment
├── .gitignore
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 20+**
- **Groq API Key** — Obtain a key from [console.groq.com/keys](https://console.groq.com/keys)

### 1. Environment Setup

```bash
# Backend Environment
cp backend/.env.example backend/.env
# Edit backend/.env and configure your GROQ_API_KEY

# Frontend Environment (Optional, defaults to local proxy)
cp frontend/.env.example frontend/.env
```

### 2. Dependency Installation

```bash
# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install
```

### 3. Running Locally

```bash
# Terminal 1 — Backend (Port 3000)
cd backend && npm run dev

# Terminal 2 — Frontend (Port 5173)
cd frontend && npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 🐳 Docker Deployment

```bash
docker-compose up --build
```
- **Frontend**: `http://localhost:8080`
- **Backend API**: `http://localhost:3000`

---

## 🧪 Testing & Verification

```bash
# Run backend test suite
cd backend && npm test

# Validate frontend production bundle
cd frontend && npm run build
```

---

## 🔒 Production Security Features
- ✅ **Rate Limiting**: 15 requests per minute per IP address.
- ✅ **Payload Protection**: 50KB request limit with Zod input schema validation.
- ✅ **CORS Management**: Configurable origins for web and mobile clients.
- ✅ **Error Sanitization**: Global error boundary preventing sensitive stack traces in production.
- ✅ **Zero Secrets in Source**: All API keys and environment variables decoupled from version control.

---

## 📄 License
MIT License.
