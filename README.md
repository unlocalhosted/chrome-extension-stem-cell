# Chrome Extension Starter

A minimal, production-ready Chrome extension template built with **React**, **TypeScript**, **Vite**, and **Manifest V3**. Structured as a Turborepo monorepo for scalability.

## Use This Template

### Automated setup

1. Click **"Use this template"** on GitHub to create your own repository
2. Clone your new repo and run the setup script:

```bash
cd your-repo
./scripts/init.sh
```

The script will prompt you for your extension name, description, package scope, and author — then update all placeholder values across the project.

### Manual setup

If you prefer (or are on Windows), replace these values by hand:

- `apps/extension/src/manifest.json` — `name`, `description`, `default_title`
- `package.json` (root) — `name`
- `apps/extension/package.json` — `name`
- `packages/shared/package.json` — `name`
- `tsconfig.json` — path alias keys (`@extension-starter/shared`)
- `vitest.config.ts` — alias key
- `LICENSE` — copyright author
- `apps/extension/public/icons/` — replace with your own icons

## Quick Start

```bash
pnpm install

# Build the extension
pnpm run build

# Or start development mode (rebuilds on file changes)
pnpm run dev
```

Then load it in Chrome:

1. Open `chrome://extensions/`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `apps/extension/dist` folder

## Project Structure

```
chrome-extension-starter/
├── apps/
│   └── extension/              # The Chrome extension
│       ├── src/
│       │   ├── background/     # Service worker (runs in background)
│       │   │   └── index.ts
│       │   ├── content/        # Content script (injected into web pages)
│       │   │   └── index.ts
│       │   ├── popup/          # Popup UI (React app)
│       │   │   ├── index.html
│       │   │   └── main.tsx
│       │   └── manifest.json   # Extension manifest (permissions, scripts)
│       ├── vite.config.ts      # Vite + CRXJS build config
│       ├── tsconfig.json       # TypeScript config for the extension
│       └── package.json
├── packages/
│   └── shared/                 # Shared types, utils, schemas
│       └── src/
│           └── index.ts
├── turbo.json                  # Turborepo task config
├── tsconfig.json               # Root TypeScript config
├── package.json                # Root workspace config
└── vitest.config.ts            # Test configuration
```

## Architecture

This template uses three Chrome extension entry points, each with a distinct role:

### Popup (`src/popup/`)

The popup is a small React application that appears when the user clicks the extension icon. It communicates with the background service worker via `chrome.runtime.sendMessage()`.

**When to use:** Settings UI, status display, quick actions.

### Background Service Worker (`src/background/`)

A long-lived process that runs independently of any web page. It handles extension lifecycle events, manages state via `chrome.storage`, and coordinates between the popup and content scripts.

**When to use:** Event listeners, API calls, state management, message routing.

### Content Script (`src/content/`)

Injected into web pages that match the patterns in `manifest.json`. Has access to the page DOM but runs in an isolated JavaScript context. Communicates with the background worker via `chrome.runtime.sendMessage()`.

**When to use:** Reading/modifying page content, observing DOM changes, injecting UI.

### Communication Flow

```
┌─────────┐   chrome.runtime   ┌────────────┐   chrome.tabs   ┌─────────────┐
│  Popup   │ ←───────────────→ │ Background │ ←─────────────→ │  Content    │
│  (React) │   .sendMessage()  │  (Worker)  │  .sendMessage() │  (DOM)      │
└─────────┘                    └────────────┘                  └─────────────┘
                                     ↕
                              chrome.storage
                              (persistent state)
```

### Monorepo Structure

The project uses **Turborepo** to manage a pnpm workspace:

- `apps/extension` — The Chrome extension itself
- `packages/shared` — Shared types, utilities, and schemas (importable as `@extension-starter/shared`)

This structure lets you add more packages (e.g., a web dashboard, a shared UI library) without restructuring the project.

## Build System

The extension is built with [Vite](https://vitejs.dev/) and the [@crxjs/vite-plugin](https://crxjs.dev/vite-plugin/), which:

- Reads `manifest.json` directly as the build entry point
- Handles HMR for the popup during development
- Bundles background and content scripts correctly
- Outputs to `apps/extension/dist/` as a loadable Chrome extension

### Commands

| Command | Description |
|---------|-------------|
| `pnpm run dev` | Build in watch mode (rebuilds on changes) |
| `pnpm run build` | Production build |
| `pnpm run type-check` | TypeScript type checking |
| `pnpm run test` | Run tests with Vitest |
| `pnpm run clean` | Remove build artifacts and `node_modules` |

## Adding Features

### Add a new content script

1. Create `apps/extension/src/content/my-feature.ts`
2. Register it in `manifest.json` under `content_scripts`:
   ```json
   {
     "matches": ["*://*.example.com/*"],
     "js": ["src/content/my-feature.ts"],
     "run_at": "document_idle"
   }
   ```
3. Add the entry to `vite.config.ts` under `build.rollupOptions.input`

### Add a new permission

Add the permission string to the `permissions` array in `manifest.json`. Common ones:

- `"storage"` — Access `chrome.storage` API
- `"activeTab"` — Access the currently active tab
- `"tabs"` — Access tab URLs and metadata
- `"scripting"` — Programmatically inject scripts
- `"alarms"` — Schedule periodic tasks
- `"notifications"` — Show system notifications

### Add a shared package

1. Create `packages/my-package/` with a `package.json` and `src/index.ts`
2. Add a workspace dependency in the consumer's `package.json`:
   ```json
   { "@extension-starter/my-package": "workspace:*" }
   ```
3. Add a path alias in the root `tsconfig.json` for IDE resolution

### Add a message handler

In `src/background/index.ts`:
```typescript
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'MY_ACTION') {
    // Handle the message
    sendResponse({ success: true, data: 'result' })
  }
  return true // Required for async sendResponse
})
```

In `src/popup/main.tsx` or `src/content/index.ts`:
```typescript
const response = await chrome.runtime.sendMessage({ type: 'MY_ACTION', payload: {} })
```

## Common Patterns

### Persisting state with chrome.storage

```typescript
// Save
await chrome.storage.local.set({ myKey: 'myValue' })

// Load
const { myKey } = await chrome.storage.local.get('myKey')

// Listen for changes (works across all extension contexts)
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.myKey) {
    console.log('myKey changed:', changes.myKey.newValue)
  }
})
```

### Observing DOM changes in content scripts

```typescript
const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    for (const node of mutation.addedNodes) {
      if (node instanceof HTMLElement) {
        // Process new elements
      }
    }
  }
})

observer.observe(document.body, { childList: true, subtree: true })
```

### Injecting UI into web pages

```typescript
const container = document.createElement('div')
container.id = 'my-extension-root'
document.body.appendChild(container)

// Then mount React into the container
import { createRoot } from 'react-dom/client'
createRoot(container).render(<MyWidget />)
```

## AI Agent Prompting Guide

This section helps you describe changes to AI coding assistants effectively.

### Providing context

When asking an AI to modify this project, start with:

> This is a Chrome extension built with React + TypeScript + Vite + CRXJS, structured as a Turborepo monorepo. The extension has three entry points: a React popup (`apps/extension/src/popup/`), a background service worker (`apps/extension/src/background/index.ts`), and a content script (`apps/extension/src/content/index.ts`).

### Example prompts

**Adding a feature:**
> Add a content script that highlights all links on the current page in yellow. Register it in manifest.json for all URLs. Add a toggle button in the popup to enable/disable the highlighting via chrome.storage.

**Adding a new platform package:**
> Create a new package at `packages/platform-github/` that exports a `matchesHostname` function returning true for github.com URLs and a `extractMetadata` function that reads the repo name and description from the DOM. Wire it into the extension's platform registry.

**Modifying the popup:**
> Update the popup to show a list of recently visited tabs. Use `chrome.tabs.query()` in the background worker and send the results to the popup via `chrome.runtime.sendMessage()`. Display them as a simple list with the tab title and favicon.

**Adding storage:**
> Add persistent settings to the extension. Create a `Settings` type in `packages/shared/` with fields for `theme` (light/dark) and `enabled` (boolean). Save settings to `chrome.storage.local` from the popup. Read them in the content script on page load.

**Adding a build workflow:**
> Add a GitHub Actions CI workflow that runs on pull requests to `main`. It should install dependencies with pnpm, run `pnpm run build`, and run `pnpm run type-check`.

### Tips for effective prompts

1. **Name the files** — Don't say "the config file", say `apps/extension/vite.config.ts`
2. **Specify the entry point** — Say "in the background worker" or "in the content script", not "in the extension"
3. **Describe the communication** — If your feature spans popup + background + content, explain which part does what
4. **Reference the manifest** — Permissions and content script matching are defined in `src/manifest.json`
5. **Mention the monorepo** — Shared code goes in `packages/shared/`, extension code in `apps/extension/`

## Tech Stack

| Technology | Purpose |
|-----------|---------|
| [TypeScript](https://www.typescriptlang.org/) | Type-safe JavaScript |
| [React 18](https://react.dev/) | Popup UI framework |
| [Vite 5](https://vitejs.dev/) | Build tool and dev server |
| [@crxjs/vite-plugin](https://crxjs.dev/vite-plugin/) | Chrome extension Vite integration |
| [Turborepo](https://turbo.build/) | Monorepo build orchestration |
| [pnpm](https://pnpm.io/) | Package manager |
| [Vitest](https://vitest.dev/) | Test runner |
| [Manifest V3](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3) | Chrome extension platform |

## License

MIT
