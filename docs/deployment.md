# Running and deploying CodePlus

## Configuration

Use Node.js 22.12 or later and run `npm run setup` before building. The backend reads `backend/.env` when present and falls back to the repository-level environment. Never commit a populated environment file.

| Setting | Where | Purpose |
| --- | --- | --- |
| `PORT`, `HOST` | Backend | HTTP port and bind address. Set `HOST=127.0.0.1` for a local-only API. |
| `GROQ_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` | Backend | Optional provider credentials |
| `OLLAMA_BASE_URL` | Backend | Ollama endpoint as seen by the backend process |
| `VITE_API_URL` | Frontend build | Leave blank for same-origin requests. Use a public API origin only when hosting the services separately. |

Model preferences persist in the browser. A personal key entered through Settings is held in memory for the current tab and sent to the backend when needed. A reload clears it. Provider failures may trigger fallback to a configured Groq service or local rules. Choosing Ollama on a hosted app refers to the server’s environment.

## Deployment options

- **Single Node server.** Run `npm run build`, then `npm start`. Express serves `frontend/dist` when available.
- **Docker Compose.** Copy `backend/.env.example` to `backend/.env` and run `docker compose up --build` from the root. Open [localhost:8080](http://localhost:8080). Nginx proxies the API and streaming endpoints. Stop with `docker compose down`.
- **Vercel.** Keep the repository root as the project root. [vercel.json](../vercel.json) maps Express and Vite services to their current directories and routes requests by path. Keep provider credentials in server environment settings. Check `/health` and run a sample review after deployment.

## Operational limits

History is grouped by IP address. Shared networks can have the same address, and IP identification is unsuitable for account isolation. Access to history and shared links needs an authentication and authorisation policy for multi-user use. Filesystem-backed data can disappear when a container is replaced or a serverless instance is recycled. Use durable storage before promising persistent links.

The code runner executes submitted programs on the backend. Do not expose it to untrusted users without a separate isolated execution service and resource limits. Treat generated code and suggestions as untrusted until reviewed and tested. Do not paste proprietary code, credentials or customer data into a public demo.
