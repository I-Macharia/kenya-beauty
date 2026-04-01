import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShoppingBag, Loader2 } from 'lucide-react'
import { useCart } from '../App.jsx'
import { Button, Badge } from './ui.jsx'
import { toast } from 'sonner'

const fmt = (n) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(n)

const ProductCard = ({ product }) => {
  const { addToCart } = useCart()
  const [adding, setAdding] = useState(false)

  const handleAdd = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    setAdding(true)
    try {
      await addToCart(product.product_id, 1)
      toast.success(`${product.name} added to cart`)
    } catch {
      toast.error('Failed to add to cart')
    } finally {
      setAdding(false)
    }
  }

  return (
    <Link
      to={`/product/${product.product_id}`}
      className="group block animate-fade-up"
      data-testid={`product-card-${product.product_id}`}
    >
      <div className="relative overflow-hidden rounded-sm bg-muted aspect-[3/4]">
        <img
          src={product.image_url}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        {product.featured && (
          <div className="absolute top-3 left-3">
            <Badge className="bg-primary text-primary-foreground text-[10px] rounded-sm px-2">Featured</Badge>
          </div>
        )}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <Badge variant="secondary" className="text-xs">Out of Stock</Badge>
          </div>
        )}
        {/* Quick add — visible on hover */}
        <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
          <Button
            className="w-full rounded-sm text-sm h-10"
            onClick={handleAdd}
            disabled={adding || product.stock === 0}
            data-testid={`add-to-cart-${product.product_id}`}
          >
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ShoppingBag className="h-4 w-4 mr-2" />Add to Cart</>}
          </Button>
        </div>
      </div>
      <div className="pt-3 space-y-1">
        <p className="text-xs text-muted-foreground uppercase tracking-wider">{product.category.replace('_', ' ')}</p>
        <h3 className="font-medium text-sm leading-snug group-hover:text-primary transition-colors">{product.name}</h3>
        <p className="font-medium">{fmt(product.price)}</p>
      </div>
    </Link>
  )
}

export default ProductCard
