import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ShoppingBag, ArrowLeft, Loader2, Minus, Plus } from 'lucide-react'
import axios from 'axios'
import { API, useCart } from '../App.jsx'
import { Button, Badge, Skeleton } from '../components/ui.jsx'
import { toast } from 'sonner'

const fmt = (n) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(n)

const ProductDetailPage = () => {
  const { id } = useParams()
  const { addToCart } = useCart()
  const [product,  setProduct]  = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [adding,   setAdding]   = useState(false)

  useEffect(() => {
    axios.get(`${API}/products/${id}`)
      .then(r => setProduct(r.data))
      .catch(() => toast.error('Product not found'))
      .finally(() => setLoading(false))
  }, [id])

  const handleAdd = async () => {
    setAdding(true)
    try {
      await addToCart(product.product_id, quantity)
      toast.success(`${product.name} added to cart`)
    } catch {
      toast.error('Failed to add to cart')
    } finally { setAdding(false) }
  }

  if (loading) return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
        <Skeleton className="aspect-square w-full rounded-sm" />
        <div className="space-y-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-1/4" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  )

  if (!product) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <p className="text-lg font-medium mb-4">Product not found</p>
        <Button asChild variant="outline"><Link to="/products">Back to Shop</Link></Button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background" data-testid="product-detail-page">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Breadcrumb */}
        <Link to="/products" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Products
        </Link>

        <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
          {/* Image */}
          <div className="aspect-square rounded-sm overflow-hidden bg-muted">
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
          </div>

          {/* Info */}
          <div className="flex flex-col">
            <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">
              {product.category.replace('_', ' ')}
            </p>
            <h1 className="font-heading text-3xl sm:text-4xl tracking-tight mb-3">{product.name}</h1>
            <p className="text-2xl font-medium mb-6">{fmt(product.price)}</p>

            <p className="text-muted-foreground leading-relaxed mb-8">{product.description}</p>

            {/* Stock */}
            <div className="flex items-center gap-2 mb-6">
              {product.stock > 0 ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-green-500 inline-block" />
                  <span className="text-sm text-green-700">{product.stock > 10 ? 'In Stock' : `Only ${product.stock} left`}</span>
                </>
              ) : (
                <Badge variant="danger">Out of Stock</Badge>
              )}
            </div>

            {/* Quantity */}
            <div className="flex items-center gap-3 mb-6">
              <span className="text-sm font-medium">Quantity</span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setQuantity(q => Math.max(1, q - 1))} disabled={quantity <= 1}>
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-10 text-center font-medium">{quantity}</span>
                <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setQuantity(q => Math.min(product.stock, q + 1))} disabled={quantity >= product.stock}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Button
              className="w-full h-12 text-base rounded-sm"
              onClick={handleAdd}
              disabled={adding || product.stock === 0}
              data-testid="add-to-cart-btn"
            >
              {adding
                ? <Loader2 className="h-5 w-5 animate-spin" />
                : <><ShoppingBag className="h-5 w-5 mr-2" />Add to Cart — {fmt(product.price * quantity)}</>
              }
            </Button>

            {/* Delivery note */}
            <div className="mt-8 p-4 bg-muted rounded-sm space-y-2 text-sm text-muted-foreground">
              <p>🚚 <strong className="text-foreground">Within Nairobi</strong> — KES 200</p>
              <p>📦 <strong className="text-foreground">Outside Nairobi</strong> — KES 500</p>
              <p>💳 M-Pesa and card payments accepted</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}

export default ProductDetailPage
