import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { isLoggedIn } from './auth'
import { CartProvider } from './context/CartContext'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import Dashboard from './pages/Dashboard'
import ForgotPassword from './pages/ForgotPassword'
import Login from './pages/Login'
import OrderSuccess from './pages/OrderSuccess'
import ProductDetails from './pages/ProductDetails'
import ResetPassword from './pages/ResetPassword'
import Signup from './pages/Signup'

// Only logged-in users can see these pages. They all share one cart.
function PrivateLayout() {
  if (!isLoggedIn()) return <Navigate to="/login" replace />
  return (
    <CartProvider>
      <Outlet />
    </CartProvider>
  )
}

// Logged-in users don't need the login / sign-up pages.
function GuestRoute({ children }) {
  return isLoggedIn() ? <Navigate to="/" replace /> : children
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PrivateLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-success" element={<OrderSuccess />} />
        </Route>
        <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
        <Route path="/signup" element={<GuestRoute><Signup /></GuestRoute>} />
        <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
        {/* Public: the email link must work even if someone is logged in */}
        <Route path="/reset-password/:uid/:token" element={<ResetPassword />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
