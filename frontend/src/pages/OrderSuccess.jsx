import { Link, Navigate, useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { formatPrice } from '../api'
import './CheckoutPage.css'

const PAYMENT_LABELS = {
  COD: 'Cash on delivery',
  ONLINE: 'Online payment',
}

// Shown right after checkout. The order details come from the checkout page.
function OrderSuccess() {
  const { state } = useLocation()
  const order = state?.order
  if (!order) return <Navigate to="/" replace />

  return (
    <div className="checkout-page">
      <Navbar />
      <main className="checkout-main">
        <section className="success-card" aria-labelledby="success-heading">
          <div className="success-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor"
              strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>

          <h1 id="success-heading">Order confirmed!</h1>
          <p className="success-subtitle">
            Thank you, {order.name}. Your order <strong>#{order.order_id}</strong> has been placed successfully.
          </p>

          <dl className="success-details">
            <div><dt>Order number</dt><dd>#{order.order_id}</dd></div>
            <div><dt>Items</dt><dd>{order.item_count}</dd></div>
            <div><dt>Total</dt><dd>{formatPrice(order.total_amount)}</dd></div>
            <div><dt>Payment</dt><dd>{PAYMENT_LABELS[order.payment_method] || order.payment_method}</dd></div>
            <div><dt>Status</dt><dd className="success-status">{order.status || 'pending'}</dd></div>
            <div><dt>Phone</dt><dd>{order.phone}</dd></div>
            <div className="success-wide"><dt>Deliver to</dt><dd>{order.address}</dd></div>
          </dl>

          {order.items?.length > 0 && (
            <ul className="success-items">
              {order.items.map((item) => (
                <li key={item.id}>
                  <span>{item.quantity} × {item.product_name}</span>
                  <span>{formatPrice(item.subtotal)}</span>
                </li>
              ))}
            </ul>
          )}

          <Link to="/" className="checkout-confirm success-button">Continue shopping</Link>
        </section>
      </main>
    </div>
  )
}

export default OrderSuccess
