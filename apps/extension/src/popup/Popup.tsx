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
  const [status, setStatus] = useState<'loading' | 'connected' | 'error'>('loading')
  const [lastError, setLastError] = useState<string | null>(null)
  const [isIncrementing, setIsIncrementing] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [isActive, setIsActive] = useState(false)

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
        if (response?.success && typeof response.count === 'number') {
          setCount(response.count)
          setStatus('connected')
        } else {
          setStatus('error')
        }
      })
      .catch((error) => {
        // Common error: background service worker is not running yet.
        // This happens during development when the extension reloads.
        console.error('Failed to get status from background:', error)
        setStatus('error')
        setLastError('Could not reach the background service. Try reloading the extension.')
      })
  }, [])

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  const handleIncrement = async () => {
    if (isIncrementing) return
    setIsIncrementing(true)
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

      if (response?.success && typeof response.count === 'number') {
        setCount(response.count)
        setLastError(null)
      }
    } catch (error) {
      console.error('Failed to increment counter:', error)
      setLastError('Something went wrong. Try closing and reopening the popup.')
    } finally {
      setIsIncrementing(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Derived
  // ---------------------------------------------------------------------------
  const statusColor = {
    loading: '#92400e',
    connected: '#15803d',
    error: '#b91c1c',
  }[status]

  const statusLabel = {
    loading: 'Connecting\u2026',
    connected: 'Ready',
    error: 'Not responding',
  }[status]

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div style={{
      padding: 20,
      minWidth: 320,
      fontFamily: 'system-ui, -apple-system, sans-serif',
      color: '#1a1a1a',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
      }}>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
          Extension Starter
        </h1>
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 12,
          color: statusColor,
          fontWeight: 500,
        }}>
          <span style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: statusColor,
            flexShrink: 0,
          }} />
          {statusLabel}
        </span>
      </div>

      {/* Counter example — demonstrates storage + messaging */}
      <div style={{
        padding: 16,
        background: '#f4f5f7',
        borderRadius: 8,
        textAlign: 'center',
      }}>
        <p style={{
          margin: '0 0 12px 0',
          fontSize: 32,
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          color: '#1a1a1a',
        }}>
          {count}
        </p>
        <button
          onClick={handleIncrement}
          disabled={isIncrementing}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => { setIsHovered(false); setIsActive(false) }}
          onMouseDown={() => setIsActive(true)}
          onMouseUp={() => setIsActive(false)}
          style={{
            padding: '8px 24px',
            fontSize: 14,
            fontWeight: 600,
            background: isIncrementing ? '#93b4f4' : isActive ? '#1a65d6' : isHovered ? '#3174e0' : '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: 6,
            cursor: isIncrementing ? 'default' : 'pointer',
            transition: 'background-color 0.15s ease-out',
            outline: 'none',
            boxShadow: 'none',
          }}
          onFocus={(e) => {
            e.currentTarget.style.boxShadow = '0 0 0 2px #fff, 0 0 0 4px #3b82f6'
          }}
          onBlur={(e) => {
            e.currentTarget.style.boxShadow = 'none'
          }}
        >
          Add one
        </button>
        <p style={{ margin: '12px 0 0 0', fontSize: 11, color: '#646466' }}>
          This count is saved between sessions
        </p>
      </div>

      {/* Error display */}
      {lastError && (
        <p style={{
          marginTop: 12,
          padding: '8px 10px',
          background: '#fef2f2',
          color: '#b91c1c',
          borderRadius: 6,
          fontSize: 12,
          border: '1px solid #fecaca',
          lineHeight: 1.4,
        }}>
          {lastError}
        </p>
      )}
    </div>
  )
}
