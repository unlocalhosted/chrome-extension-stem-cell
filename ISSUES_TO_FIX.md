# Critical Issues to Fix

**Status (resolved):** Items below were addressed in the starter repo. `turbo.json` had no invalid `"//"` keys at fix time; `packages/shared` already used a normal `src/` layout; git was re-inited with one commit. Additional fixes applied: `pnpm-lock.yaml` synced for `packages/shared`, manifest icons added under `apps/extension/public/icons/`, shared `utils` barrel made a proper module, extension entry scripts marked as modules (`export {}`), and strict type-check cleanups (unused `React` imports, `MutationObserver` reference).

---

## 1. Fix turbo.json - Remove Invalid Comment Keys

**Problem:** `turbo.json` contains `//` comment keys which are invalid JSON syntax.

**Location:** `/Users/v0s06lr/sideproject/chrome-extension-starter/turbo.json`

**Current Invalid Lines:**
```json
{
  "$schema": "https://turbo.build/schema.json",
  "//": "Global settings for all tasks",
  "globalDependencies": ["**/.env.*local"],
  "//tasks": "Pipeline configuration",
  "tasks": {
    "build": {
      "//": "Build task runs tsc for compilation",
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "dev": {
      "//": "Development task with watch mode",
      "cache": false,
      "persistent": true
    },
    "lint": {
      "//": "Linting task",
      "dependsOn": ["^lint"]
    },
    "type-check": {
      "//": "Type checking without emit",
      "dependsOn": ["^type-check"]
    }
  }
}
```

**Fix:** Remove ALL lines containing `"//":` keys. The `$schema` provides intellisense, no other comments needed in JSON.

**Corrected Version:**
```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["**/.env.*local"],
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "dependsOn": ["^lint"]
    },
    "type-check": {
      "dependsOn": ["^type-check"]
    }
  }
}
```

---

## 2. Fix packages/shared - Broken Directory Structure

**Problem:** Directory was created with literal curly braces: `packages/shared/{src/{types},utils}}/`

**Location:** `/Users/v0s06lr/sideproject/chrome-extension-starter/packages/shared/`

**Current Broken Structure:**
```
packages/shared/
└── {src/
    └── {types},utils}}/
```

**Fix Steps:**

1. **Delete broken structure:**
   ```bash
   rm -rf /Users/v0s06lr/sideproject/chrome-extension-starter/packages/shared
   ```

2. **Create proper directories:**
   ```bash
   mkdir -p /Users/v0s06lr/sideproject/chrome-extension-starter/packages/shared/src/types
   mkdir -p /Users/v0s06lr/sideproject/chrome-extension-starter/packages/shared/src/utils
   ```

3. **Create package.json:**
   ```bash
   cat > /Users/v0s06lr/sideproject/chrome-extension-starter/packages/shared/package.json << 'EOF'
{
  "name": "@extension-starter/shared",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/index.ts",
    "./types": "./src/types/index.ts",
    "./utils": "./src/utils/index.ts"
  },
  "scripts": {
    "type-check": "tsc --noEmit"
  },
  "devDependencies": {
    "typescript": "^5.6.3"
  }
}
EOF
   ```

4. **Create index.ts files:**
   ```bash
   echo "export * from './types/index.js';" > /Users/v0s06lr/sideproject/chrome-extension-starter/packages/shared/src/index.ts
   echo "export * from './utils/index.js';" >> /Users/v0s06lr/sideproject/chrome-extension-starter/packages/shared/src/index.ts

   touch /Users/v0s06lr/sideproject/chrome-extension-starter/packages/shared/src/types/index.ts
   touch /Users/v0s06lr/sideproject/chrome-extension-starter/packages/shared/src/utils/index.ts
   ```

5. **Create tsconfig.json:**
   ```bash
   cat > /Users/v0s06lr/sideproject/chrome-extension-starter/packages/shared/tsconfig.json << 'EOF'
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "composite": true,
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"]
}
EOF
   ```

---

## 3. Fix Git History - Clean Initial Commit

**Problem:** Current initial commit contains original cogshield codebase instead of clean starter template.

**Current History:**
```
3ca61ff Merge pull request #3 from unlocalhosted/fix-slow-feed-performance
d685e89 fix: Mercury connection test uses generateText instead of generateObject
426627e Merge pull request #2 from unlocalhosted/fix-slow-feed-performance
0e390a3 perf: parallel LLM chunking, fix Mercury provider, telemetry and UI fixes
db1904f Merge pull request #1 from unlocalhosted/fix-slow-feed-performance
```

**Fix Steps:**

1. **Delete git directory:**
   ```bash
   cd /Users/v0s06lr/sideproject/chrome-extension-starter
   rm -rf .git
   ```

2. **Re-initialize:**
   ```bash
   git init
   ```

3. **Stage all starter template files:**
   ```bash
   git add .
   ```

4. **Create clean initial commit:**
   ```bash
   git commit -m "Initial commit: Chrome Extension Starter Template"
   ```

---

## Verification Commands

After fixing all three issues, run:

```bash
cd /Users/v0s06lr/sideproject/chrome-extension-starter

# 1. Verify build succeeds
pnpm run build

# 2. Verify git history
git log --oneline
# Should show: ONE commit with message "Initial commit: Chrome Extension Starter Template"

# 3. Verify working tree is clean
git status
# Should show: "nothing to commit, working tree clean"
```

---

## Summary

All three issues are in: `/Users/v0s06lr/sideproject/chrome-extension-starter/`

1. **turbo.json** - Remove 5 lines with `"//"` comment keys
2. **packages/shared** - Delete broken dir, create proper structure with package.json and index files
3. **git history** - Delete .git, reinit, one clean commit

Total time estimate: **5 minutes** to fix manually.
