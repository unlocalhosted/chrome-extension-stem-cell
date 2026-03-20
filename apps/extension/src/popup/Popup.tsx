/**
 * POPUP COMPONENT - Main Extension UI
 * ====================================
 * A minimal React popup that demonstrates the core patterns every Chrome
 * extension popup needs:
 *
 * 1. Reading/writing to chrome.storage (persistent state across popup opens)
 * 2. Sending messages to the background service worker
 * 3. Displaying extension state with React hooks
 *
 * KEY CONCEPTS FOR AI AGENTS:
 * - The popup unmounts every time it closes. Use chrome.storage for persistence.
 * - Use chrome.runtime.sendMessage() to communicate with the background worker.
 * - The popup has full access to chrome.* APIs (within declared permissions).
 * - Keep the popup lightweight — it should open instantly.
 *
 * ARCHITECTURE PATTERN:
 *   Popup (UI) --sendMessage--> Background (logic) --storage--> Persistent State
 *   Popup (UI) <--storage.get-- chrome.storage (read on mount)
 *
 * COMMON MODIFICATIONS:
 * - Add tabs/navigation for multi-page popups
 * - Add settings forms that save to chrome.storage
 * - Display data fetched by the background worker
 * - Add chrome.storage.onChanged listener for real-time state sync
 */

import { useEffect, useState } from 'react'

/**
 * Message types used for communication between extension contexts.
 * Define these as constants to avoid typos and enable easy refactoring.
 *
 * AI AGENT TIP: When adding new features, define a new message type here
 * and add a corresponding handler in background/index.ts.
 */
const MESSAGE_TYPES = {
  GET_STATUS: 'GET_STATUS',
  INCREMENT_COUNTER: 'INCREMENT_COUNTER',
} as const

export function Popup() {
  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  // Local React state for immediate UI updates.
  // The "source of truth" lives in chrome.storage, managed by the background.
  const [count, setCount] = useState(0)
  const [status, setStatus] = useState('Loading...')
  const [lastError, setLastError] = useState<string | null>(null)

  // ---------------------------------------------------------------------------
  // Load initial state from background on mount
  // ---------------------------------------------------------------------------
  useEffect(() => {
    /**
     * PATTERN: Request current state from the background service worker.
     *
     * Why not read chrome.storage directly? You can! But routing through the
     * background centralizes state logic and lets the background do validation
     * or transformation before returning data. Both patterns are valid:
     *
     *   Direct:  chrome.storage.local.get(['count'], (result) => { ... })
     *   Via msg:  chrome.runtime.sendMessage({ type: 'GET_STATUS' })
     *
     * This example uses messaging to demonstrate the communication pattern.
     */
    chrome.runtime.sendMessage({ type: MESSAGE_TYPES.GET_STATUS })
      .then((response) => {
        if (response?.success) {
          setCount(response.count)
          setStatus('Connected')
        } else {
          setStatus('Error: unexpected response')
        }
      })
      .catch((error) => {
        // Common error: background service worker is not running yet.
        // This happens during development when the extension reloads.
        console.error('Failed to get status from background:', error)
        setStatus('Disconnected')
        setLastError(error.message)
      })
  }, [])

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const handleIncrement = async () => {
    try {
      /**
       * PATTERN: Send an action to the background and update UI with the result.
       *
       * The background handles the storage write and returns the new state.
       * This keeps the popup stateless — it just reflects what the background says.
       */
      const response = await chrome.runtime.sendMessage({
        type: MESSAGE_TYPES.INCREMENT_COUNTER,
      })

      if (response?.success) {
        setCount(response.count)
        setLastError(null)
      }
    } catch (error) {
      console.error('Failed to increment counter:', error)
      setLastError(error instanceof Error ? error.message : 'Unknown error')
    }
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div style={{
      padding: 20,
      minWidth: 320,
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      <h1 style={{ margin: '0 0 4px 0', fontSize: 18 }}>
        Extension Starter
      </h1>
      <p style={{ margin: '0 0 16px 0', fontSize: 12, color: '#888' }}>
        Status: {status}
      </p>

      {/* Counter example — demonstrates storage + messaging */}
      <div style={{
        padding: 16,
        background: '#f5f5f5',
        borderRadius: 8,
        textAlign: 'center',
      }}>
        <p style={{ margin: '0 0 12px 0', fontSize: 32, fontWeight: 700 }}>
          {count}
        </p>
        <button
          onClick={handleIncrement}
          style={{
            padding: '8px 24px',
            fontSize: 14,
            fontWeight: 600,
            background: '#4285f4',
            color: 'white',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
          }}
        >
          Increment
        </button>
        <p style={{ margin: '12px 0 0 0', fontSize: 11, color: '#999' }}>
          Count persists across popup opens via chrome.storage
        </p>
      </div>

      {/* Error display */}
      {lastError && (
        <p style={{
          marginTop: 12,
          padding: 8,
          background: '#fef2f2',
          color: '#dc2626',
          borderRadius: 4,
          fontSize: 12,
        }}>
          {lastError}
        </p>
      )}
    </div>
  )
}
