import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { authRequest, formatPrice, mediaUrl } from '../api'
import { useCart } from '../context/cart'
import './CheckoutPage.css'

const PAYMENT_OPTIONS = [
  {
    value: 'COD',
    title: 'Cash on delivery',
    text: 'Pay in cash when your order arrives.',
  },
  {
    value: 'ONLINE',
    title: 'Online payment',
    text: 'Pay by bank transfer or card.',
  },
]

// Phone may be typed with spaces, dashes or brackets; Django wants digits only.
const cleanPhone = (value) => value.replace(/[\s\-()]/g, '')

function validate(form) {
  const errors = {}
  if (!form.name.trim()) errors.name = 'Full name is required.'
  const phone = cleanPhone(form.phone)
  if (!phone) errors.phone = 'Phone number is required.'
  else if (!/^\d{10,15}$/.test(phone)) errors.phone = 'Enter 10–15 digits, e.g. 03001234567.'
  if (!form.address.trim()) errors.address = 'Delivery address is required.'
  else if (form.address.trim().length < 10) errors.address = 'Please enter your full address (house, street, city).'
  if (!form.payment_method) errors.payment_method = 'Choose how you want to pay.'
  return errors
}

function CheckoutPage() {
  const navigate = useNavigate()
  const { cart, loading, loadError, reload, placeOrder } = useCart()
  const [form, setForm] = useState({ name: '', phone: '', address: '', payment_method: 'COD' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [placing, setPlacing] = useState(false)

  // Pre-fill from the details the user gave last time (profile)
  useEffect(() => {
    let active = true
    authRequest('GET', '/profile/')
      .then((profile) => {
        if (!active) return
        setForm((prev) => ({
          ...prev,
          name: prev.name || profile.name || '',
          phone: prev.phone || profile.phone || '',
          address: prev.address || profile.address || '',
        }))
      })
      .catch(() => {}) // pre-filling is optional
    return () => {
      active = false
    }
  }, [])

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
    if (Object.keys(clientErrors).length > 0) {
      document.getElementById(Object.keys(clientErrors)[0])?.focus()
      return
    }

    setPlacing(true)
    setFormError('')
    const details = {
      name: form.name.trim(),
      phone: cleanPhone(form.phone),
      address: form.address.trim(),
      payment_method: form.payment_method,
    }
    try {
      const order = await placeOrder(details)
      navigate('/order-success', {
        replace: true,
        state: { order: { ...order, ...details, items: cart.items, item_count: cart.item_count } },
      })
    } catch (err) {
      if (!err.sessionExpired) setFormError(err.message)
      setPlacing(false)
    }
  }

  if (loading) {
    return (
      <div className="checkout-page">
        <Navbar />
        <main className="checkout-main"><p className="checkout-loading">Loading checkout…</p></main>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="checkout-page">
        <Navbar />
        <main className="checkout-main">
          <div className="checkout-alert" role="alert">
            {loadError}{' '}
            <button type="button" className="checkout-link-button" onClick={reload}>Try again</button>
          </div>
        </main>
      </div>
    )
  }

  // Nothing to check out (e.g. page opened directly, or cart emptied in another tab)
  if (!placing && cart.items.length === 0) return <Navigate to="/cart" replace />

  return (
    <div className="checkout-page">
      <Navbar />
      <main className="checkout-main">
        <Link to="/cart" className="checkout-back">← Back to cart</Link>
        <h1 className="checkout-title">Checkout</h1>

        <form className="checkout-layout" onSubmit={handleSubmit} noValidate>
          <div className="checkout-forms">
            {formError && <div className="checkout-alert" role="alert">{formError}</div>}

            <section className="checkout-card" aria-labelledby="delivery-heading">
              <h2 id="delivery-heading"><span className="checkout-step">1</span> Delivery details</h2>

              <div className="checkout-field">
                <label htmlFor="name">Full name</label>
                <input
                  id="name" name="name" type="text" autoComplete="name"
                  placeholder="e.g. Ali Khan"
                  value={form.name} onChange={handleChange}
                  className={errors.name ? 'has-error' : ''}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                />
                {errors.name && <span className="checkout-error" id="name-error">{errors.name}</span>}
              </div>

              <div className="checkout-field">
                <label htmlFor="phone">Phone number</label>
                <input
                  id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel"
                  placeholder="e.g. 0300 1234567"
                  value={form.phone} onChange={handleChange}
                  className={errors.phone ? 'has-error' : ''}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'phone-error' : 'phone-hint'}
                />
                {errors.phone
                  ? <span className="checkout-error" id="phone-error">{errors.phone}</span>
                  : <span className="checkout-hint" id="phone-hint">The rider will call this number on delivery.</span>}
              </div>

              <div className="checkout-field">
                <label htmlFor="address">Delivery address</label>
                <textarea
                  id="address" name="address" rows={3} autoComplete="street-address"
                  placeholder="House / flat no., street, area, city"
                  value={form.address} onChange={handleChange}
                  className={errors.address ? 'has-error' : ''}
                  aria-invalid={Boolean(errors.address)}
                  aria-describedby={errors.address ? 'address-error' : undefined}
                />
                {errors.address && <span className="checkout-error" id="address-error">{errors.address}</span>}
              </div>
            </section>

            <fieldset className="checkout-card" aria-describedby={errors.payment_method ? 'payment-error' : undefined}>
              <legend><h2><span className="checkout-step">2</span> Payment method</h2></legend>
              <div className="payment-options">
                {PAYMENT_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className={`payment-option ${form.payment_method === option.value ? 'is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      value={option.value}
                      checked={form.payment_method === option.value}
                      onChange={handleChange}
                    />
                    <span className="payment-option-text">
                      <strong>{option.title}</strong>
                      <span>{option.text}</span>
                    </span>
                  </label>
                ))}
              </div>
              {errors.payment_method && (
                <span className="checkout-error" id="payment-error">{errors.payment_method}</span>
              )}
            </fieldset>
          </div>

          <aside className="checkout-summary" aria-labelledby="summary-heading">
            <h2 id="summary-heading">Order summary</h2>
            <ul className="checkout-items">
              {cart.items.map((item) => (
                <li key={item.id}>
                  <span className="checkout-item-image">
                    {item.product_image && <img src={mediaUrl(item.product_image)} alt="" />}
                    <span className="checkout-item-qty">{item.quantity}</span>
                  </span>
                  <span className="checkout-item-name">{item.product_name}</span>
                  <span className="checkout-item-price">{formatPrice(item.subtotal)}</span>
                </li>
              ))}
            </ul>
            <dl>
              <div><dt>Items</dt><dd>{cart.item_count}</dd></div>
              <div><dt>Delivery</dt><dd>Free</dd></div>
              <div className="checkout-total"><dt>Total</dt><dd>{formatPrice(cart.total)}</dd></div>
            </dl>
            <button type="submit" className="checkout-confirm" disabled={placing}>
              {placing ? 'Placing your order…' : `Confirm order · ${formatPrice(cart.total)}`}
            </button>
          </aside>
        </form>
      </main>
    </div>
  )
}

export default CheckoutPage
