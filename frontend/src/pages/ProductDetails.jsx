import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { formatPrice, getJSON, mediaUrl } from '../api'
import { useCart } from '../context/cart'
import './ProductDetails.css'

function BackLink() {
  return (
    <Link to="/" className="details-back">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="19" y1="12" x2="5" y2="12" />
        <polyline points="12 19 5 12 12 5" />
      </svg>
      Back to products
    </Link>
  )
}

function AddToCart({ product }) {
  const { addToCart } = useCart()
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)
  const [error, setError] = useState('')

  async function handleClick() {
    setAdding(true)
    setError('')
    try {
      await addToCart(product.id)
      setAdded(true)
    } catch (err) {
      if (!err.sessionExpired) setError(err.message)
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="details-actions">
      <button type="button" className="details-add" onClick={handleClick} disabled={adding}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9" cy="21" r="1" />
          <circle cx="20" cy="21" r="1" />
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
        </svg>
        {adding ? 'Adding…' : 'Add to cart'}
      </button>

      <div aria-live="polite">
        {added && !error && (
          <p className="details-added">
            ✓ Added to your cart. <Link to="/cart">View cart</Link>
          </p>
        )}
        {error && <p className="details-add-error" role="alert">{error}</p>}
      </div>
    </div>
  )
}

function ProductDetails() {
  const { id } = useParams()
  // Keyed by id so a new product starts fresh without resetting state in the effect
  const [result, setResult] = useState({ id: null, product: null, error: null })

  useEffect(() => {
    let active = true
    getJSON(`/products/${id}/`)
      .then((product) => active && setResult({ id, product, error: null }))
      .catch((error) => active && setResult({ id, product: null, error }))
    return () => {
      active = false
    }
  }, [id])

  const loading = result.id !== id
  const { product, error } = loading ? { product: null, error: null } : result

  let content
  if (loading) {
    content = (
      <div className="details-card details-card--skeleton" aria-busy="true" aria-label="Loading product">
        <div className="details-image" />
        <div className="details-info">
          <div className="skeleton-line" style={{ width: '25%' }} />
          <div className="skeleton-line skeleton-line--lg" style={{ width: '70%' }} />
          <div className="skeleton-line skeleton-line--lg" style={{ width: '30%' }} />
          <div className="skeleton-line" style={{ width: '95%' }} />
          <div className="skeleton-line" style={{ width: '85%' }} />
        </div>
      </div>
    )
  } else if (error) {
    const notFound = error.status === 404
    content = (
      <div className={`details-state ${notFound ? '' : 'details-state--error'}`} role="alert">
        <h1>{notFound ? 'Product not found' : 'Couldn’t load this product'}</h1>
        <p>{notFound ? 'It may have been removed by the store.' : error.message}</p>
        <Link to="/" className="details-button">Browse all products</Link>
      </div>
    )
  } else {
    const added = new Date(product.created_at).toLocaleDateString(undefined, {
      year: 'numeric', month: 'long', day: 'numeric',
    })
    content = (
      <article className="details-card">
        <div className="details-image">
          {product.image ? (
            <img src={mediaUrl(product.image)} alt={product.name} />
          ) : (
            <div className="details-noimage">
              <svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor"
                strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              <span>No image</span>
            </div>
          )}
        </div>

        <div className="details-info">
          {product.category && <span className="details-category">{product.category.name}</span>}
          <h1 className="details-name">{product.name}</h1>
          <p className="details-price">{formatPrice(product.price)}</p>

          <AddToCart product={product} />

          <div className="details-section">
            <h2>Description</h2>
            <p className="details-description">
              {product.description || 'No description has been added for this product yet.'}
            </p>
          </div>

          <dl className="details-meta">
            <div>
              <dt>Category</dt>
              <dd>{product.category ? product.category.name : '—'}</dd>
            </div>
            <div>
              <dt>Added on</dt>
              <dd>{added}</dd>
            </div>
            <div>
              <dt>Product ID</dt>
              <dd>#{product.id}</dd>
            </div>
          </dl>
        </div>
      </article>
    )
  }

  return (
    <div className="details-page">
      <Navbar />
      <main className="details-main">
        <BackLink />
        {content}
      </main>
    </div>
  )
}

export default ProductDetails
