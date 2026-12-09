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
