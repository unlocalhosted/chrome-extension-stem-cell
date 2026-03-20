import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { crx } from '@crxjs/vite-plugin'
import manifest from './src/manifest.json'

// Vite configuration for the Chrome extension.
// The @crxjs/vite-plugin reads manifest.json and automatically discovers
// entry points (popup, background, content scripts), handles HMR in dev,
// and produces a valid extension in dist/.
export default defineConfig({
  plugins: [
    // React Fast Refresh for the popup UI during development.
    react(),
    // CRXJS plugin: reads manifest.json, bundles entry points, generates
    // the output manifest in dist/. This is the core of the build system.
    crx({ manifest }),
  ],
  build: {
    // Output directory — load this folder as an unpacked extension in Chrome.
    outDir: 'dist',
    rollupOptions: {
      output: {
        // Naming patterns for generated chunks and assets.
        // The [hash] ensures cache-busting on content changes.
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  resolve: {
    alias: {
      // Allows importing from '@/components/...' instead of '../../src/components/...'
      '@': '/src',
    },
  },
})
