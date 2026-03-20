# Development Guide

Technical reference for building on top of this Chrome extension starter template.

## Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [pnpm](https://pnpm.io/) v8+ (`npm install -g pnpm`)
- Chrome or Chromium-based browser

## Setup

```bash
pnpm install
pnpm run dev
```

Load the extension from `apps/extension/dist/` in `chrome://extensions/` (Developer mode enabled).

## Build System

### How CRXJS Works

The [@crxjs/vite-plugin](https://crxjs.dev/vite-plugin/) reads `manifest.json` and automatically:

1. Discovers entry points (popup HTML, background script, content scripts)
2. Bundles each entry point separately with the correct output format
3. Generates a valid `manifest.json` in the `dist/` folder
4. Handles HMR for the popup during development

The plugin is configured in `apps/extension/vite.config.ts`.

### Build Outputs

After `pnpm run build`, the `apps/extension/dist/` folder contains:

```
dist/
├── manifest.json          # Generated from src/manifest.json
├── src/
│   └── popup/
│       └── index.html     # Popup entry point
├── assets/
│   ├── popup-[hash].js    # Popup React bundle
│   ├── content-[hash].js  # Content script bundle
│   └── background.js      # Background service worker
└── icons/                 # Extension icons
```

### Turborepo Pipeline

Tasks are defined in `turbo.json`:

- `build` — Builds all packages in dependency order (`^build` means build dependencies first)
- `dev` — Starts development mode (uncached, persistent)
- `type-check` — Runs TypeScript compiler in check mode
- `test` — Runs Vitest

Turborepo caches build outputs, so unchanged packages are not rebuilt.

## Extension Entry Points

### Background Service Worker

**File:** `apps/extension/src/background/index.ts`

The background script runs as a [service worker](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers). Key characteristics:

- Runs independently of any web page or popup
- Can be terminated by Chrome when idle and restarted on events
- Has access to all `chrome.*` APIs
- Cannot access the DOM

Use it for:
- `chrome.runtime.onMessage` — Message handling from popup and content scripts
- `chrome.runtime.onInstalled` — First-install or update logic
- `chrome.storage` — Persistent state management
- `chrome.alarms` — Scheduled tasks
- `chrome.tabs` — Tab management

**Important:** Service workers can be killed at any time. Do not store state in variables; use `chrome.storage` instead.

### Content Script

**File:** `apps/extension/src/content/index.ts`

Content scripts are [injected into web pages](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts) matching the patterns in `manifest.json`. Key characteristics:

- Runs in an isolated JavaScript world (separate from page scripts)
- Has full DOM access to the host page
- Can use a subset of `chrome.*` APIs (`chrome.runtime`, `chrome.storage`, `chrome.i18n`)
- Cannot access `chrome.tabs` or `chrome.windows`

Common patterns:
- `MutationObserver` — Watch for DOM changes (e.g., new items in a feed)
- `document.querySelector()` — Read page content
- `chrome.runtime.sendMessage()` — Send data to the background worker

### Popup

**Files:** `apps/extension/src/popup/index.html`, `apps/extension/src/popup/main.tsx`

The popup is a standard React application rendered in a small browser window (default 300-400px wide). It is mounted fresh each time the user clicks the extension icon and destroyed when closed.

**Important:** Popup state is lost when the popup closes. Persist anything important to `chrome.storage`.

## Manifest V3 Reference

The `manifest.json` file declares the extension's capabilities. Key fields:

| Field | Purpose |
|-------|---------|
| `manifest_version` | Must be `3` for new extensions |
| `permissions` | Chrome APIs the extension can use |
| `host_permissions` | URL patterns the extension can access |
| `background.service_worker` | Background script entry point |
| `content_scripts` | Scripts injected into matching pages |
| `action` | Toolbar icon and popup configuration |
| `icons` | Extension icons at various sizes |

### Permissions vs Host Permissions

- **`permissions`**: API access (e.g., `"storage"`, `"tabs"`, `"alarms"`)
- **`host_permissions`**: URL access (e.g., `"*://*.example.com/*"`)

Request only what you need. Users see permissions during install.

## Adding a New Package

1. Create the package directory:
   ```bash
   mkdir -p packages/my-package/src
   ```

2. Create `packages/my-package/package.json`:
   ```json
   {
     "name": "@extension-starter/my-package",
     "version": "0.1.0",
     "private": true,
     "type": "module",
     "main": "src/index.ts",
     "types": "src/index.ts",
     "scripts": {
       "build": "tsc",
       "dev": "tsc --watch",
       "type-check": "tsc --noEmit"
     },
     "devDependencies": {
       "typescript": "^5.6.3"
     }
   }
   ```

3. Create `packages/my-package/tsconfig.json`:
   ```json
   {
     "extends": "../../tsconfig.json",
     "compilerOptions": { "outDir": "dist", "rootDir": "src" },
     "include": ["src"]
   }
   ```

4. Create `packages/my-package/src/index.ts` with your exports.

5. Add the workspace dependency to the consumer:
   ```json
   { "@extension-starter/my-package": "workspace:*" }
   ```

6. Add a path alias in the root `tsconfig.json`:
   ```json
   {
     "paths": {
       "@extension-starter/my-package": ["./packages/my-package/src/index.ts"]
     }
   }
   ```

7. Run `pnpm install` to link the workspace.

## Testing

Tests use [Vitest](https://vitest.dev/) with jsdom for DOM simulation.

```bash
# Run all tests
pnpm run test

# Run tests for a specific package
pnpm run test --filter=@extension-starter/extension

# Run in watch mode
pnpm exec vitest --config vitest.config.ts
```

The test config (`vitest.config.ts`) sets up:
- `jsdom` environment for DOM APIs
- Path aliases matching `tsconfig.json`
- Auto-cleanup of React Testing Library after each test

## Debugging

### Extension popup

1. Right-click the extension icon → **Inspect popup**
2. Use Chrome DevTools (Console, Network, Elements)

### Background service worker

1. Go to `chrome://extensions/`
2. Find your extension → Click **Service Worker** link
3. Use Chrome DevTools for the service worker context

### Content script

1. Open DevTools on the target page (F12)
2. Check **Console** → Filter by your extension's messages
3. Content script logs appear alongside page logs

### Common issues

| Symptom | Likely cause |
|---------|-------------|
| Popup is blank | Check `src/popup/index.html` references the correct script path |
| Content script not running | Check `matches` patterns in `manifest.json` |
| `chrome` is undefined | You're running code outside the extension context (e.g., in a test without mocks) |
| Changes not reflected | Rebuild and click the refresh icon on `chrome://extensions/` |
| Service worker inactive | Chrome killed it for being idle — this is normal, add event listeners to wake it |

## CI/CD

### GitHub Actions CI

The template includes a CI workflow at `.github/workflows/ci.yml` that:

1. Installs dependencies with pnpm
2. Builds the extension
3. Runs type checking

### Release Workflow

The release workflow at `.github/workflows/release.yml` triggers on version tags (`v*`) and:

1. Builds the extension
2. Packages it as a `.zip`
3. Creates a GitHub Release with the zip attached

To create a release:
```bash
git tag v0.1.0
git push origin v0.1.0
```

## Performance Tips

- **Minimize content script scope** — Use specific URL patterns in `manifest.json` instead of `<all_urls>`
- **Batch DOM reads** — Reading layout properties (e.g., `offsetHeight`) triggers reflow
- **Use `MutationObserver` sparingly** — Observe the narrowest possible subtree
- **Lazy-load popup dependencies** — The popup is created/destroyed on each open
- **Use `chrome.storage.local`** — Faster than `chrome.storage.sync` for large data
