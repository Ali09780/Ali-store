import { getAccessToken, getRefreshToken, setAccessToken } from './auth'

// Base URL of the Django API. Override with VITE_API_URL in a .env file if needed.
export const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'

/**
 * POST JSON to the API.
 * Resolves with the response data, or throws an error whose `fields`
 * holds Django REST Framework's validation errors ({ field: [messages] }).
 */
export async function postJSON(path, body) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    const error = new Error('Cannot reach the server. Is the Django backend running?')
    error.fields = {}
    throw error
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.detail || 'Something went wrong. Please try again.')
    error.fields = data
    throw error
  }
  return data
}

/**
 * GET JSON from a public API endpoint (no login token is sent, so an
 * expired token can never block browsing).
 */
export async function getJSON(path) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`)
  } catch {
    throw new Error('Cannot reach the server. Is the Django backend running?')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.detail || data.error || 'Something went wrong. Please try again.')
    error.status = response.status
    throw error
  }
  return data
}

// One place to change how prices are shown across the app.
export function formatPrice(value) {
  return `$${Number(value).toFixed(2)}`
}

// Django may return "/media/x.png" or a full URL; always give the browser a full URL.
export function mediaUrl(path) {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  return new URL(path, API_URL).href
}

// ------------------------------------------------------------------ Logged-in requests

const NETWORK_ERROR = 'Cannot reach the server. Is the Django backend running?'

// Only one refresh at a time, even if several requests get a 401 together.
let refreshPromise = null

/** Swap the refresh token for a new access token. Resolves to the token, or null if the session is over. */
function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refresh = getRefreshToken()
      if (!refresh) return null
      const response = await fetch(`${API_URL}/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      })
      if (!response.ok) return null
      const data = await response.json()
      setAccessToken(data.access)
      return data.access
    })().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

function sessionExpiredError() {
  const error = new Error('Your session has expired. Please log in again.')
  error.sessionExpired = true
  return error
}

/**
 * Call an endpoint that needs login. Sends the access token, renews it once
 * if it has expired, and throws an error with `sessionExpired: true` when
 * the user must log in again.
 */
export async function authRequest(method, path, body) {
  const send = (token) =>
    fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })

  let response
  try {
    response = await send(getAccessToken())
    if (response.status === 401) {
      const newToken = await refreshAccessToken()
      if (!newToken) throw sessionExpiredError()
      response = await send(newToken)
      if (response.status === 401) throw sessionExpiredError()
    }
  } catch (err) {
    if (err.sessionExpired) throw err
    throw new Error(NETWORK_ERROR)
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.error || data.detail || 'Something went wrong. Please try again.')
    error.status = response.status
    error.fields = data
    throw error
  }
  return data
}
