import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import axios from 'axios'
import { API } from '../../App.jsx'
import { LayoutDashboard, Package, ShoppingCart, Users, TrendingUp, Clock, ArrowRight } from 'lucide-react'
import { Skeleton } from '../../components/ui.jsx'

const fmt = (n) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(n)

export const AdminLayout = ({ children, title }) => {
  const location = useLocation()
  const navItems = [
    { path: '/admin',          icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/admin/products', icon: Package,         label: 'Products' },
    { path: '/admin/orders',   icon: ShoppingCart,    label: 'Orders' },
  ]
  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 border-r border-border hidden md:flex flex-col p-4">
        <Link to="/" className="font-body text-lg font-semibold mb-8 mt-2 block hover:text-primary transition-colors">
          Kenya Beauty
        </Link>
        <nav className="space-y-1 flex-1">
          {navItems.map(item => {
            const active = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={"flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm transition-colors " + (active ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary text-muted-foreground hover:text-foreground')}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>
        <Link to="/" className="text-xs text-muted-foreground hover:text-foreground mt-4">← Back to Store</Link>
      </aside>

      {/* Main */}
      <main className="flex-1 p-4 lg:p-8 overflow-auto">
        {/* Mobile nav */}
        <div className="flex items-center gap-4 mb-6 md:hidden">
          {navItems.map(item => (
            <Link key={item.path} to={item.path} className={"text-xs " + (location.pathname === item.path ? 'text-primary font-medium' : 'text-muted-foreground')}>
              {item.label}
            </Link>
          ))}
        </div>
        <h1 className="font-body text-2xl font-semibold mb-6">{title}</h1>
        {children}
      </main>
    </div>
  )
}

const StatCard = ({ icon: Icon, label, value, sub, color = 'text-primary' }) => (
  <div className="border border-border rounded-sm p-5 bg-card">
    <div className="flex items-start justify-between mb-3">
      <div className={"p-2 rounded-sm bg-secondary"}><Icon className={"h-4 w-4 " + color} /></div>
    </div>
    <p className="text-2xl font-semibold tabular-nums">{value}</p>
    <p className="text-sm text-muted-foreground">{label}</p>
    {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
  </div>
)

const AdminDashboard = () => {
  const [stats,   setStats]   = useState(null)
  const [orders,  setOrders]  = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/admin/stats`,  { withCredentials: true }),
      axios.get(`${API}/admin/orders?limit=5`, { withCredentials: true }),
    ]).then(([s, o]) => {
      setStats(s.data)
      setOrders(o.data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const statusColor = (s) => ({
    pending:    'bg-yellow-500/20 text-yellow-400',
    processing: 'bg-blue-500/20 text-blue-400',
    shipped:    'bg-purple-500/20 text-purple-400',
    delivered:  'bg-green-500/20 text-green-400',
    cancelled:  'bg-red-500/20 text-red-400',
  }[s] || 'bg-muted text-muted-foreground')

  return (
    <AdminLayout title="Dashboard">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {loading ? [1,2,3,4].map(i => <Skeleton key={i} className="h-32 rounded-sm" />) : <>
          <StatCard icon={TrendingUp}    label="Total Revenue"   value={fmt(stats?.total_revenue || 0)}  color="text-green-400" />
          <StatCard icon={ShoppingCart}  label="Total Orders"    value={stats?.total_orders || 0} />
          <StatCard icon={Package}       label="Products"        value={stats?.total_products || 0} />
          <StatCard icon={Clock}         label="Pending Orders"  value={stats?.pending_orders || 0}  color="text-yellow-400" />
        </>}
      </div>

      {/* Recent orders */}
      <div className="border border-border rounded-sm bg-card">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-medium">Recent Orders</h2>
          <Link to="/admin/orders" className="text-sm text-primary flex items-center gap-1 hover:underline">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="divide-y divide-border">
          {loading ? [1,2,3].map(i => <div key={i} className="p-4"><Skeleton className="h-8" /></div>) :
            orders.length === 0 ? (
              <p className="p-6 text-center text-muted-foreground text-sm">No orders yet</p>
            ) : orders.map(order => (
              <div key={order.order_id} className="flex items-center justify-between p-4 text-sm">
                <div>
                  <p className="font-medium">{order.order_id}</p>
                  <p className="text-muted-foreground text-xs">{new Date(order.created_at).toLocaleDateString('en-KE', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={"text-xs px-2 py-0.5 rounded-sm capitalize " + statusColor(order.order_status)}>{order.order_status}</span>
                  <span className="font-medium tabular-nums">{fmt(order.total)}</span>
                </div>
              </div>
            ))
          }
        </div>
      </div>
    </AdminLayout>
  )
}

export default AdminDashboard
