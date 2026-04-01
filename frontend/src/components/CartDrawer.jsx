import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Minus, Plus, Trash2, ShoppingBag } from 'lucide-react'
import { useCart } from '../App.jsx'
import { Button, Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, ScrollArea, Separator } from './ui.jsx'

const fmt = (n) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(n)

const CartDrawer = () => {
  const { cart, cartOpen, setCartOpen, updateCartItem, removeFromCart, loading } = useCart()
  const navigate = useNavigate()

  const handleCheckout = () => { setCartOpen(false); navigate('/checkout') }

  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-0" data-testid="cart-drawer">
        <SheetHeader className="px-6 py-5 border-b border-border/50">
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" /> Your Cart
            {cart.items?.length > 0 && (
              <span className="ml-auto text-sm font-normal text-muted-foreground">{cart.items.length} item{cart.items.length > 1 ? 's' : ''}</span>
            )}
          </SheetTitle>
        </SheetHeader>

        {!cart.items?.length ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
            <ShoppingBag className="h-14 w-14 text-muted-foreground/30 mb-4" />
            <p className="font-heading text-xl mb-1">Your cart is empty</p>
            <p className="text-sm text-muted-foreground mb-6">Discover our beautiful products</p>
            <Button onClick={() => { setCartOpen(false); navigate('/products') }} className="rounded-sm" data-testid="browse-products-btn">
              Browse Products
            </Button>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 px-6 py-4 overflow-y-auto">
              <div className="space-y-5">
                {cart.items.map((item) => (
                  <div key={item.product_id} className="flex gap-3" data-testid={"cart-item-" + item.product_id}>
                    <div className="h-20 w-20 rounded-sm overflow-hidden bg-muted flex-shrink-0">
                      <img src={item.product?.image_url} alt={item.product?.name} className="h-full w-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm leading-snug line-clamp-2">{item.product?.name}</p>
                      <p className="text-sm text-primary font-medium mt-0.5">{fmt(item.product?.price)}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateCartItem(item.product_id, item.quantity - 1)} disabled={loading}>
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="text-sm w-5 text-center tabular-nums">{item.quantity}</span>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateCartItem(item.product_id, item.quantity + 1)} disabled={loading}>
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 ml-auto text-muted-foreground hover:text-red-500" onClick={() => removeFromCart(item.product_id)} disabled={loading}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <SheetFooter className="px-6 py-5 border-t border-border/50 space-y-4 flex-col">
              <div className="space-y-2 w-full">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Subtotal</span><span>{fmt(cart.total)}</span>
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Delivery</span><span>Calculated at checkout</span>
                </div>
                <Separator />
                <div className="flex justify-between font-medium">
                  <span>Total</span><span>{fmt(cart.total)}</span>
                </div>
              </div>
              <Button className="w-full rounded-sm" onClick={handleCheckout} data-testid="checkout-btn">
                Proceed to Checkout
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

export default CartDrawer
