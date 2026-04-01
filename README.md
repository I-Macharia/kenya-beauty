# Kenya Beauty Store

E-commerce platform for a Kenyan beauty & cosmetics shop.
Full-stack: FastAPI + MongoDB backend, React + Vite + TailwindCSS frontend, PWA-ready.

---

## Features

- Product catalog — 6 categories (Skincare, Makeup, Haircare, Fragrances, Body Care, Hair Extensions)
- Shopping cart (slide-over drawer, session-persisted)
- Checkout with flat-rate delivery zones (Within Nairobi / Outside Nairobi / Rest of Kenya)
- M-Pesa STK Push payments (Safaricom Daraja API)
- Stripe card payments
- JWT auth + Google OAuth
- Admin dashboard — products, orders, status management, revenue stats
- PWA — installable on iOS and Android, offline shell via service worker
- Mobile-first bottom nav

---

## Local Development

### Prerequisites
- Python 3.11+
- Node 20+
- MongoDB running locally (or a free Atlas cluster)

### 1. Backend

```bash
cd backend
cp .env.example .env        # fill in values
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn server:app --reload --port 8000
```

Backend runs at http://localhost:8000
API docs at http://localhost:8000/docs

**First-run seed:** On startup the server seeds:
- Admin user: `admin@kenyabeauty.co.ke` / `Admin@Kenya2026!` (or whatever you set in `.env`)
- 10 sample products across all categories

### 2. Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Storefront at http://localhost:3000
Vite proxies `/api/*` → `http://localhost:8000` automatically.

---

## Docker (full stack)

```bash
cp backend/.env.example backend/.env   # edit values
docker compose up --build
```

- Storefront: http://localhost:3000
- API:        http://localhost:8000
- Mongo:      localhost:27017

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `MONGO_URL` | ✅ | MongoDB connection string |
| `DB_NAME` | ✅ | Database name (`kenya_beauty`) |
| `JWT_SECRET` | ✅ | Random hex string — `python -c "import secrets; print(secrets.token_hex(32))"` |
| `FRONTEND_URL` | ✅ | Frontend origin for Google OAuth redirect |
| `CORS_ORIGINS` | ✅ | Comma-separated allowed origins |
| `ADMIN_EMAIL` | optional | Seeds admin account (default: `admin@kenyabeauty.co.ke`) |
| `ADMIN_PASSWORD` | optional | Seeds admin password |
| `STRIPE_SECRET_KEY` | optional | `sk_test_...` from Stripe dashboard |
| `STRIPE_WEBHOOK_SECRET` | optional | From Stripe webhook config |
| `MPESA_CONSUMER_KEY` | optional | Daraja API consumer key |
| `MPESA_CONSUMER_SECRET` | optional | Daraja API consumer secret |
| `MPESA_SHORTCODE` | optional | Business shortcode (sandbox default: `174379`) |
| `MPESA_PASSKEY` | optional | Daraja passkey |
| `MPESA_ENV` | optional | `sandbox` or `production` |
| `MPESA_CALLBACK_URL` | optional | Public URL for M-Pesa callback |
| `GOOGLE_CLIENT_ID` | optional | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | optional | Google OAuth client secret |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL. Leave empty in dev (Vite proxy handles it). Set in production e.g. `https://api.yourdomain.com/api` |

---

## Deployment

### Option A — Railway (recommended, free tier available)

**Backend:**
1. Push to GitHub
2. New project → Deploy from repo → select `backend/` as root
3. Add env variables from `.env.example`
4. Add a MongoDB plugin or use Atlas free tier

**Frontend:**
1. New service → select `frontend/` as root
2. Set `VITE_API_URL` to your Railway backend URL + `/api`
3. Railway auto-detects Vite and builds

### Option B — Render

**Backend:** New Web Service → Python → Build command: `pip install -r requirements.txt` → Start: `uvicorn server:app --host 0.0.0.0 --port $PORT`

**Frontend:** New Static Site → Build: `npm run build` → Publish dir: `dist`

---

## M-Pesa Setup (Daraja Sandbox → Production)

1. Register at https://developer.safaricom.co.ke
2. Create an app → get Consumer Key and Secret
3. Set `MPESA_ENV=sandbox` for testing (uses Safaricom test numbers)
4. For production: change to `MPESA_ENV=production`, update shortcode and passkey
5. Set `MPESA_CALLBACK_URL` to a publicly reachable HTTPS endpoint
   - For local dev testing: use `ngrok http 8000` and set the ngrok URL

**Test M-Pesa numbers (sandbox):** `254708374149`

---

## Admin Access

Default credentials (seeded on first run):
- Email: `admin@kenyabeauty.co.ke`
- Password: `Admin@Kenya2026!`

**Change these in `backend/.env` before deploying.**

Admin dashboard at `/admin` — dark theme, separate from storefront.

---

## Project Structure

```
kenya-beauty/
├── backend/
│   ├── server.py           # All FastAPI routes (auth, products, cart, orders, payments, admin)
│   ├── requirements.txt
│   ├── .env.example
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── App.jsx             # AuthContext, CartContext, all routes
│   │   ├── components/
│   │   │   ├── ui.jsx          # All shared UI primitives
│   │   │   ├── Header.jsx
│   │   │   ├── MobileNav.jsx
│   │   │   ├── CartDrawer.jsx
│   │   │   └── ProductCard.jsx
│   │   └── pages/
│   │       ├── HomePage.jsx
│   │       ├── ProductsPage.jsx
│   │       ├── ProductDetailPage.jsx
│   │       ├── CheckoutPage.jsx
│   │       ├── OrderSuccessPage.jsx
│   │       ├── OrdersPage.jsx
│   │       ├── LoginPage.jsx        # also exports RegisterPage
│   │       ├── ProfilePage.jsx
│   │       ├── AuthCallback.jsx
│   │       └── admin/
│   │           ├── AdminDashboard.jsx   # also exports AdminLayout
│   │           ├── AdminProducts.jsx
│   │           └── AdminOrders.jsx
│   ├── public/
│   │   ├── manifest.json
│   │   └── sw.js
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── .env.example
│   └── Dockerfile
├── docker-compose.yml
├── .gitignore
└── README.md
```
