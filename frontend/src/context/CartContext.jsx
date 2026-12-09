import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authRequest } from '../api'
import { logout } from '../auth'
import { CartContext } from './cart'

/**
 * Loads the logged-in user's cart from Django and shares it with every page,
 * so the navbar badge, product details and cart page always agree.
 */
export function CartProvider({ children }) {
  const navigate = useNavigate()
  const [cart, setCart] = useState(null)
  const [loadError, setLoadError] = useState('')

  const endSession = useCallback(
    (err) => {
      logout()
      navigate('/login', { replace: true, state: { message: err.message } })
    },
    [navigate],
  )

  const fetchCart = useCallback(
    () =>
      authRequest('GET', '/cart/')
        .then((data) => setCart(data.cart))
        .catch((err) => (err.sessionExpired ? endSession(err) : setLoadError(err.message))),
    [endSession],
  )

  useEffect(() => {
    fetchCart()
  }, [fetchCart])

  const reload = useCallback(() => {
    setLoadError('')
    setCart(null)
    fetchCart()
  }, [fetchCart])

  // Every cart endpoint returns the whole updated cart.
  const send = useCallback(
    async (path, body) => {
      try {
        const data = await authRequest('POST', path, body)
        setCart(data.cart)
        setLoadError('')
        return data
      } catch (err) {
        if (err.sessionExpired) endSession(err)
        throw err
      }
    },
    [endSession],
  )

  // Turn the cart into an order; Django empties the cart, so show it empty too.
  const placeOrder = useCallback(
    async (details) => {
      try {
        const data = await authRequest('POST', '/orders/create/', details)
        setCart((prev) => (prev ? { ...prev, items: [], item_count: 0, total: '0.00' } : prev))
        return data
      } catch (err) {
        if (err.sessionExpired) endSession(err)
        throw err
      }
    },
    [endSession],
  )

  const value = useMemo(
    () => ({
      cart,
      count: cart?.item_count ?? 0,
      loading: cart === null && !loadError,
      loadError,
      reload,
      addToCart: (productId, quantity = 1) => send('/cart/add/', { product_id: productId, quantity }),
      updateQuantity: (itemId, quantity) => send('/cart/update/', { item_id: itemId, quantity }),
      removeItem: (itemId) => send('/cart/remove/', { item_id: itemId }),
      placeOrder,
    }),
    [cart, loadError, reload, send, placeOrder],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
