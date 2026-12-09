import { Link, useNavigate } from 'react-router-dom'
import { getUser, logout } from '../auth'
import { useCart } from '../context/cart'
import './Navbar.css'

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  )
}

function SignOutIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}

function Navbar() {
  const navigate = useNavigate()
  const { count: cartCount } = useCart()
  const user = getUser()

  function handleSignOut() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        {/* Left: logo */}
        <Link to="/" className="navbar-logo" aria-label="Ali Store home">
          <span className="navbar-logo-mark" aria-hidden="true">A</span>
          <span className="navbar-logo-text">Ali Store</span>
        </Link>

        {/* Right: user, cart, sign out */}
        <nav className="navbar-actions">
          {user && <span className="navbar-user">Hi, {user.username}</span>}

          <Link to="/cart" className="navbar-cart" aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}>
            <CartIcon />
            {/* key makes the badge "pop" each time the count changes */}
            {cartCount > 0 && (
              <span className="navbar-cart-badge" key={cartCount}>{cartCount > 99 ? '99+' : cartCount}</span>
            )}
          </Link>

          <button type="button" className="navbar-signout" onClick={handleSignOut}>
            <SignOutIcon />
            <span>Sign out</span>
          </button>
        </nav>
      </div>
    </header>
  )
}

export default Navbar
