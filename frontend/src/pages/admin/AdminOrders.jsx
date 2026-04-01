import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Search, Eye, Loader2, X } from 'lucide-react'
import { toast } from 'sonner'
import { API } from '../../App.jsx'
import { AdminLayout } from './AdminDashboard.jsx'
import { Button, Input, Badge, Dialog, DialogContent, DialogHeader, DialogTitle, Separator, Skeleton } from '../../components/ui.jsx'

const fmt    = (n) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(n)
const fmtDt  = (d) => new Date(d).toLocaleDateString('en-KE', { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })

const ORDER_STATUSES = ['pending','processing','shipped','delivered','cancelled']

const statusColor = (s) => ({
  pending:    'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  processing: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  shipped:    'bg-purple-500/15 text-purple-400 border-purple-500/30',
  delivered:  'bg-green-500/15 text-green-400 border-green-500/30',
  cancelled:  'bg-red-500/15 text-red-400 border-red-500/30',
}[s] || 'bg-muted text-muted-foreground border-border')

const AdminOrders = () => {
  const [orders,   setOrders]   = useState([])
  const [loading,  setLoading]  = useState(true)
  const [saving,   setSaving]   = useState(false)
  const [search,   setSearch]   = useState('')
  const [filter,   setFilter]   = useState('all')
  const [selected, setSelected] = useState(null)

  const load = async () => {
    try {
      const params = filter !== 'all' ? `?status=${filter}` : ''
      const { data } = await axios.get(`${API}/admin/orders${params}`, { withCredentials: true })
      setOrders(data)
    } catch { toast.error('Failed to load orders') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [filter])

  const updateStatus = async (order_id, status) => {
    setSaving(true)
    try {
      await axios.put(`${API}/admin/orders/${order_id}/status?status=${status}`, {}, { withCredentials: true })
      toast.success('Status updated')
      if (selected?.order_id === order_id) setSelected(s => ({ ...s, order_status: status }))
      load()
    } catch { toast.error('Update failed') }
    finally { setSaving(false) }
  }

  const filtered = orders.filter(o =>
    o.order_id.toLowerCase().includes(search.toLowerCase()) ||
    (o.delivery?.phone || '').includes(search) ||
    (o.delivery?.city || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <AdminLayout title="Orders">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by order ID, phone, city..." value={search} onChange={e => setSearch(e.target.value)} data-testid="order-search" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all',...ORDER_STATUSES].map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={"text-xs px-3 py-1.5 rounded-sm border capitalize transition-colors " + (filter === s ? 'bg-primary text-primary-foreground border-primary' : 'border-border text-muted-foreground hover:text-foreground')}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="border border-border rounded-sm bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 border-b border-border">
              <tr>
                <th className="text-left p-4 font-medium text-muted-foreground">Order</th>
                <th className="text-left p-4 font-medium text-muted-foreground hidden sm:table-cell">Date</th>
                <th className="text-left p-4 font-medium text-muted-foreground">Total</th>
                <th className="text-left p-4 font-medium text-muted-foreground">Status</th>
                <th className="text-left p-4 font-medium text-muted-foreground hidden md:table-cell">Payment</th>
                <th className="text-right p-4 font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? [1,2,3].map(i => (
                <tr key={i}><td colSpan={6} className="p-4"><Skeleton className="h-8" /></td></tr>
              )) : filtered.map(o => (
                <tr key={o.order_id} className="hover:bg-secondary/30 transition-colors" data-testid={"order-row-" + o.order_id}>
                  <td className="p-4">
                    <p className="font-medium">{o.order_id}</p>
                    <p className="text-xs text-muted-foreground">{o.delivery?.city}</p>
                  </td>
                  <td className="p-4 text-muted-foreground text-xs hidden sm:table-cell">{fmtDt(o.created_at)}</td>
                  <td className="p-4 font-medium tabular-nums">{fmt(o.total)}</td>
                  <td className="p-4">
                    <span className={"text-xs px-2 py-0.5 rounded-sm capitalize border " + statusColor(o.order_status)}>{o.order_status}</span>
                  </td>
                  <td className="p-4 hidden md:table-cell">
                    <span className={"text-xs px-2 py-0.5 rounded-sm " + (o.payment_status === 'paid' ? 'text-green-400 bg-green-500/15' : 'text-yellow-400 bg-yellow-500/15')}>{o.payment_status}</span>
                  </td>
                  <td className="p-4 text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelected(o)} data-testid={"view-order-" + o.order_id}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No orders found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Order {selected?.order_id}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 mt-2 text-sm">
              {/* Items */}
              <div className="space-y-3">
                {selected.items?.map(item => (
                  <div key={item.product_id} className="flex gap-3">
                    <img src={item.image_url} alt={item.name} className="h-12 w-12 rounded-sm object-cover bg-muted flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{item.name}</p>
                      <p className="text-muted-foreground">Qty: {item.quantity} × {fmt(item.price)}</p>
                    </div>
                    <p className="font-medium">{fmt(item.item_total)}</p>
                  </div>
                ))}
              </div>
              <Separator />
              {/* Totals */}
              <div className="space-y-1">
                <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{fmt(selected.subtotal)}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>Delivery ({selected.delivery?.zone_name})</span><span>{fmt(selected.delivery_fee)}</span></div>
                <div className="flex justify-between font-medium text-base"><span>Total</span><span>{fmt(selected.total)}</span></div>
              </div>
              <Separator />
              {/* Delivery */}
              <div>
                <p className="font-medium mb-1">Delivery Details</p>
                <p className="text-muted-foreground">{selected.delivery?.address}, {selected.delivery?.city}</p>
                <p className="text-muted-foreground">{selected.delivery?.phone}</p>
                {selected.delivery?.notes && <p className="text-muted-foreground italic mt-1">{selected.delivery.notes}</p>}
              </div>
              <Separator />
              {/* Status update */}
              <div>
                <p className="font-medium mb-2">Update Status</p>
                <div className="flex flex-wrap gap-2">
                  {ORDER_STATUSES.map(s => (
                    <button
                      key={s}
                      onClick={() => updateStatus(selected.order_id, s)}
                      disabled={saving || selected.order_status === s}
                      className={"text-xs px-3 py-1.5 rounded-sm border capitalize transition-colors disabled:opacity-50 " + (selected.order_status === s ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-secondary')}
                    >
                      {saving && selected.order_status !== s ? <Loader2 className="h-3 w-3 animate-spin" /> : s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  )
}

export default AdminOrders
