import { useState } from 'react'
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { formatPrice, mediaUrl } from '../api'
import { useCart } from '../context/cart'
import './CartPage.css'

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}

function CartItemRow({ item, busy, onQuantity, onRemove }) {
  return (
    <li className={`cart-item ${busy ? 'is-busy' : ''}`}>
      <Link to={`/products/${item.product_id}`} className="cart-item-image" tabIndex={-1} aria-hidden="true">
        {item.product_image ? (
          <img src={mediaUrl(item.product_image)} alt="" />
        ) : (
          <span className="cart-item-noimage">No image</span>
        )}
      </Link>

      <div className="cart-item-info">
        <Link to={`/products/${item.product_id}`} className="cart-item-name">{item.product_name}</Link>
        <p className="cart-item-unit">{formatPrice(item.product_price)} each</p>

        <div className="cart-item-controls">
          <div className="qty" role="group" aria-label={`Quantity of ${item.product_name}`}>
            <button
              type="button"
              onClick={() => onQuantity(item, item.quantity - 1)}
              disabled={busy || item.quantity <= 1}
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span aria-live="polite">{item.quantity}</span>
            <button
              type="button"
              onClick={() => onQuantity(item, item.quantity + 1)}
              disabled={busy}
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>

          <button type="button" className="cart-item-remove" onClick={() => onRemove(item)} disabled={busy}>
            <TrashIcon />
            <span>Remove</span>
          </button>
        </div>
      </div>

      <p className="cart-item-subtotal">{formatPrice(item.subtotal)}</p>
    </li>
  )
}

function CartPage() {
  const { cart, loading, loadError, reload, updateQuantity, removeItem } = useCart()
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState('')

  async function run(item, action) {
    setBusyId(item.id)
    setActionError('')
    try {
      await action()
    } catch (err) {
      if (!err.sessionExpired) setActionError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const handleQuantity = (item, quantity) => run(item, () => updateQuantity(item.id, quantity))
  const handleRemove = (item) => run(item, () => removeItem(item.id))

  let content
  if (loading) {
    content = <div className="cart-state" aria-busy="true">Loading your cart…</div>
  } else if (loadError) {
    content = (
      <div className="cart-state cart-state--error" role="alert">
        <h2>Couldn&apos;t load your cart</h2>
        <p>{loadError}</p>
        <button type="button" className="cart-primary" onClick={reload}>Try again</button>
      </div>
    )
  } else if (cart.items.length === 0) {
    content = (
      <div className="cart-state">
        <h2>Your cart is empty</h2>
        <p>Browse the store and add something you like.</p>
        <Link to="/" className="cart-primary">Browse products</Link>
      </div>
    )
  } else {
    content = (
      <div className="cart-layout">
        <section aria-label="Items in your cart">
          {actionError && <div className="cart-alert" role="alert">{actionError}</div>}
          <ul className="cart-items">
            {cart.items.map((item) => (
              <CartItemRow
                key={item.id}
                item={item}
                busy={busyId === item.id}
                onQuantity={handleQuantity}
                onRemove={handleRemove}
              />
            ))}
          </ul>
        </section>

        <aside className="cart-summary" aria-label="Order summary">
          <h2>Order summary</h2>
          <dl>
            <div>
              <dt>Items</dt>
              <dd>{cart.item_count}</dd>
            </div>
            <div>
              <dt>Subtotal</dt>
              <dd>{formatPrice(cart.total)}</dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd>Free</dd>
            </div>
            <div className="cart-summary-total">
              <dt>Total</dt>
              <dd>{formatPrice(cart.total)}</dd>
            </div>
          </dl>
          <Link to="/checkout" className="cart-primary cart-confirm">Confirm order</Link>
          <Link to="/" className="cart-secondary">Continue shopping</Link>
        </aside>
      </div>
    )
  }

  return (
    <div className="cart-page">
      <Navbar />
      <main className="cart-main">
        <h1 className="cart-title">
          Your cart
          {cart && cart.item_count > 0 && (
            <span className="cart-title-count">
              {cart.item_count} {cart.item_count === 1 ? 'item' : 'items'}
            </span>
          )}
        </h1>
        {content}
      </main>
    </div>
  )
}

export default CartPage
