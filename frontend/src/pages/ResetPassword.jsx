import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { postJSON } from '../api'
import { logout } from '../auth'
import './Auth.css'

function validate(form) {
  const errors = {}
  if (!form.newPassword) errors.newPassword = 'New password is required.'
  else if (form.newPassword.length < 8) errors.newPassword = 'Password must be at least 8 characters.'
  if (!form.confirmPassword) errors.confirmPassword = 'Please confirm your new password.'
  else if (form.newPassword !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match.'
  return errors
}

// Opened from the link in the reset email: /reset-password/:uid/:token
function ResetPassword() {
  const { uid, token } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [linkError, setLinkError] = useState('')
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
      await postJSON('/token/reset/confirm/', {
        uid,
        token,
        new_password: form.newPassword,
        new_password2: form.confirmPassword,
      })
      logout() // drop any old session so the user logs in with the new password
      navigate('/login', {
        replace: true,
        state: { message: 'Your password has been reset. Please log in with your new password.' },
      })
    } catch (err) {
      const f = err.fields || {}
      const join = (m) => (Array.isArray(m) ? m.join(' ') : String(m))
      if (f.uid || f.token) {
        setLinkError(join(f.token || f.uid))
        return
      }
      const fieldErrors = {}
      if (f.new_password) fieldErrors.newPassword = join(f.new_password)
      if (f.new_password2) fieldErrors.confirmPassword = join(f.new_password2)
      setErrors(fieldErrors)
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

        {linkError ? (
          <>
            <h1 className="auth-title">Link not valid</h1>
            <div className="auth-alert auth-alert--error" role="alert" style={{ marginTop: 18 }}>
              {linkError} Reset links can only be used once.
            </div>
            <Link to="/forgot-password" className="auth-button auth-button--link">
              Request a new link
            </Link>
          </>
        ) : (
          <>
            <h1 className="auth-title">Set a new password</h1>
            <p className="auth-subtitle">Choose a strong password you haven&apos;t used before.</p>

            {formError && <div className="auth-alert auth-alert--error" role="alert">{formError}</div>}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {[
                { name: 'newPassword', label: 'New password', placeholder: 'At least 8 characters' },
                { name: 'confirmPassword', label: 'Confirm new password', placeholder: 'Repeat your new password' },
              ].map((field) => (
                <div className="auth-field" key={field.name}>
                  <label htmlFor={field.name}>{field.label}</label>
                  <input
                    id={field.name}
                    name={field.name}
                    type={showPassword ? 'text' : 'password'}
                    value={form[field.name]}
                    onChange={handleChange}
                    autoComplete="new-password"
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
                {loading ? 'Saving…' : 'Reset password'}
              </button>
            </form>
          </>
        )}

        <p className="auth-footer">
          <Link to="/login">Back to log in</Link>
        </p>
      </div>
    </main>
  )
}

export default ResetPassword
