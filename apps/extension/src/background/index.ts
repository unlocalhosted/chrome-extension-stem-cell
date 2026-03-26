/**
 * BACKGROUND SERVICE WORKER
 * =========================
 * The background script runs as a service worker — it's the "brain" of the
 * extension, handling events, managing state, and coordinating between the
 * popup UI and content scripts.
 *
 * KEY CONCEPTS FOR AI AGENTS:
 * - This is a Manifest V3 service worker (NOT a persistent background page).
 * - It can be terminated by Chrome when idle and restarted on demand.
 * - DO NOT rely on in-memory state — use chrome.storage for persistence.
 * - It cannot access the DOM. It has no `document` or `window.document`.
 * - It CAN use fetch(), chrome.* APIs, and Web APIs like crypto, URL, etc.
 * - All chrome event listeners MUST be registered at the top level (not inside
 *   async functions or conditionals) so they survive service worker restarts.
 *
 * COMMUNICATION PATTERNS:
 *   Popup/Content --> Background:  chrome.runtime.sendMessage()
 *   Background --> Content:        chrome.tabs.sendMessage(tabId, message)
 *   Background --> Popup:          Response via sendMessage callback/promise
 *   Any --> Any:                   chrome.storage.onChanged (reactive)
 *
 * COMMON MODIFICATIONS:
 * - Add new message handlers in the onMessage switch statement
 * - Add chrome.alarms for periodic tasks (e.g., data sync)
 * - Add chrome.webNavigation listeners for page load events
 * - Add chrome.tabs.onUpdated for tab change tracking
 * - Add context menu items with chrome.contextMenus
 */

// =============================================================================
// MESSAGE TYPES
// =============================================================================
/**
 * Central registry of all message types used across the extension.
 *
 * AI AGENT TIP: Keep message types in sync between popup, background, and
 * content scripts. When adding a new feature:
 *   1. Add the message type here
 *   2. Add the handler in the switch statement below
 *   3. Send the message from popup or content script
 *
 * Consider extracting this to a shared file (e.g., src/shared/messages.ts)
 * if the extension grows beyond a few message types.
 */
const MESSAGE_TYPES = {
  GET_STATUS: 'GET_STATUS',
  INCREMENT_COUNTER: 'INCREMENT_COUNTER',
  GET_PAGE_INFO: 'GET_PAGE_INFO',
} as const

// =============================================================================
// STORAGE KEYS
// =============================================================================
/**
 * Constants for chrome.storage keys. Using constants prevents typos and makes
 * it easy to find all storage usage with a code search.
 */
const STORAGE_KEYS = {
  COUNTER: 'counter',
  INSTALLED_AT: 'installedAt',
} as const

// =============================================================================
// LIFECYCLE EVENTS
// =============================================================================
/**
 * Fired when the extension is first installed, updated to a new version,
 * or Chrome is updated. Use this for one-time setup like:
 * - Setting default storage values
 * - Creating context menus
 * - Opening an onboarding tab
 *
 * AI AGENT TIP: This is the right place to initialize default settings.
 * Check `reason` to differentiate between install and update.
 */
chrome.runtime.onInstalled.addListener((details) => {
  console.log(`Extension ${details.reason}:`, details)

  if (details.reason === 'install') {
    // Set default values on first install
    chrome.storage.local.set({
      [STORAGE_KEYS.COUNTER]: 0,
      [STORAGE_KEYS.INSTALLED_AT]: Date.now(),
    })
    console.log('Default storage values initialized')
  }

  if (details.reason === 'update') {
    // Handle migration between versions if needed
    console.log(`Updated from ${details.previousVersion}`)
  }
})

// =============================================================================
// MESSAGE HANDLER
// =============================================================================
/**
 * Central message router. All messages from popup and content scripts arrive here.
 *
 * IMPORTANT PATTERN — Returning a Promise:
 * The message handler MUST return true (to keep the message channel open for
 * async responses) or return a Promise. With Manifest V3 and modern Chrome,
 * returning a Promise from the listener works natively.
 *
 * AI AGENT TIP: When adding a new feature, add a new case to this switch.
 * Each case should:
 *   1. Read any needed state from chrome.storage
 *   2. Perform the operation
 *   3. Return { success: true, ...data } or { success: false, error: string }
 */
chrome.runtime.onMessage.addListener(
  (
    message: { type: string; [key: string]: unknown },
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: unknown) => void,
  ) => {
    // Route based on message type
    switch (message.type) {
      // -----------------------------------------------------------------------
      // GET_STATUS — Return current extension state to the popup
      // -----------------------------------------------------------------------
      case MESSAGE_TYPES.GET_STATUS: {
        chrome.storage.local.get([STORAGE_KEYS.COUNTER]).then((result) => {
          sendResponse({
            success: true,
            count: result[STORAGE_KEYS.COUNTER] ?? 0,
          })
        }).catch((error) => {
          sendResponse({ success: false, error: error.message })
        })
        // Return true to indicate we will call sendResponse asynchronously
        return true
      }

      // -----------------------------------------------------------------------
      // INCREMENT_COUNTER — Modify storage and return new value
      // -----------------------------------------------------------------------
      case MESSAGE_TYPES.INCREMENT_COUNTER: {
        chrome.storage.local.get([STORAGE_KEYS.COUNTER]).then((result) => {
          const newCount = (result[STORAGE_KEYS.COUNTER] ?? 0) + 1
          return chrome.storage.local.set({ [STORAGE_KEYS.COUNTER]: newCount }).then(() => {
            sendResponse({ success: true, count: newCount })
          })
        }).catch((error) => {
          sendResponse({ success: false, error: error.message })
        })
        return true
      }

      // -----------------------------------------------------------------------
      // GET_PAGE_INFO — Example of responding to content script queries
      // -----------------------------------------------------------------------
      case MESSAGE_TYPES.GET_PAGE_INFO: {
        // Content scripts can request background-only information
        sendResponse({
          success: true,
          extensionId: chrome.runtime.id,
          version: chrome.runtime.getManifest().version,
        })
        return true
      }

      default: {
        console.warn('Unknown message type:', message.type)
        sendResponse({ success: false, error: `Unknown message type: ${message.type}` })
        return true
      }
    }
  },
)

// =============================================================================
// OPTIONAL: TAB EVENTS
// =============================================================================
/**
 * Example: Listen for tab updates. Uncomment to use.
 *
 * Common uses:
 * - Update the extension badge based on the current page
 * - Inject content scripts conditionally
 * - Track navigation for analytics
 *
 * chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
 *   if (changeInfo.status === 'complete' && tab.url) {
 *     console.log(`Tab ${tabId} loaded: ${tab.url}`)
 *     // Example: Update badge text for specific sites
 *     // chrome.action.setBadgeText({ text: 'ON', tabId })
 *   }
 * })
 */

// =============================================================================
// STARTUP LOG
// =============================================================================
/**
 * This runs each time the service worker starts (on install, update, or wake).
 * Useful for debugging but can be removed in production.
 */
console.log('Background service worker started')

export {}
