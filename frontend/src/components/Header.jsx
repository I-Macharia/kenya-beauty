import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, User, Menu } from 'lucide-react'
import { useAuth, useCart } from '../App.jsx'
import { Button, Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, Separator } from './ui.jsx'

const CATEGORIES = [
  { id: 'skincare',        name: 'Skincare' },
  { id: 'makeup',          name: 'Makeup' },
  { id: 'haircare',        name: 'Haircare' },
  { id: 'fragrances',      name: 'Fragrances' },
  { id: 'body_care',       name: 'Body Care' },
  { id: 'hair_extensions', name: 'Hair Extensions' },
]

const Header = () => {
  const { user, logout }           = useAuth()
  const { cartCount, setCartOpen } = useCart()
  const navigate = useNavigate()

  return (
    <header className="glass-header sticky top-0 z-50 border-b border-border/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Mobile hamburger */}
          <div className="flex md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" data-testid="mobile-menu-btn">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left">
                <SheetHeader>
                  <SheetTitle>Kenya Beauty</SheetTitle>
                </SheetHeader>
                <nav className="mt-8 space-y-1">
                  <Link to="/products" className="block py-2.5 px-2 text-base hover:bg-secondary rounded-sm transition-colors">All Products</Link>
                  <Separator className="my-3" />
                  {CATEGORIES.map(c => (
                    <Link key={c.id} to={`/products/${c.id}`} className="block py-2.5 px-2 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary rounded-sm transition-colors">
                      {c.name}
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>

          {/* Logo */}
          <Link to="/" data-testid="logo-link">
            <span className="font-heading text-2xl sm:text-3xl font-medium tracking-tight">Kenya Beauty</span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-8">
            <Link to="/products" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-products">Shop All</Link>
            <DropdownMenu>
              <DropdownMenuTrigger className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer">Categories</DropdownMenuTrigger>
              <DropdownMenuContent align="center">
                {CATEGORIES.map(c => (
                  <DropdownMenuItem key={c.id} asChild>
                    <Link to={`/products/${c.id}`}>{c.name}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="relative" onClick={() => setCartOpen(true)} data-testid="cart-btn">
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center bg-primary text-primary-foreground text-[10px] rounded-full font-medium">
                  {cartCount}
                </span>
              )}
            </Button>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" data-testid="user-menu-btn">
                    <User className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium truncate max-w-[140px]">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate max-w-[140px]">{user.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><Link to="/profile">Profile</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/orders">My Orders</Link></DropdownMenuItem>
                  {user.role === 'admin' && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild><Link to="/admin">Admin Dashboard</Link></DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => { logout(); navigate('/') }} className="text-red-500 focus:text-red-500">Logout</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')} data-testid="login-btn">Login</Button>
            )}
          </div>

        </div>
      </div>
    </header>
  )
}

export default Header
