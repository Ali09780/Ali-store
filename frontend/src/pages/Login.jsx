import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { postJSON } from '../api'
import { saveLogin } from '../auth'
import './Auth.css'

function validate(form) {
  const errors = {}
  if (!form.email.trim()) errors.email = 'Email is required.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
    errors.email = 'Enter a valid email address.'
  if (!form.password) errors.password = 'Password is required.'
  return errors
}

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: location.state?.email || '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const signupMessage = location.state?.message

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))
    setFormError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const clientErrors = validate(form)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    setLoading(true)
    setFormError('')
    try {
      const data = await postJSON('/token/', {
        email: form.email.trim(),
        password: form.password,
      })
      saveLogin(data)
      navigate('/', { replace: true })
    } catch (err) {
      const fieldErrors = {}
      for (const key of ['email', 'password']) {
        const messages = err.fields?.[key]
        if (messages) fieldErrors[key] = Array.isArray(messages) ? messages.join(' ') : String(messages)
      }
      setErrors(fieldErrors)
      // Wrong email/password or inactive account -> Django sends { detail: "..." }
      if (Object.keys(fieldErrors).length === 0) setFormError(err.message)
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

        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-subtitle">Log in with your email and password.</p>

        {signupMessage && !formError && (
          <div className="auth-alert auth-alert--success" role="status">{signupMessage}</div>
        )}
        {formError && <div className="auth-alert auth-alert--error" role="alert">{formError}</div>}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              placeholder="you@example.com"
              className={errors.email ? 'has-error' : ''}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
            />
            {errors.email && <span className="auth-error" id="email-error">{errors.email}</span>}
          </div>

          <div className="auth-field">
            <div className="auth-label-row">
              <label htmlFor="password">Password</label>
              <Link to="/forgot-password" className="auth-small-link">Forgot password?</Link>
            </div>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
              placeholder="Your password"
              className={errors.password ? 'has-error' : ''}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : undefined}
            />
            {errors.password && <span className="auth-error" id="password-error">{errors.password}</span>}
          </div>

          <label className="auth-checkbox">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
            />
            Show password
          </label>

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="auth-footer">
          Don&apos;t have an account? <Link to="/signup">Sign up</Link>
        </p>
      </div>
    </main>
  )
}

export default Login
