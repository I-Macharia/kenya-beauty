import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Package, ShoppingBag, ChevronRight } from 'lucide-react'
import axios from 'axios'
import { API } from '../App.jsx'
import { Button, Badge, Skeleton } from '../components/ui.jsx'

const fmt    = (n) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(n)
const fmtDate = (d) => new Date(d).toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' })

const statusVariant = (s) => ({
  delivered:  'success',
  shipped:    'outline',
  processing: 'warning',
  cancelled:  'danger',
  pending:    'secondary',
}[s] || 'secondary')

const OrdersPage = () => {
  const [orders,  setOrders]  = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get(`${API}/orders`, { withCredentials: true })
      .then(r => setOrders(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-heading text-3xl mb-8">My Orders</h1>
      <div className="space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-32 w-full" />)}</div>
    </div>
  )

  if (!orders.length) return (
    <div className="min-h-screen flex items-center justify-center text-center px-4" data-testid="orders-page">
      <div>
        <ShoppingBag className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
        <h1 className="font-heading text-3xl mb-2">No Orders Yet</h1>
        <p className="text-muted-foreground mb-6">Start shopping to see your orders here.</p>
        <Button asChild className="rounded-sm"><Link to="/products">Start Shopping</Link></Button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background" data-testid="orders-page">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-heading text-3xl sm:text-4xl tracking-tight mb-8">My Orders</h1>
        <div className="space-y-4">
          {orders.map(order => (
            <div key={order.order_id} className="border border-border/50 rounded-sm p-4 sm:p-6 bg-card" data-testid={`order-${order.order_id}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium text-sm">{order.order_id}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{fmtDate(order.created_at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={statusVariant(order.order_status)} className="capitalize">{order.order_status}</Badge>
                  <Badge variant={order.payment_status === 'paid' ? 'success' : 'warning'}>
                    {order.payment_status === 'paid' ? 'Paid' : 'Pending'}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center gap-2 mb-4 overflow-x-auto">
                {order.items?.slice(0, 5).map(item => (
                  <div key={item.product_id} className="h-14 w-14 rounded-sm overflow-hidden bg-muted flex-shrink-0">
                    <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
                  </div>
                ))}
                {order.items?.length > 5 && (
                  <div className="h-14 w-14 rounded-sm bg-muted flex items-center justify-center flex-shrink-0 text-sm text-muted-foreground">
                    +{order.items.length - 5}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{order.items?.length} item{order.items?.length !== 1 ? 's' : ''}</p>
                  <p className="font-medium">{fmt(order.total)}</p>
                </div>
                <Button variant="ghost" size="sm" asChild className="group">
                  <Link to={`/order-success?order_id=${order.order_id}`}>
                    View Details <ChevronRight className="h-4 w-4 ml-1 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default OrdersPage
