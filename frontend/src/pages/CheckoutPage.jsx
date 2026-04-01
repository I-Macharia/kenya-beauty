import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Loader2, Smartphone, CreditCard, CheckCircle } from 'lucide-react'
import axios from 'axios'
import { toast } from 'sonner'
import { API, useCart, useAuth } from '../App.jsx'
import { Button, Input, Label, RadioGroup, RadioGroupItem, Separator, Skeleton } from '../components/ui.jsx'

const fmt = (n) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', minimumFractionDigits: 0 }).format(n)

const ZONES = [
  { id: 'nairobi',         name: 'Within Nairobi',  fee: 200, desc: '1–2 business days' },
  { id: 'outside_nairobi', name: 'Outside Nairobi', fee: 500, desc: '2–4 business days' },
  { id: 'rest_of_kenya',   name: 'Rest of Kenya',   fee: 800, desc: '3–5 business days' },
]

const CheckoutPage = () => {
  const navigate = useNavigate()
  const { cart, clearCart, fetchCart } = useCart()
  const { user } = useAuth()

  const [step,    setStep]    = useState(1)  // 1=delivery, 2=payment
  const [loading, setLoading] = useState(false)
  const [order,   setOrder]   = useState(null)
  const [mpesaStatus, setMpesaStatus] = useState(null)

  const [zone,    setZone]    = useState('nairobi')
  const [address, setAddress] = useState('')
  const [city,    setCity]    = useState('')
  const [phone,   setPhone]   = useState(user?.phone || '')
  const [notes,   setNotes]   = useState('')

  const [payment, setPayment] = useState('mpesa')
  const [mpesaPhone, setMpesaPhone] = useState(user?.phone || '')

  useEffect(() => { fetchCart() }, [])

  const selectedZone = ZONES.find(z => z.id === zone)
  const subtotal     = cart.total || 0
  const deliveryFee  = selectedZone?.fee || 0
  const total        = subtotal + deliveryFee

  // Step 1 — place order
  const handlePlaceOrder = async (e) => {
    e.preventDefault()
    if (!address.trim() || !city.trim() || !phone.trim()) {
      toast.error('Please fill in all delivery details')
      return
    }
    setLoading(true)
    try {
      const { data } = await axios.post(`${API}/orders`, {
        delivery: { zone, address, city, phone, notes },
        payment_method: payment,
      }, { withCredentials: true })
      setOrder(data)
      setStep(2)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to place order')
    } finally { setLoading(false) }
  }

  // Step 2 — M-Pesa initiate
  const handleMpesa = async () => {
    if (!mpesaPhone.match(/^254\d{9}$/)) {
      toast.error('Enter phone in format: 254XXXXXXXXX')
      return
    }
    setLoading(true)
    setMpesaStatus('pending')
    try {
      const { data } = await axios.post(`${API}/payments/mpesa/initiate`, {
        phone_number: mpesaPhone,
        order_id: order.order_id,
      }, { withCredentials: true })

      if (data.ResponseCode === '0') {
        toast.success('STK Push sent! Check your phone for the M-Pesa prompt.')
        await clearCart()
        // Poll for payment status
        let attempts = 0
        const poll = setInterval(async () => {
          attempts++
          const { data: status } = await axios.get(`${API}/payments/mpesa/status/${order.order_id}`)
          if (status.payment_status === 'paid') {
            clearInterval(poll)
            navigate(`/order-success?order_id=${order.order_id}`)
          } else if (attempts > 20 || status.payment_status === 'failed') {
            clearInterval(poll)
            setMpesaStatus('timeout')
            setLoading(false)
          }
        }, 5000)
      } else {
        toast.error('M-Pesa request failed. Try again.')
        setMpesaStatus(null)
        setLoading(false)
      }
    } catch {
      toast.error('M-Pesa error. Please try again.')
      setMpesaStatus(null)
      setLoading(false)
    }
  }

  // Step 2 — Stripe
  const handleStripe = async () => {
    setLoading(true)
    try {
      const { data } = await axios.post(`${API}/payments/stripe/create-session`, {
        order_id: order.order_id,
        origin_url: window.location.origin,
      }, { withCredentials: true })
      await clearCart()
      window.location.href = data.url
    } catch {
      toast.error('Stripe checkout failed. Try again.')
      setLoading(false)
    }
  }

  if (!cart.items?.length && !order) return (
    <div className="min-h-screen flex items-center justify-center text-center px-4">
      <div>
        <p className="text-lg font-medium mb-4">Your cart is empty</p>
        <Button asChild><Link to="/products">Browse Products</Link></Button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background" data-testid="checkout-page">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        <Link to="/products" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Continue Shopping
        </Link>

        <div className="grid lg:grid-cols-[1fr_360px] gap-10">

          {/* Left — Form */}
          <div>
            {/* Progress */}
            <div className="flex items-center gap-3 mb-8">
              {['Delivery', 'Payment'].map((s, i) => (
                <React.Fragment key={s}>
                  <div className="flex items-center gap-2">
                    <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${step > i + 1 ? 'bg-green-500 text-white' : step === i + 1 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                      {step > i + 1 ? <CheckCircle className="h-4 w-4" /> : i + 1}
                    </div>
                    <span className={`text-sm ${step === i + 1 ? 'font-medium' : 'text-muted-foreground'}`}>{s}</span>
                  </div>
                  {i === 0 && <div className="flex-1 h-px bg-border" />}
                </React.Fragment>
              ))}
            </div>

            {/* Step 1 — Delivery */}
            {step === 1 && (
              <form onSubmit={handlePlaceOrder} className="space-y-6" data-testid="delivery-form">
                <div>
                  <h2 className="font-heading text-2xl tracking-tight mb-4">Delivery Details</h2>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <Label>Street Address *</Label>
                      <Input className="mt-1" value={address} onChange={e => setAddress(e.target.value)} placeholder="e.g. Tom Mboya Street, CBD" required data-testid="address-input" />
                    </div>
                    <div>
                      <Label>City / Town *</Label>
                      <Input className="mt-1" value={city} onChange={e => setCity(e.target.value)} placeholder="e.g. Nairobi" required data-testid="city-input" />
                    </div>
                    <div>
                      <Label>Phone Number *</Label>
                      <Input className="mt-1" value={phone} onChange={e => setPhone(e.target.value)} placeholder="0712345678" required data-testid="phone-input" />
                    </div>
                    <div className="sm:col-span-2">
                      <Label>Delivery Notes (optional)</Label>
                      <Input className="mt-1" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Landmark, instructions for the courier..." data-testid="notes-input" />
                    </div>
                  </div>
                </div>

                {/* Delivery Zone */}
                <div>
                  <h3 className="font-medium mb-3">Delivery Zone</h3>
                  <RadioGroup value={zone} onValueChange={setZone} className="space-y-3">
                    {ZONES.map(z => (
                      <label
                        key={z.id}
                        htmlFor={z.id}
                        className={`flex items-center justify-between p-4 rounded-sm border cursor-pointer transition-colors ${zone === z.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                        data-testid={`zone-${z.id}`}
                      >
                        <div className="flex items-center gap-3">
                          <RadioGroupItem value={z.id} id={z.id} />
                          <div>
                            <p className="font-medium text-sm">{z.name}</p>
                            <p className="text-xs text-muted-foreground">{z.desc}</p>
                          </div>
                        </div>
                        <span className="font-medium text-sm">{fmt(z.fee)}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </div>

                {/* Payment Method */}
                <div>
                  <h3 className="font-medium mb-3">Payment Method</h3>
                  <RadioGroup value={payment} onValueChange={setPayment} className="grid grid-cols-2 gap-3">
                    {[
                      { id: 'mpesa',  icon: Smartphone, label: 'M-Pesa' },
                      { id: 'stripe', icon: CreditCard, label: 'Card' },
                    ].map(m => (
                      <label
                        key={m.id}
                        htmlFor={`pay-${m.id}`}
                        className={`flex items-center gap-3 p-4 rounded-sm border cursor-pointer transition-colors ${payment === m.id ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
                      >
                        <RadioGroupItem value={m.id} id={`pay-${m.id}`} />
                        <m.icon className="h-4 w-4" />
                        <span className="font-medium text-sm">{m.label}</span>
                      </label>
                    ))}
                  </RadioGroup>
                </div>

                <Button type="submit" className="w-full h-12 text-base rounded-sm" disabled={loading} data-testid="continue-to-payment-btn">
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Continue to Payment'}
                </Button>
              </form>
            )}

            {/* Step 2 — Payment */}
            {step === 2 && order && (
              <div data-testid="payment-step">
                <h2 className="font-heading text-2xl tracking-tight mb-6">Complete Payment</h2>
                <div className="p-4 bg-muted rounded-sm mb-6 text-sm">
                  <p className="font-medium mb-1">Order #{order.order_id}</p>
                  <p className="text-muted-foreground">{order.delivery?.address}, {order.delivery?.city}</p>
                  <p className="text-muted-foreground">{selectedZone?.name} — {fmt(deliveryFee)}</p>
                </div>

                {payment === 'mpesa' && (
                  <div className="space-y-4">
                    <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-sm text-sm">
                      <Smartphone className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-green-800">Pay via M-Pesa STK Push</p>
                        <p className="text-green-700 mt-0.5">We'll send a payment prompt to your phone. Enter your M-Pesa PIN to confirm.</p>
                      </div>
                    </div>
                    <div>
                      <Label>M-Pesa Phone Number</Label>
                      <Input
                        className="mt-1"
                        value={mpesaPhone}
                        onChange={e => setMpesaPhone(e.target.value)}
                        placeholder="254712345678"
                        data-testid="mpesa-phone-input"
                      />
                      <p className="text-xs text-muted-foreground mt-1">Format: 254XXXXXXXXX (12 digits, starting with 254)</p>
                    </div>
                    {mpesaStatus === 'pending' && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 bg-muted rounded-sm">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Waiting for M-Pesa confirmation...
                      </div>
                    )}
                    {mpesaStatus === 'timeout' && (
                      <p className="text-sm text-red-500">Payment not confirmed. Please try again or use card payment.</p>
                    )}
                    <Button className="w-full h-12 text-base rounded-sm bg-green-600 hover:bg-green-700" onClick={handleMpesa} disabled={loading || mpesaStatus === 'pending'} data-testid="pay-mpesa-btn">
                      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : `Pay ${fmt(total)} via M-Pesa`}
                    </Button>
                  </div>
                )}

                {payment === 'stripe' && (
                  <div className="space-y-4">
                    <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-sm text-sm">
                      <CreditCard className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-blue-800">Pay via Card (Stripe)</p>
                        <p className="text-blue-700 mt-0.5">You'll be redirected to Stripe's secure checkout. Visa, Mastercard accepted.</p>
                      </div>
                    </div>
                    <Button className="w-full h-12 text-base rounded-sm" onClick={handleStripe} disabled={loading} data-testid="pay-stripe-btn">
                      {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : `Pay ${fmt(total)} via Card`}
                    </Button>
                  </div>
                )}

                <button onClick={() => setStep(1)} className="mt-4 text-sm text-muted-foreground hover:text-foreground underline underline-offset-2">
                  ← Edit delivery details
                </button>
              </div>
            )}
          </div>

          {/* Right — Order Summary */}
          <div className="lg:sticky lg:top-24 h-fit">
            <div className="border border-border/50 rounded-sm p-6 bg-card">
              <h3 className="font-medium mb-4">Order Summary</h3>
              <div className="space-y-3 mb-4">
                {cart.items?.map(item => (
                  <div key={item.product_id} className="flex gap-3">
                    <div className="h-14 w-14 rounded-sm overflow-hidden bg-muted flex-shrink-0">
                      <img src={item.product?.image_url} alt={item.product?.name} className="h-full w-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-tight truncate">{item.product?.name}</p>
                      <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium">{fmt(item.subtotal)}</p>
                  </div>
                ))}
              </div>
              <Separator className="my-4" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{fmt(subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Delivery ({selectedZone?.name})</span><span>{fmt(deliveryFee)}</span></div>
              </div>
              <Separator className="my-4" />
              <div className="flex justify-between font-medium">
                <span>Total</span><span>{fmt(total)}</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

export default CheckoutPage
