import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import axios from 'axios'
import { API } from '../App.jsx'
import { Button, Skeleton } from '../components/ui.jsx'
import ProductCard from '../components/ProductCard.jsx'

const CATEGORIES = [
  { id: 'skincare',        name: 'Skincare',         img: 'https://images.pexels.com/photos/6800936/pexels-photo-6800936.jpeg',   span: 'md:col-span-2 md:row-span-2' },
  { id: 'makeup',          name: 'Makeup',            img: 'https://images.pexels.com/photos/7256092/pexels-photo-7256092.jpeg',   span: '' },
  { id: 'hair_extensions', name: 'Hair Extensions',   img: 'https://images.pexels.com/photos/14730878/pexels-photo-14730878.jpeg', span: '' },
  { id: 'fragrances',      name: 'Fragrances',        img: 'https://images.unsplash.com/photo-1739980296455-3f8d6051ca20',         span: '' },
  { id: 'body_care',       name: 'Body Care',         img: 'https://images.unsplash.com/photo-1760108249194-f9cafd970762',         span: '' },
]

const HomePage = () => {
  const [featured, setFeatured] = useState([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    axios.get(`${API}/products?featured=true&limit=6`)
      .then(r => setFeatured(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="bg-background">

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="relative min-h-[85vh] flex items-center overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="https://images.pexels.com/photos/33170458/pexels-photo-33170458.jpeg"
            alt="Elegant African woman with glowing skin"
            className="w-full h-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/60 to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="max-w-xl">
            <p className="text-xs tracking-[0.3em] uppercase text-primary font-medium mb-4">Premium Beauty • Nairobi</p>
            <h1 className="font-heading text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-none mb-6">
              Beauty That <br />Tells Your<br /><em className="not-italic text-primary">Story</em>
            </h1>
            <p className="text-muted-foreground text-lg leading-relaxed mb-8 max-w-md">
              Curated skincare, makeup, and haircare for the modern Kenyan woman. Delivered to your door.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="rounded-sm h-12 px-8 text-base" data-testid="hero-shop-btn">
                <Link to="/products">Shop Now <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button asChild variant="outline" className="rounded-sm h-12 px-8 text-base">
                <Link to="/products/skincare">Skincare</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Category Bento Grid ───────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-2">Shop by Category</p>
            <h2 className="font-heading text-3xl sm:text-4xl tracking-tight">Find Your Ritual</h2>
          </div>
          <Link to="/products" className="hidden sm:flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 auto-rows-[180px] md:auto-rows-[200px]">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              to={`/products/${cat.id}`}
              className={`relative overflow-hidden rounded-sm group ${cat.span}`}
              data-testid={`category-${cat.id}`}
            >
              <img src={cat.img} alt={cat.name} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 p-4">
                <p className="text-white font-medium">{cat.name}</p>
                <p className="text-white/70 text-xs mt-0.5 group-hover:text-white/90 transition-colors flex items-center gap-1">
                  Shop <ArrowRight className="h-3 w-3" />
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Featured Products ─────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-2">Handpicked</p>
            <h2 className="font-heading text-3xl sm:text-4xl tracking-tight">Bestsellers</h2>
          </div>
          <Link to="/products?featured=true" className="hidden sm:flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-[3/4] w-full" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 product-grid">
            {featured.map(p => <ProductCard key={p.product_id} product={p} />)}
          </div>
        )}
      </section>

      {/* ── USP Banner ───────────────────────────────────────────── */}
      <section className="bg-muted border-y border-border/50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { title: 'Nairobi Delivery', sub: 'KES 200 within the city' },
            { title: 'Nationwide',       sub: 'We deliver across Kenya' },
            { title: 'M-Pesa & Card',   sub: 'Pay your way, safely' },
            { title: '100% Authentic',  sub: 'Genuine beauty products' },
          ].map((item) => (
            <div key={item.title}>
              <p className="font-medium text-sm">{item.title}</p>
              <p className="text-xs text-muted-foreground mt-1">{item.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Testimonial ──────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="aspect-[4/5] rounded-sm overflow-hidden">
            <img
              src="https://images.pexels.com/photos/3484306/pexels-photo-3484306.jpeg"
              alt="Customer testimonial"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <p className="text-xs tracking-[0.25em] uppercase text-primary font-medium mb-6">What Our Customers Say</p>
            <blockquote className="font-heading text-3xl sm:text-4xl tracking-tight leading-snug mb-8">
              "Finally, a beauty store that understands Kenyan skin. The Glow Serum changed my skin in 3 weeks."
            </blockquote>
            <div>
              <p className="font-medium">Wanjiru M.</p>
              <p className="text-sm text-muted-foreground">Nairobi, Kenya</p>
            </div>
            <Button asChild className="mt-8 rounded-sm" data-testid="testimonial-shop-btn">
              <Link to="/products/skincare">Shop Skincare <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

    </div>
  )
}

export default HomePage
