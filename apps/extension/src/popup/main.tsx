/**
 * POPUP - React Mount Point
 * =========================
 * This file initializes the React app inside the popup HTML.
 *
 * KEY CONCEPTS FOR AI AGENTS:
 * - This is a standard React 18 entry point using createRoot
 * - The popup is a short-lived UI: it mounts when opened, unmounts when closed
 * - All persistent state should be saved to chrome.storage (not React state alone)
 * - Import your root component here and render it into the #root div
 *
 * COMMON MODIFICATIONS:
 * - Add a global CSS import: import './styles.css'
 * - Wrap <Popup /> with context providers (e.g., ThemeProvider)
 * - Add error boundaries for production resilience
 */

import { createRoot } from 'react-dom/client'
import { Popup } from './Popup'

const container = document.getElementById('root')
if (container) {
  createRoot(container).render(<Popup />)
}
