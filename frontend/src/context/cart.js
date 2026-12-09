import { createContext, useContext } from 'react'

export const CartContext = createContext(null)

/** Cart state and actions. Only works inside <CartProvider> (the logged-in pages). */
export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside <CartProvider>')
  return context
}
