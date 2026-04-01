import React, { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal } from 'lucide-react'
import axios from 'axios'
import { API } from '../App.jsx'
import { Input, Button, Select, SelectTrigger, SelectValue, SelectContent, SelectItem, Skeleton } from '../components/ui.jsx'
import ProductCard from '../components/ProductCard.jsx'

const CATEGORIES = [
  { id: '',               name: 'All Products' },
  { id: 'skincare',       name: 'Skincare' },
  { id: 'makeup',         name: 'Makeup' },
  { id: 'haircare',       name: 'Haircare' },
  { id: 'fragrances',     name: 'Fragrances' },
  { id: 'body_care',      name: 'Body Care' },
  { id: 'hair_extensions',name: 'Hair Extensions' },
]

const SORTS = [
  { id: 'default',      name: 'Featured' },
  { id: 'price_asc',   name: 'Price: Low to High' },
  { id: 'price_desc',  name: 'Price: High to Low' },
  { id: 'name_asc',    name: 'Name: A–Z' },
]

const ProductsPage = () => {
  const { category: urlCategory } = useParams()
  const [searchParams]  = useSearchParams()
  const [products, setProducts] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [search,   setSearch]   = useState('')
  const [sort,     setSort]     = useState('default')
  const activeCategory = urlCategory || ''

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (activeCategory)   params.set('category', activeCategory)
    if (searchParams.get('featured')) params.set('featured', 'true')

    axios.get(`${API}/products?${params}`)
      .then(r => setProducts(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [activeCategory, searchParams])

  const filtered = products
    .filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sort === 'price_asc')  return a.price - b.price
      if (sort === 'price_desc') return b.price - a.price
      if (sort === 'name_asc')   return a.name.localeCompare(b.name)
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0)
    })

  const currentCat = CATEGORIES.find(c => c.id === activeCategory)

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <div className="mb-8">
          <p className="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-1">Our Collection</p>
          <h1 className="font-heading text-3xl sm:text-4xl tracking-tight">
            {currentCat?.name || 'All Products'}
          </h1>
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-6 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none">
          {CATEGORIES.map(cat => (
            <a
              key={cat.id}
              href={cat.id ? `/products/${cat.id}` : '/products'}
              className={`flex-shrink-0 px-4 py-2 rounded-sm text-sm transition-colors ${
                activeCategory === cat.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/70'
              }`}
              data-testid={`cat-tab-${cat.id || 'all'}`}
            >
              {cat.name}
            </a>
          ))}
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
              data-testid="product-search"
            />
          </div>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-full sm:w-[200px]" data-testid="sort-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-[3/4] w-full" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24">
            <SlidersHorizontal className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-lg font-medium mb-2">No products found</p>
            <p className="text-sm text-muted-foreground">Try adjusting your search or filters.</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground mb-6">{filtered.length} products</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 product-grid" data-testid="products-grid">
              {filtered.map(p => <ProductCard key={p.product_id} product={p} />)}
            </div>
          </>
        )}

      </div>
    </div>
  )
}

export default ProductsPage
