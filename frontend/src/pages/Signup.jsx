import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { postJSON } from '../api'
import './Auth.css'

const EMPTY_FORM = { username: '', email: '', password: '', confirmPassword: '' }

function validate(form) {
  const errors = {}
  if (!form.username.trim()) errors.username = 'Username is required.'
  else if (!/^[\w.@+-]+$/.test(form.username))
    errors.username = 'Use only letters, numbers and @ . + - _'

  if (!form.email.trim()) errors.email = 'Email is required.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
    errors.email = 'Enter a valid email address.'

  if (!form.password) errors.password = 'Password is required.'
  else if (form.password.length < 8) errors.password = 'Password must be at least 8 characters.'

  if (!form.confirmPassword) errors.confirmPassword = 'Please confirm your password.'
  else if (form.password !== form.confirmPassword)
    errors.confirmPassword = 'Passwords do not match.'

  return errors
}

// Django field names -> form field names
const SERVER_FIELD_MAP = {
  username: 'username',
  email: 'email',
  password: 'password',
  password2: 'confirmPassword',
}

function Signup() {
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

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
      const data = await postJSON('/register/', {
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        password2: form.confirmPassword,
      })
      navigate('/login', {
        state: {
          email: data.user.email,
          message: 'Account created successfully. Please log in.',
        },
      })
    } catch (err) {
      const serverErrors = {}
      for (const [key, messages] of Object.entries(err.fields || {})) {
        const field = SERVER_FIELD_MAP[key]
        const text = Array.isArray(messages) ? messages.join(' ') : String(messages)
        if (field) serverErrors[field] = text
      }
      setErrors(serverErrors)
      if (Object.keys(serverErrors).length === 0) {
        const general = err.fields?.non_field_errors
        setFormError(Array.isArray(general) ? general.join(' ') : err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  const fields = [
    { name: 'username', label: 'Username', type: 'text', autoComplete: 'username', placeholder: 'e.g. ali_khan' },
    { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', placeholder: 'you@example.com' },
    { name: 'password', label: 'Password', type: showPassword ? 'text' : 'password', autoComplete: 'new-password', placeholder: 'At least 8 characters' },
    { name: 'confirmPassword', label: 'Confirm password', type: showPassword ? 'text' : 'password', autoComplete: 'new-password', placeholder: 'Repeat your password' },
  ]

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="auth-logo" aria-hidden="true">A</span>
          <span>Ali Store</span>
        </div>

        <h1 className="auth-title">Create your account</h1>
        <p className="auth-subtitle">Sign up to start shopping.</p>

        {formError && <div className="auth-alert auth-alert--error" role="alert">{formError}</div>}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {fields.map((field) => (
            <div className="auth-field" key={field.name}>
              <label htmlFor={field.name}>{field.label}</label>
              <input
                id={field.name}
                name={field.name}
                type={field.type}
                value={form[field.name]}
                onChange={handleChange}
                autoComplete={field.autoComplete}
                placeholder={field.placeholder}
                className={errors[field.name] ? 'has-error' : ''}
                aria-invalid={Boolean(errors[field.name])}
                aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
              />
              {errors[field.name] && (
                <span className="auth-error" id={`${field.name}-error`}>{errors[field.name]}</span>
              )}
            </div>
          ))}

          <label className="auth-checkbox">
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
            />
            Show passwords
          </label>

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Creating account…' : 'Sign up'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </main>
  )
}

export default Signup
