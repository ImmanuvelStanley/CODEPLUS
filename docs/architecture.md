# Architecture and testing

![CodePlus system architecture. The web workspace calls Express, while the CLI can also invoke the review engine directly.](codeplus-architecture.svg)

[Open the full-size diagram](codeplus-architecture.svg)

## Browser review flow

When you select **Review code**, the workspace first checks its in-memory cache. On a miss, it requests a stream of server-sent events (SSE). The diagram follows a request that also misses the server cache.

```mermaid
sequenceDiagram
    participant UI as React workspace
    participant API as Express API
    participant Engine as Review engine
    participant Model as AI provider
    UI->>API: POST /ai/stream-review
    API->>Engine: Pass validated code, language and focus
    alt A provider returns a usable review
        Engine->>Model: Send the review prompt
        Model-->>Engine: Stream generated text
        Engine-->>UI: Stream tokens over the open HTTP response
        Engine->>Engine: Parse the findings
    else No provider returns a usable review
        Engine->>Engine: Run local checks
    end
    Engine-->>UI: Send the final review and close the stream
    UI->>UI: Display and cache the result
    UI->>API: POST /ai/history
```

If the stream ends without a final result, the [API client](../frontend/src/api/client.js) can retry through `POST /ai/get-review` for a JSON response. The [CLI](../cli.js) uses that endpoint when given `--api-url`. Otherwise it calls `getCodeReview` in the CLI process.

The workspace keeps a browser copy of review history. The server stores [history](../backend/src/services/history.services.js) and [shared reviews](../backend/src/services/storage.services.js) in separate JSON files. Sharing requires a separate request. See [storage limits](deployment.md#operational-limits) before relying on these files across deployments.

## From source to report

The React entry point mounts [App.jsx](../frontend/src/App.jsx). The app composes the workspace and loads the result view, repository browser, history, settings and comparison tools on demand.

| Boundary | Responsibilities |
| --- | --- |
| [Workspace](../frontend/src/hooks/useWorkspace.js) | Owns the editor buffer, file, selected language, review focus and model selection. Coordinates restoring previous code and cancelling stale work. |
| [Review lifecycle](../frontend/src/hooks/useCodeReview.js) | Manages streaming callbacks, a bounded in-memory result cache and review history. |
| [API client](../frontend/src/api/client.js) | Sends JSON, reads server-sent events and falls back to the standard endpoint when streaming is unavailable. |
| [HTTP routes](../backend/src/routes/ai.routes.js) | Bind requests to validation, rate limiting and controllers. |
| [Review service](../backend/src/services/ai.services.js) | Provides a stable interface to the HTTP controllers, comparison service and CLI. |
| [AI modules](../backend/src/services/ai) | Select a provider, build prompts, parse responses, estimate metrics and run local checks when needed. |

## API overview

| Request | Role |
| --- | --- |
| `GET /health`, `GET /api/meta` | Service status and supported options |
| `POST /ai/get-review`, `POST /ai/stream-review` | Standard JSON and streaming reviews |
| `POST /ai/compare-reviews` | Collect responses for selected model configurations |
| `POST /ai/ask-assistant`, `POST /ai/ask-assistant/stream` | Follow-up questions with review context |
| `POST /ai/github-import` | Load public GitHub content |
| `GET /ai/history`, `POST /ai/history` | Read and save review history |
| `DELETE /ai/history/:id`, `DELETE /ai/history` | Delete one entry or clear a history |
| `POST /ai/share`, `GET /ai/share/:id` | Create and read a shared review |
| `POST /ai/execute-code` | Run supported examples on the server. See [deployment limitations](deployment.md). |

A basic review request uses the following body.

```json
{
  "code": "def double(x):\n    return x * 2",
  "language": "python",
  "reviewMode": "general"
}
```

## Verification

Use `npm run setup` once, then run `npm run check` from the repository root. The backend suite uses Supertest and Jest. The frontend suite uses Vitest and React server rendering. The built app is served from Express for browser testing.

To run browser checks locally, install Google Chrome and run these commands in an isolated development checkout. The test starts a local server on port 3517 and creates a sample history entry.

```sh
npm run build
npm install --no-save --package-lock=false playwright-core@1.56.1
npm run test:browser
```

The smoke test exercises the actual production bundle, including the clipboard, source restoration, examples, a local review, export menu, history and the model picker. It checks horizontal overflow at 360, 768, 1024 and 1440 pixels. Live provider responses and external repository availability depend on credentials, network access and service limits.

The checks workflow runs the test suites, build, CLI and browser smoke test. A separate review workflow scans changed source files with the CLI and saves a report for seven days. Pushes use local rules. Pull requests and manual runs can use the repository's optional Groq secret. Findings are advisory. A failed CLI invocation fails the job.

Model comparisons use the selected providers directly. If a model is unavailable, its local check is labelled and excluded from the agreement calculation. At least two provider responses are required to show an agreement score.
