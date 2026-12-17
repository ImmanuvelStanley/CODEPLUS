<div align="center">
  <img src="frontend/public/mark.svg" width="68" alt="" />
  <h1>CodePlus</h1>
  <p>Review code, compare suggestions and inspect changes before applying them.</p>
  <a href="https://github.com/ImmanuvelStanley/CODEPLUS/actions/workflows/checks.yml"><img alt="Build and tests" src="https://github.com/ImmanuvelStanley/CODEPLUS/actions/workflows/checks.yml/badge.svg?branch=main"></a>
  <img alt="Node.js 22" src="https://img.shields.io/badge/Node.js-22-19644e">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-5d43da">
  <p><a href="https://codeplus-two.vercel.app/"><strong>Open CodePlus ↗</strong></a> · <a href="#review-a-snippet">Try an example</a> · <a href="#quick-start">Quick start</a> · <a href="#review-a-file">CLI</a> · <a href="#architecture">Architecture</a> · <a href="docs/deployment.md">Deployment</a></p>
</div>

## Review a snippet

1. Open [CodePlus](https://codeplus-two.vercel.app/) and select **Examples → Duplicate transactions**. The editor loads a Python example and selects **Performance**. You can also paste code or use **Import from GitHub** with a public file or repository link.
2. Check the language and choose a review focus. The illustration and hint change with your selection.
3. Select **Review code** or press **Ctrl+Enter** in the editor (**⌘+Enter** on macOS). For the transactions example, look for repeated work in the nested loops.
4. Read the findings and inspect the diff before applying a change. Use the up arrow next to **Export** to return to the editor.

| Review focus | What to look for |
| --- | --- |
| General | Logic errors, readability and potential bugs |
| Security | Input handling and data protection |
| Performance | Slow operations and unnecessary memory use |
| Clean code | Naming, structure and repeated code |
| Docs | Missing instructions and unclear examples |
| Unit tests | Common inputs, boundaries and edge cases |

### Workspace controls

- **Expand editor** gives the code more room. Press **Esc** in the editor to collapse it.
- **Compare models** lets you inspect responses side by side. **History** reopens earlier reviews.
- **Export** offers Markdown, unified diffs, clipboard actions and a sharing dialog.
- CodePlus follows your device’s reduced-motion preference.

Treat scores and complexity estimates as suggestions and verify changes with tests.

## Architecture

The React workspace sends code to Express. The CLI calls the same review engine directly unless you pass `--api-url`. If no model is available, the engine runs a rule-based review labelled **Local checks**.

[![CodePlus architecture showing the web and CLI paths to the review engine, GitHub imports, review storage, AI providers and local checks.](docs/codeplus-architecture.svg)](docs/codeplus-architecture.svg)

[Follow a review request](docs/architecture.md#browser-review-flow) · [Explore the API](docs/architecture.md#api-overview) · [Deployment options](docs/deployment.md#deployment-options)

## Quick start

Install Git and Node.js 22.12 or newer. From a terminal in VS Code, run the following commands.

```sh
git clone https://github.com/ImmanuvelStanley/CODEPLUS.git
cd CODEPLUS
npm run setup
npm run dev
```

Open [localhost:5173](http://localhost:5173). Vite forwards API requests to Express on port 3000. Check [the health endpoint](http://localhost:3000/health) if the editor loads but reviews fail.

**Optional provider setup** — Copy [backend/.env.example](backend/.env.example) to `backend/.env`, fill in the relevant server credentials and restart the backend. Select the corresponding model in **Settings**. Model availability depends on the provider and account. An Ollama server must be reachable from the backend.

> **Before using real code**
> The server may send submitted content to configured providers. Reviews can be saved in browser and server history. Anyone with a generated share link may see the source and results. Use non-sensitive examples and read the [deployment notes](docs/deployment.md) before exposing a server.

## Review a file

```sh
node cli.js --help
node cli.js review backend/server.js --mode clean-code
node cli.js review backend/server.js --format markdown --output .codeplus-reports/review.md
```

Pass `--format json` for scripts or `--fail-on-critical` to set a failing exit status for high or critical findings. The CLI can also read standard input using `-` in place of the filename.

## Repository guide

| Directory | Responsibility |
| --- | --- |
| [frontend/src/features](frontend/src/features) | Workspace, repository import, reviews, diff, model comparison and NOVA assistant |
| [frontend/src/hooks](frontend/src/hooks) | Editor state, cancellation, history and review orchestration |
| [ReviewArt.jsx](frontend/src/features/workspace/ReviewArt.jsx) | Layered illustration for the selected focus, active review and completed result |
| [studio.css](frontend/src/styles/studio.css) and [motion.css](frontend/src/styles/motion.css) | Responsive workspace, editor and report styling, animations and reduced-motion rules |
| [backend/src](backend/src) | Express configuration, routes, controllers, middleware and storage |
| [backend/src/services/ai](backend/src/services/ai) | Provider adapters, prompts, parsing, metrics, formatting, review cache and fallback |
| [cli.js](cli.js) | Terminal entry point |
| [scripts](scripts) and [.github/workflows](.github/workflows) | Browser tests and continuous integration |

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run setup` | Install dependencies from the three lockfiles |
| `npm run dev:frontend` or `npm run dev:backend` | Start one service |
| `npm test` | Run Jest and Vitest once |
| `npm run check` | Run both test suites and build the frontend |
| `npm run build` then `npm start` | Serve the compiled app and API at [localhost:3000](http://localhost:3000) |
| `npm run test:browser` | Run the browser smoke test with Chrome after the build and Playwright setup |

The [Chrome smoke test](scripts/browser-smoke.mjs) checks the workspace at seven widths from 320 to 1440 pixels. It also exercises all six review modes, motion preferences, editor alignment, local reviews, history, export and comparison controls.

See [architecture and testing](docs/architecture.md) for the request flow and [deployment](docs/deployment.md) for Docker, Vercel and environment settings.

## Licence

MIT, as declared in the existing backend package.
