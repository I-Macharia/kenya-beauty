// OrderSuccessPage.jsx
import React, { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle, Package, ArrowRight, Loader2 } from 'lucide-react'
import axios from 'axios'
import { API, useCart } from '../App.jsx'
import { Button, Separator } from '../components/ui.jsx'

const fmt = (n) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(n)

export const OrderSuccessPage = () => {
  const [params]  = useSearchParams()
  const { fetchCart } = useCart()
  const [order,   setOrder]   = useState(null)
  const [loading, setLoading] = useState(true)
  const sessionId = params.get('session_id')
  const orderId   = params.get('order_id')

  useEffect(() => {
    const load = async () => {
      try {
        if (sessionId) await axios.get(`${API}/payments/stripe/status/${sessionId}`)
        if (orderId) {
          const { data } = await axios.get(`${API}/orders/${orderId}`, { withCredentials: true })
          setOrder(data)
        }
        await fetchCart()
      } finally { setLoading(false) }
    }
    load()
  }, [sessionId, orderId])

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
    </div>
  )

  return (
    <div className="min-h-screen bg-background" data-testid="order-success-page">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-green-100 mb-6">
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
          <h1 className="font-heading text-4xl tracking-tight mb-2">Order Confirmed!</h1>
          <p className="text-muted-foreground">Thank you. We'll send updates as your order is prepared.</p>
        </div>

        {order && (
          <div className="border border-border/50 rounded-sm p-6 mb-8 bg-card">
            <div className="flex items-center justify-between mb-4">
              <p className="font-medium">Order #{order.order_id}</p>
              <span className={`text-xs px-2 py-1 rounded-sm ${order.payment_status === 'paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                {order.payment_status === 'paid' ? 'Paid' : 'Payment Pending'}
              </span>
            </div>
            <div className="space-y-3 mb-4">
              {order.items?.map(item => (
                <div key={item.product_id} className="flex gap-3">
                  <div className="h-14 w-14 rounded-sm overflow-hidden bg-muted flex-shrink-0">
                    <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.name}</p>
                    <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                  </div>
                  <p className="text-sm font-medium">{fmt(item.item_total)}</p>
                </div>
              ))}
            </div>
            <Separator className="my-4" />
            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{fmt(order.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Delivery ({order.delivery?.zone_name})</span><span>{fmt(order.delivery_fee)}</span></div>
            </div>
            <Separator className="my-4" />
            <div className="flex justify-between font-medium"><span>Total</span><span>{fmt(order.total)}</span></div>
            <div className="mt-4 p-3 bg-muted rounded-sm text-sm">
              <div className="flex items-center gap-2 mb-1"><Package className="h-4 w-4 text-muted-foreground" /><span className="font-medium">Delivery to</span></div>
              <p className="text-muted-foreground">{order.delivery?.address}, {order.delivery?.city}</p>
              <p className="text-muted-foreground">{order.delivery?.phone}</p>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <Button asChild className="flex-1 rounded-sm"><Link to="/products">Continue Shopping <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
          <Button asChild variant="outline" className="flex-1 rounded-sm"><Link to="/orders">View My Orders</Link></Button>
        </div>
      </div>
    </div>
  )
}

export default OrderSuccessPage
