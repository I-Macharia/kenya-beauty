// MobileNav.jsx
import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Home, Grid3X3, ShoppingBag, User } from 'lucide-react'
import { useAuth, useCart } from '../App.jsx'

export const MobileNav = () => {
  const location = useLocation()
  const navigate  = useNavigate()
  const { user }  = useAuth()
  const { cartCount, setCartOpen } = useCart()

  const items = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/products', icon: Grid3X3, label: 'Shop' },
    { isCart: true, icon: ShoppingBag, label: 'Cart' },
    { path: user ? '/profile' : '/login', icon: User, label: user ? 'Account' : 'Login' },
  ]

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-background border-t border-border bottom-nav z-50">
      <div className="flex items-center justify-around h-16">
        {items.map((item, i) => {
          const isActive = item.path && location.pathname === item.path
          const Icon     = item.icon

          if (item.isCart) return (
            <button key={i} onClick={() => setCartOpen(true)} className="flex flex-col items-center justify-center py-2 w-full" data-testid="mobile-cart-btn">
              <div className="relative">
                <Icon className="h-5 w-5 text-muted-foreground" />
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 h-4 w-4 flex items-center justify-center bg-primary text-primary-foreground text-[9px] rounded-full font-medium">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-1 text-muted-foreground">{item.label}</span>
            </button>
          )

          return (
            <Link key={i} to={item.path} className="flex flex-col items-center justify-center py-2 w-full">
              <Icon className={`h-5 w-5 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
              <span className={`text-[10px] mt-1 ${isActive ? 'text-primary font-medium' : 'text-muted-foreground'}`}>{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export default MobileNav
