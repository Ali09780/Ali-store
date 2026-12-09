import { Link } from 'react-router-dom'
import { formatPrice, mediaUrl } from '../api'
import './ProductCard.css'

function ProductCard({ product }) {
  return (
    <Link to={`/products/${product.id}`} className="product-card" aria-label={`View details of ${product.name}`}>
      <div className="product-card-image">
        {product.image ? (
          <img src={mediaUrl(product.image)} alt={product.name} loading="lazy" />
        ) : (
          <div className="product-card-noimage" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor"
              strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <span>No image</span>
          </div>
        )}
        {product.category && <span className="product-card-category">{product.category.name}</span>}
      </div>

      <div className="product-card-body">
        <h3 className="product-card-name" title={product.name}>{product.name}</h3>
        {product.description && <p className="product-card-description">{product.description}</p>}
        <p className="product-card-price">{formatPrice(product.price)}</p>
      </div>
    </Link>
  )
}

export default ProductCard
