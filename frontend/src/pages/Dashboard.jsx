import { useEffect, useMemo, useState } from 'react'
import Navbar from '../components/Navbar'
import ProductCard from '../components/ProductCard'
import { getJSON } from '../api'
import { getUser } from '../auth'
import './Dashboard.css'

function SkeletonGrid() {
  return (
    <div className="product-grid" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <div className="product-card product-card--skeleton" key={i}>
          <div className="product-card-image" />
          <div className="product-card-body">
            <div className="skeleton-line" style={{ width: '70%' }} />
            <div className="skeleton-line" style={{ width: '90%' }} />
            <div className="skeleton-line" style={{ width: '35%', marginTop: 8 }} />
          </div>
        </div>
      ))}
    </div>
  )
}

// Products and categories for the catalogue
function fetchCatalog() {
  return Promise.all([getJSON('/products/'), getJSON('/categories/')])
}

function Dashboard() {
  const user = getUser()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeCategory, setActiveCategory] = useState('all')
  const [search, setSearch] = useState('')

  function showCatalog(request) {
    return request
      .then(([productData, categoryData]) => {
        setProducts(productData)
        setCategories(categoryData)
        setError('')
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  // Load once when the dashboard opens
  useEffect(() => {
    let active = true
    fetchCatalog()
      .then(([productData, categoryData]) => {
        if (!active) return
        setProducts(productData)
        setCategories(categoryData)
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  function handleRetry() {
    setLoading(true)
    setError('')
    showCatalog(fetchCatalog())
  }

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase()
    return products.filter((p) => {
      const inCategory = activeCategory === 'all' || p.category?.slug === activeCategory
      const matches =
        !term ||
        p.name.toLowerCase().includes(term) ||
        (p.description || '').toLowerCase().includes(term)
      return inCategory && matches
    })
  }, [products, activeCategory, search])

  let content
  if (loading) {
    content = <SkeletonGrid />
  } else if (error) {
    content = (
      <div className="dashboard-state dashboard-state--error" role="alert">
        <h2>Couldn&apos;t load products</h2>
        <p>{error}</p>
        <button type="button" className="dashboard-retry" onClick={handleRetry}>Try again</button>
      </div>
    )
  } else if (products.length === 0) {
    content = (
      <div className="dashboard-state">
        <h2>No products yet</h2>
        <p>
          {user.is_admin
            ? 'Add products in the Django admin panel and they will appear here.'
            : 'Check back soon. New products are on the way.'}
        </p>
      </div>
    )
  } else if (visibleProducts.length === 0) {
    content = (
      <div className="dashboard-state">
        <h2>No matching products</h2>
        <p>Try a different search or category.</p>
      </div>
    )
  } else {
    content = (
      <div className="product-grid">
        {visibleProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    )
  }

  return (
    <div className="dashboard">
      <Navbar />

      <main className="dashboard-main">
        <section className="dashboard-welcome">
          <div>
            <h1>Welcome, {user.username}!</h1>
            <p>Signed in as {user.email}</p>
          </div>
          <span className={`role-badge ${user.is_admin ? 'role-badge--admin' : ''}`}>
            {user.is_admin ? 'Admin' : 'User'}
          </span>
        </section>

        <section className="dashboard-products" aria-labelledby="products-heading">
          <div className="dashboard-toolbar">
            <h2 id="products-heading">
              Products
              {!loading && !error && <span className="dashboard-count">{visibleProducts.length}</span>}
            </h2>
            <input
              type="search"
              className="dashboard-search"
              placeholder="Search products…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search products"
            />
          </div>

          {categories.length > 0 && (
            <div className="category-chips" role="group" aria-label="Filter by category">
              {[{ slug: 'all', name: 'All' }, ...categories].map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  className={`category-chip ${activeCategory === c.slug ? 'is-active' : ''}`}
                  aria-pressed={activeCategory === c.slug}
                  onClick={() => setActiveCategory(c.slug)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}

          {content}
        </section>
      </main>
    </div>
  )
}

export default Dashboard
