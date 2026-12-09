import { useState } from 'react'
import { Link } from 'react-router-dom'
import { postJSON } from '../api'
import './Auth.css'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [sent, setSent] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email.trim()) return setError('Email is required.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.')

    setLoading(true)
    setFormError('')
    try {
      const data = await postJSON('/token/reset/', { email: email.trim() })
      setSent(data.message)
    } catch (err) {
      const messages = err.fields?.email
      if (messages) setError(Array.isArray(messages) ? messages.join(' ') : String(messages))
      else setFormError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="auth-logo" aria-hidden="true">A</span>
          <span>Ali Store</span>
        </div>

        <h1 className="auth-title">Forgot your password?</h1>
        <p className="auth-subtitle">
          Enter the email you signed up with and we&apos;ll send you a link to reset it.
        </p>

        {sent ? (
          <>
            <div className="auth-alert auth-alert--success" role="status">{sent}</div>
            <p className="auth-hint">
              Didn&apos;t get it? Check your spam folder, or{' '}
              <button type="button" className="auth-link-button" onClick={() => setSent('')}>
                try again
              </button>.
            </p>
          </>
        ) : (
          <>
            {formError && <div className="auth-alert auth-alert--error" role="alert">{formError}</div>}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              <div className="auth-field">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); setFormError('') }}
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={error ? 'has-error' : ''}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'email-error' : undefined}
                />
                {error && <span className="auth-error" id="email-error">{error}</span>}
              </div>

              <button type="submit" className="auth-button" disabled={loading}>
                {loading ? 'Sending…' : 'Send reset link'}
              </button>
            </form>
          </>
        )}

        <p className="auth-footer">
          Remembered it? <Link to="/login">Back to log in</Link>
        </p>
      </div>
    </main>
  )
}

export default ForgotPassword
