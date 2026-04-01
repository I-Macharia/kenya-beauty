import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { Plus, Pencil, Trash2, Search, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { API } from '../../App.jsx'
import { AdminLayout } from './AdminDashboard.jsx'
import { Button, Input, Label, Badge, Dialog, DialogContent, DialogHeader, DialogTitle, Skeleton } from '../../components/ui.jsx'

const fmt = (n) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(n)

const CATEGORIES = ['skincare','makeup','haircare','fragrances','body_care','hair_extensions']

const emptyForm = { name:'', description:'', price:'', category:'skincare', image_url:'', stock:'', featured: false }

const AdminProducts = () => {
  const [products, setProducts] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [saving,   setSaving]   = useState(false)
  const [search,   setSearch]   = useState('')
  const [open,     setOpen]     = useState(false)
  const [editing,  setEditing]  = useState(null)   // null = create, object = edit
  const [form,     setForm]     = useState(emptyForm)

  const load = async () => {
    try {
      const { data } = await axios.get(`${API}/admin/products`, { withCredentials: true })
      setProducts(data)
    } catch { toast.error('Failed to load products') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const openCreate = () => { setEditing(null); setForm(emptyForm); setOpen(true) }
  const openEdit   = (p)  => { setEditing(p); setForm({ name: p.name, description: p.description, price: p.price, category: p.category, image_url: p.image_url, stock: p.stock, featured: p.featured }); setOpen(true) }

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const body = { ...form, price: parseFloat(form.price), stock: parseInt(form.stock) }
      if (editing) {
        await axios.put(`${API}/admin/products/${editing.product_id}`, body, { withCredentials: true })
        toast.success('Product updated')
      } else {
        await axios.post(`${API}/admin/products`, body, { withCredentials: true })
        toast.success('Product created')
      }
      setOpen(false)
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Save failed')
    } finally { setSaving(false) }
  }

  const handleDelete = async (product_id, name) => {
    if (!confirm(`Delete "${name}"?`)) return
    try {
      await axios.delete(`${API}/admin/products/${product_id}`, { withCredentials: true })
      toast.success('Product deleted')
      load()
    } catch { toast.error('Delete failed') }
  }

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <AdminLayout title="Products">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} data-testid="product-search" />
        </div>
        <Button className="rounded-sm shrink-0" onClick={openCreate} data-testid="add-product-btn">
          <Plus className="h-4 w-4 mr-1.5" /> Add Product
        </Button>
      </div>

      {/* Table */}
      <div className="border border-border rounded-sm bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 border-b border-border">
              <tr>
                <th className="text-left p-4 font-medium text-muted-foreground">Product</th>
                <th className="text-left p-4 font-medium text-muted-foreground hidden sm:table-cell">Category</th>
                <th className="text-left p-4 font-medium text-muted-foreground">Price</th>
                <th className="text-left p-4 font-medium text-muted-foreground hidden md:table-cell">Stock</th>
                <th className="text-right p-4 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? [1,2,3,4].map(i => (
                <tr key={i}><td colSpan={5} className="p-4"><Skeleton className="h-8" /></td></tr>
              )) : filtered.map(p => (
                <tr key={p.product_id} className="hover:bg-secondary/30 transition-colors" data-testid={"product-row-" + p.product_id}>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img src={p.image_url} alt={p.name} className="h-10 w-10 rounded-sm object-cover bg-muted flex-shrink-0" />
                      <div>
                        <p className="font-medium">{p.name}</p>
                        {p.featured && <Badge variant="secondary" className="text-[10px] mt-0.5">Featured</Badge>}
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-muted-foreground capitalize hidden sm:table-cell">{p.category.replace('_',' ')}</td>
                  <td className="p-4 font-medium tabular-nums">{fmt(p.price)}</td>
                  <td className="p-4 hidden md:table-cell">
                    <span className={p.stock === 0 ? 'text-red-400' : p.stock < 10 ? 'text-yellow-400' : 'text-green-400'}>{p.stock}</span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)} data-testid={"edit-" + p.product_id}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:text-red-500" onClick={() => handleDelete(p.product_id, p.name)} data-testid={"delete-" + p.product_id}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No products found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Product' : 'New Product'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 mt-2">
            <div>
              <Label>Name *</Label>
              <Input className="mt-1" value={form.name} onChange={set('name')} required />
            </div>
            <div>
              <Label>Description *</Label>
              <textarea className="flex w-full rounded-sm border border-border bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary min-h-[80px] mt-1" value={form.description} onChange={set('description')} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Price (KES) *</Label>
                <Input className="mt-1" type="number" min="0" step="1" value={form.price} onChange={set('price')} required />
              </div>
              <div>
                <Label>Stock *</Label>
                <Input className="mt-1" type="number" min="0" value={form.stock} onChange={set('stock')} required />
              </div>
            </div>
            <div>
              <Label>Category *</Label>
              <select className="flex h-10 w-full rounded-sm border border-border bg-transparent px-3 py-2 text-sm mt-1 focus:outline-none focus:ring-1 focus:ring-primary" value={form.category} onChange={set('category')}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c.replace('_',' ')}</option>)}
              </select>
            </div>
            <div>
              <Label>Image URL *</Label>
              <Input className="mt-1" value={form.image_url} onChange={set('image_url')} placeholder="https://..." required />
              {form.image_url && <img src={form.image_url} alt="preview" className="mt-2 h-24 w-24 object-cover rounded-sm bg-muted" />}
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.featured} onChange={set('featured')} className="h-4 w-4 accent-primary" />
              <span className="text-sm">Featured product</span>
            </label>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" className="flex-1 rounded-sm" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" className="flex-1 rounded-sm" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? 'Save Changes' : 'Create Product'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  )
}

export default AdminProducts
