/**
 * CONTENT SCRIPT
 * ==============
 * Content scripts run inside web pages. They can read and modify the page DOM,
 * but they live in an isolated JavaScript environment (they cannot access the
 * page's JS variables or functions directly).
 *
 * KEY CONCEPTS FOR AI AGENTS:
 * - Runs in the context of web pages matched by manifest.json "content_scripts.matches"
 * - Has access to the full DOM (document.querySelector, etc.)
 * - CANNOT access page JavaScript (variables, functions) — isolated world
 * - CAN communicate with the background via chrome.runtime.sendMessage()
 * - CAN listen for messages from background via chrome.runtime.onMessage
 * - CAN use some chrome.* APIs (storage, runtime) but NOT all (no tabs, etc.)
 * - The "run_at" field in manifest controls when it executes:
 *     "document_start"  — before DOM is parsed (for early injection/cloaking)
 *     "document_end"    — after DOM is parsed but before images/subframes load
 *     "document_idle"   — after the page is fully loaded (default, safest)
 *
 * ISOLATION MODEL:
 *   Page JS World:    Cannot access (security boundary)
 *   Content Script:   YOUR CODE RUNS HERE (isolated world)
 *   Extension APIs:   chrome.runtime.*, chrome.storage.* available
 *   Background:       Reachable via chrome.runtime.sendMessage()
 *
 * COMMON MODIFICATIONS:
 * - Add MutationObserver to react to dynamic page changes (SPAs)
 * - Inject custom UI elements (floating buttons, sidebars, overlays)
 * - Modify or filter page content (hide elements, change text)
 * - Extract data from the page and send it to the background
 * - Add keyboard shortcuts specific to certain websites
 */

// =============================================================================
// MESSAGE TYPES (keep in sync with background/index.ts)
// =============================================================================
/**
 * AI AGENT TIP: These must match the message types defined in the background.
 * If you add a new type here, add the handler in background/index.ts too.
 */
const MESSAGE_TYPES = {
  GET_PAGE_INFO: 'GET_PAGE_INFO',
} as const

// =============================================================================
// CONTENT SCRIPT INITIALIZATION
// =============================================================================
/**
 * Main entry point. Wrapped in a function to keep the global scope clean
 * and allow early returns if the page doesn't need processing.
 *
 * AI AGENT TIP: Always check if your script should run on the current page.
 * Even though manifest.json "matches" filters pages, you may want additional
 * checks (e.g., skip if a specific element already exists, or skip iframes).
 */
function init() {
  // Skip running in iframes (common guard for content scripts)
  if (window !== window.top) {
    return
  }

  console.log('[Extension Starter] Content script loaded on:', window.location.href)

  // ---------------------------------------------------------------------------
  // Example 1: Communicate with background service worker
  // ---------------------------------------------------------------------------
  /**
   * PATTERN: Request data from the background at startup.
   *
   * Use this to get extension state, API keys, or configuration that the
   * content script needs to do its work.
   */
  chrome.runtime.sendMessage({ type: MESSAGE_TYPES.GET_PAGE_INFO })
    .then((response) => {
      if (response?.success) {
        console.log('[Extension Starter] Extension info:', {
          id: response.extensionId,
          version: response.version,
        })
      }
    })
    .catch((error) => {
      // This can happen if the background is restarting. It's usually safe to ignore.
      console.warn('[Extension Starter] Could not reach background:', error.message)
    })

  // ---------------------------------------------------------------------------
  // Example 2: DOM manipulation — add a small badge to the page
  // ---------------------------------------------------------------------------
  /**
   * PATTERN: Inject visible UI into the page.
   *
   * Content scripts can create and insert DOM elements into the host page.
   * Always use unique class names or data attributes to avoid CSS conflicts
   * with the host page. Prefix with your extension name.
   *
   * AI AGENT TIP: For complex injected UI (React components, etc.), create
   * a shadow DOM root to fully isolate your styles from the page:
   *
   *   const host = document.createElement('div')
   *   const shadow = host.attachShadow({ mode: 'closed' })
   *   shadow.innerHTML = '<div>Isolated UI</div>'
   *   document.body.appendChild(host)
   */
  if (!document.body) return

  const badge = document.createElement('div')
  badge.setAttribute('data-extension-starter', 'badge')
  badge.textContent = 'Extension Active'
  Object.assign(badge.style, {
    position: 'fixed',
    bottom: '12px',
    right: '12px',
    padding: '6px 12px',
    background: '#4285f4',
    color: 'white',
    borderRadius: '6px',
    fontSize: '12px',
    fontFamily: 'system-ui, sans-serif',
    zIndex: '999999',
    opacity: '0.9',
    pointerEvents: 'none',
    transition: 'opacity 0.3s',
  } satisfies Partial<CSSStyleDeclaration>)
  document.body.appendChild(badge)

  // Auto-hide the badge after 3 seconds
  setTimeout(() => {
    badge.style.opacity = '0'
    setTimeout(() => badge.remove(), 300)
  }, 3000)

  // ---------------------------------------------------------------------------
  // Example 3: MutationObserver — react to dynamic page changes
  // ---------------------------------------------------------------------------
  /**
   * PATTERN: Watch for DOM changes on SPAs (Single Page Applications).
   *
   * Many modern websites (YouTube, Twitter, etc.) load content dynamically
   * without full page reloads. MutationObserver lets you detect when new
   * elements appear so you can process them.
   *
   * AI AGENT TIP: MutationObserver is the most important tool for content
   * scripts on dynamic sites. Key configuration options:
   *   - childList: true    — detect added/removed elements
   *   - subtree: true      — observe the entire DOM tree, not just direct children
   *   - attributes: true   — detect attribute changes (e.g., class changes)
   *
   * PERFORMANCE WARNING: Observing the entire document body with subtree: true
   * generates many mutations. Always filter early in the callback and debounce
   * expensive operations.
   */
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        // Only process element nodes (skip text nodes, comments, etc.)
        if (node.nodeType !== Node.ELEMENT_NODE) continue

        // Example: Log when new <a> tags are added to the page
        const element = node as Element
        if (element.tagName === 'A') {
          // In a real extension, you would process these links
          // (e.g., check against a blocklist, add annotations, etc.)
        }
      }
    }
  })

  // Start observing — uncomment the line below to activate
  void observer
  // observer.observe(document.body, { childList: true, subtree: true })

  // ---------------------------------------------------------------------------
  // Example 4: Listen for messages FROM the background/popup
  // ---------------------------------------------------------------------------
  /**
   * PATTERN: Background or popup sends commands to the content script.
   *
   * Use chrome.tabs.sendMessage(tabId, message) from the background to send
   * a message to a specific tab's content script.
   *
   * AI AGENT TIP: Common use cases for background-to-content messaging:
   * - "Scan the page for X" (background asks content to read DOM)
   * - "Highlight element Y" (popup asks content to modify DOM)
   * - "Toggle feature on/off" (popup tells content to change behavior)
   */
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    switch (message.type) {
      case 'PING': {
        // Simple health check — background can verify content script is running
        sendResponse({ success: true, url: window.location.href })
        return true
      }

      case 'GET_PAGE_TITLE': {
        // Example: background requests page data from content script
        sendResponse({ success: true, title: document.title })
        return true
      }

      default:
        return false
    }
  })
}

// Run the content script
init()

export {}
