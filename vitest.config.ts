import { defineConfig } from 'vitest/config'
import path from 'path'

// Vitest configuration for the monorepo.
// This is the root test config — individual packages can run tests via
// `pnpm run test --filter=<package-name>`.
export default defineConfig({
  test: {
    // Use jsdom to simulate a browser environment (DOM APIs, window, document).
    // Required for testing React components and DOM-manipulating code.
    environment: 'jsdom',
    // Setup file runs before each test file — used for React Testing Library cleanup.
    setupFiles: ['./vitest.setup.ts'],
    // Don't look for tests in build output or dependencies.
    exclude: ['**/dist/**', '**/node_modules/**'],
  },
  resolve: {
    alias: {
      // Map workspace package imports to their source files so tests
      // run against source TypeScript, not compiled output.
      '@extension-starter/shared': path.resolve(__dirname, 'packages/shared/src/index.ts'),
    },
  },
})
