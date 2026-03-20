# Using This Template

This is a Chrome Extension starter template built with a monorepo architecture. Follow the steps below to create your own Chrome extension from this template.

## Quick Start

### 1. Create Your Project

```bash
# Clone or copy this template
git clone <this-repo-url> my-extension
cd my-extension

# Remove the template's git history and start fresh
rm -rf .git
git init
git add .
git commit -m "Initial commit from chrome-extension-starter"
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Start Development

```bash
pnpm run dev
```

### 4. Load in Chrome

1. Open `chrome://extensions/` in Chrome
2. Enable "Developer mode" (top right toggle)
3. Click "Load unpacked"
4. Select the `apps/extension/dist` directory
5. The extension should now appear in your extensions list

## Project Structure

```
├── apps/
│   └── extension/          # Chrome extension app
│       ├── src/
│       │   ├── popup/      # Extension popup UI (React)
│       │   ├── background/ # Service worker (background script)
│       │   └── content/    # Content script (injected into pages)
│       ├── public/         # Static assets (icons, manifest)
│       └── vite.config.ts  # Vite + CRXJS build configuration
├── packages/
│   └── shared/             # Shared utilities and types
├── turbo.json              # Turborepo configuration
├── pnpm-workspace.yaml     # pnpm workspace definition
└── package.json            # Root package.json
```

## Customization Checklist

After cloning, update these files for your project:

- [ ] `apps/extension/public/manifest.json` — Set your extension name, description, and permissions
- [ ] `apps/extension/public/icons/` — Replace with your own icons (16x16, 48x48, 128x128)
- [ ] `package.json` — Update the root package name and description
- [ ] `apps/extension/package.json` — Update the extension package name
- [ ] `README.md` — Replace with your project's documentation
- [ ] `LICENSE` — Update the copyright holder name

## Common Tasks

### Add a New Content Script

1. Create a new file in `apps/extension/src/content/`
2. Register it in `manifest.json` under `content_scripts`
3. Rebuild or let the dev server pick it up

### Add a New Permission

1. Edit `apps/extension/public/manifest.json`
2. Add the permission to the `permissions` or `host_permissions` array
3. Reload the extension in `chrome://extensions/`

### Build for Production

```bash
pnpm run build
```

The production build will be in `apps/extension/dist/`. You can zip this directory for Chrome Web Store submission.

### Add Shared Code

Place shared types, utilities, or constants in `packages/shared/`. Import them in the extension with:

```typescript
import { myUtil } from '@packages/shared';
```

## AI Agent Development

This template is optimized for AI-assisted development. Each file includes contextual comments to help AI coding agents understand the codebase structure. When prompting an AI agent:

- Reference specific directories (e.g., "modify the popup in `apps/extension/src/popup/`")
- Describe the Chrome API you want to use (e.g., "use `chrome.storage.local`")
- Mention the file type (e.g., "add a content script", "update the background service worker")

## Tech Stack

- **Monorepo**: Turborepo + pnpm workspaces
- **Build**: Vite + CRXJS
- **Language**: TypeScript
- **UI**: React (popup)
- **Target**: Chrome Manifest V3
