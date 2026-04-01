import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom'
import axios from 'axios'
import { Toaster } from 'sonner'

// Pages
import HomePage          from './pages/HomePage.jsx'
import ProductsPage      from './pages/ProductsPage.jsx'
import ProductDetailPage from './pages/ProductDetailPage.jsx'
import CheckoutPage      from './pages/CheckoutPage.jsx'
import OrderSuccessPage  from './pages/OrderSuccessPage.jsx'
import OrdersPage        from './pages/OrdersPage.jsx'
import LoginPage         from './pages/LoginPage.jsx'
import RegisterPage      from './pages/RegisterPage.jsx'
import ProfilePage       from './pages/ProfilePage.jsx'
import AuthCallback      from './pages/AuthCallback.jsx'
import AdminDashboard    from './pages/admin/AdminDashboard.jsx'
import AdminProducts     from './pages/admin/AdminProducts.jsx'
import AdminOrders       from './pages/admin/AdminOrders.jsx'

// Layout
import Header    from './components/Header.jsx'
import MobileNav from './components/MobileNav.jsx'
import CartDrawer from './components/CartDrawer.jsx'

const API = import.meta.env.VITE_API_URL || '/api'
axios.defaults.withCredentials = true

// ── Auth Context ──────────────────────────────────────────────────────────────
const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

const AuthProvider = ({ children }) => {
  const [user, setUser]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get(`${API}/auth/me`)
      .then(r => setUser(r.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const { data } = await axios.post(`${API}/auth/login`, { email, password })
    setUser(data.user)
    return data.user
  }

  const register = async (name, email, password, phone) => {
    const { data } = await axios.post(`${API}/auth/register`, { name, email, password, phone })
    setUser(data.user)
    return data.user
  }

  const logout = async () => {
    await axios.post(`${API}/auth/logout`)
    setUser(null)
  }

  const googleLogin = () => {
    window.location.href = `${API}/auth/google`
  }

  const setUserFromToken = (u) => setUser(u)

  return (
    <AuthCtx.Provider value={{ user, loading, login, register, logout, googleLogin, setUserFromToken }}>
      {children}
    </AuthCtx.Provider>
  )
}

// ── Cart Context ──────────────────────────────────────────────────────────────
const CartCtx = createContext(null)
export const useCart = () => useContext(CartCtx)

const CartProvider = ({ children }) => {
  const [cart, setCart]       = useState({ items: [], total: 0 })
  const [cartOpen, setCartOpen] = useState(false)
  const [loading, setLoading]   = useState(false)

  const fetchCart = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/cart`)
      setCart(data)
    } catch {}
  }, [])

  useEffect(() => { fetchCart() }, [fetchCart])

  const addToCart = async (product_id, quantity = 1) => {
    setLoading(true)
    try {
      const { data } = await axios.post(`${API}/cart/add`, { product_id, quantity })
      setCart(data)
      setCartOpen(true)
    } finally { setLoading(false) }
  }

  const updateCartItem = async (product_id, quantity) => {
    setLoading(true)
    try {
      const { data } = await axios.put(`${API}/cart/update/${product_id}`, { product_id, quantity })
      setCart(data)
    } finally { setLoading(false) }
  }

  const removeFromCart = async (product_id) => {
    setLoading(true)
    try {
      const { data } = await axios.delete(`${API}/cart/remove/${product_id}`)
      setCart(data)
    } finally { setLoading(false) }
  }

  const clearCart = async () => {
    await axios.delete(`${API}/cart/clear`)
    setCart({ items: [], total: 0 })
  }

  const cartCount = cart.items?.reduce((s, i) => s + i.quantity, 0) || 0

  return (
    <CartCtx.Provider value={{
      cart, cartOpen, setCartOpen, cartCount, loading,
      fetchCart, addToCart, updateCartItem, removeFromCart, clearCart,
    }}>
      {children}
    </CartCtx.Provider>
  )
}

// ── Route Guards ──────────────────────────────────────────────────────────────
const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth()
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" /></div>
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" replace />
  return children
}

// ── Layout ────────────────────────────────────────────────────────────────────
const Layout = ({ children }) => {
  const location = useLocation()
  const isAdmin  = location.pathname.startsWith('/admin')
  return (
    <div className={isAdmin ? 'dark admin-layout' : ''}>
      {!isAdmin && <Header />}
      <main className={!isAdmin ? 'pb-20 md:pb-0' : ''}>{children}</main>
      {!isAdmin && <MobileNav />}
      {!isAdmin && <CartDrawer />}
    </div>
  )
}

const AppRouter = () => {
  const location = useLocation()
  if (location.hash?.includes('access_token=')) return <AuthCallback />
  return (
    <Layout>
      <Routes>
        <Route path="/"                  element={<HomePage />} />
        <Route path="/products"          element={<ProductsPage />} />
        <Route path="/products/:category" element={<ProductsPage />} />
        <Route path="/product/:id"       element={<ProductDetailPage />} />
        <Route path="/checkout"          element={<CheckoutPage />} />
        <Route path="/order-success"     element={<OrderSuccessPage />} />
        <Route path="/login"             element={<LoginPage />} />
        <Route path="/register"          element={<RegisterPage />} />
        <Route path="/auth/callback"     element={<AuthCallback />} />
        <Route path="/profile"           element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/orders"            element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
        <Route path="/admin"             element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/products"    element={<ProtectedRoute adminOnly><AdminProducts /></ProtectedRoute>} />
        <Route path="/admin/orders"      element={<ProtectedRoute adminOnly><AdminOrders /></ProtectedRoute>} />
      </Routes>
    </Layout>
  )
}

export { API }

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppRouter />
          <Toaster position="top-center" richColors closeButton />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
