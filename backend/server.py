from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response
from fastapi.responses import RedirectResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import base64
import secrets
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, List, Any
import uuid
import bcrypt
import jwt
from typing import Final
from datetime import datetime, timezone, timedelta
import httpx

# ── Config ────────────────────────────────────────────────────────────────────
MONGO_URL   = os.environ["MONGO_URL"]
DB_NAME     = os.environ.get("DB_NAME", "kenya_beauty")
JWT_SECRET: Final[str]  = os.environ.get("JWT_SECRET", secrets.token_hex(32))
JWT_ALGO: Final[str]    = "HS256"

STRIPE_KEY: Final[str]  = os.environ.get("STRIPE_SECRET_KEY", "sk_test_placeholder")
STRIPE_WH: Final[str]   = os.environ.get("STRIPE_WEBHOOK_SECRET", "")

# M-Pesa Daraja Sandbox defaults
MPESA_KEY: Final[str]       = os.environ.get("MPESA_CONSUMER_KEY", "")
MPESA_SECRET: Final[str]    = os.environ.get("MPESA_CONSUMER_SECRET", "")
MPESA_SHORTCODE: Final[str] = os.environ.get("MPESA_SHORTCODE", "174379")
MPESA_PASSKEY: Final[str]   = os.environ.get("MPESA_PASSKEY", "bfb279f9aa9bdbcf158e87dd71a887cd2e0c893059b10f78e6b72ada1ed2c808")
MPESA_ENV: Final[str]       = os.environ.get("MPESA_ENV", "sandbox")  # sandbox | production
MPESA_BASE: Final[str]      = "https://sandbox.safaricom.co.ke" if MPESA_ENV == "sandbox" else "https://api.safaricom.co.ke"

GOOGLE_CLIENT_ID: Final[str]     = os.environ.get("GOOGLE_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET: Final[str]  = os.environ.get("GOOGLE_CLIENT_SECRET", "")
FRONTEND_URL: Final[str]         = os.environ.get("FRONTEND_URL", "http://localhost:3000")

DELIVERY_ZONES: Dict[str, Dict[str, str | int]] = {
    "nairobi":        {"name": "Within Nairobi",     "fee": 200},
    "outside_nairobi":{"name": "Outside Nairobi",   "fee": 500},
    "rest_of_kenya":  {"name": "Rest of Kenya",      "fee": 800},
}

# ── Order Status Transitions ──────────────────────────────────────────────────
VALID_ORDER_STATUSES: List[str] = ["pending", "processing", "shipped", "delivered", "cancelled"]
ORDER_STATUS_TRANSITIONS: Dict[str, List[str]] = {
    "pending":     ["processing", "cancelled"],
    "processing":  ["shipped", "cancelled"],
    "shipped":     ["delivered"],
    "delivered":   [],
    "cancelled":   [],
}

# ── Rate Limiting (in-memory store) ───────────────────────────────────────────
from collections import defaultdict
from time import time
rate_limit_store: defaultdict[str, List[float]] = defaultdict(list)  # {ip: [timestamp, timestamp, ...]}
RATE_LIMIT_WINDOW = 15 * 60  # 15 minutes
RATE_LIMIT_MAX_ATTEMPTS = 5  # Max 5 auth attempts per IP per window

# ── DB ────────────────────────────────────────────────────────────────────────
client = AsyncIOMotorClient(MONGO_URL)  # type: ignore
db = client[DB_NAME]  # type: ignore

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(title="Kenya Beauty Store API", version="1.0.0")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Models ────────────────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ProductCreate(BaseModel):
    name: str
    description: str
    price: float
    category: str
    image_url: str
    stock: int = 0
    featured: bool = False

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None
    image_url: Optional[str] = None
    stock: Optional[int] = None
    featured: Optional[bool] = None

class CartItem(BaseModel):
    product_id: str
    quantity: int

class DeliveryInfo(BaseModel):
    zone: str
    address: str
    city: str
    phone: str
    notes: Optional[str] = None

class OrderCreate(BaseModel):
    delivery: DeliveryInfo
    payment_method: str  # mpesa | stripe

class MpesaRequest(BaseModel):
    phone_number: str  # 254XXXXXXXXX
    order_id: str

class StripeRequest(BaseModel):
    order_id: str
    origin_url: str

class OrderStatusUpdate(BaseModel):
    status: str

# ── Helpers ───────────────────────────────────────────────────────────────────
def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_pw(pw: str, hashed: str) -> bool:
    return bcrypt.checkpw(pw.encode(), hashed.encode())

def _create_jwt(payload: dict[str, Any], exp_delta: timedelta) -> str:
    """Create a signed JWT with standard claims."""
    token_payload = {**payload, "exp": datetime.now(timezone.utc) + exp_delta} # pyright: ignore[reportUnknownVariableType]
    return jwt.encode(token_payload, JWT_SECRET, algorithm=JWT_ALGO) # type: ignore

def make_token(user_id: str, email: str, minutes: int = 15) -> str:
    return _create_jwt(
        {"sub": user_id, "email": email, "type": "access"},
        timedelta(minutes=minutes),
    )

def make_refresh(user_id: str) -> str:
    return _create_jwt(
        {"sub": user_id, "type": "refresh"},
        timedelta(days=7),
    )

async def current_user(request: Request) -> Dict[str, Any]:
    token: Optional[str] = request.cookies.get("access_token")
    if not token:
        auth: str = request.headers.get("Authorization", "").strip()
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(401, "Not authenticated")
    try:
        p: Dict[str, Any] = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])  # type: ignore
        if p.get("type") != "access":
            raise HTTPException(401, "Invalid token type")
        user: Optional[Dict[str, Any]] = await db.users.find_one({"user_id": p["sub"]}, {"_id": 0})  # type: ignore
        if not user:
            raise HTTPException(401, "User not found")
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")

async def optional_user(request: Request) -> Optional[Dict[str, Any]]:
    try:
        return await current_user(request)
    except HTTPException:
        return None

def check_rate_limit(request: Request) -> bool:
    """Check if IP has exceeded rate limit for auth attempts. Returns True if allowed."""
    client_ip: str = request.client.host if request.client else "unknown"
    now: float = time()
    timestamps: List[float] = rate_limit_store[client_ip]
    
    # Remove old timestamps outside the window
    timestamps[:] = [t for t in timestamps if now - t < RATE_LIMIT_WINDOW]
    
    if len(timestamps) >= RATE_LIMIT_MAX_ATTEMPTS:
        return False
    
    timestamps.append(now)
    return True

async def admin_user(request: Request) -> Dict[str, Any]:
    u: Dict[str, Any] = await current_user(request)
    if u.get("role") != "admin":
        raise HTTPException(403, "Admin access required")
    return u

def session_id(request: Request) -> str:
    sid = request.cookies.get("cart_session_id")
    return sid or f"session_{uuid.uuid4().hex[:16]}"

# ── Auth ──────────────────────────────────────────────────────────────────────
@api.post("/auth/register")
async def register(body: UserCreate, response: Response, request: Request) -> Dict[str, Any]:
    if not check_rate_limit(request):
        raise HTTPException(429, "Too many registration attempts. Try again later.")
    
    email: str = body.email.lower()
    if await db.users.find_one({"email": email}):  # type: ignore
        raise HTTPException(400, "Email already registered")
    user: Dict[str, Any] = {
        "user_id": f"user_{uuid.uuid4().hex[:12]}",
        "email": email,
        "name": body.name,
        "phone": body.phone,
        "password_hash": hash_pw(body.password),
        "role": "customer",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user)  # type: ignore
    
    # Migrate guest cart to user account
    sid: str = request.cookies.get("cart_session_id") or ""
    if sid:
        guest_cart: Optional[Dict[str, Any]] = await db.carts.find_one({"session_id": sid})  # type: ignore
        if guest_cart:
            # Merge with existing user cart if any
            user_cart: Optional[Dict[str, Any]] = await db.carts.find_one({"user_id": user["user_id"]})  # type: ignore
            if user_cart:
                # Merge items: combine quantities for duplicate products
                existing_items: Dict[str, Any] = {item["product_id"]: item for item in user_cart.get("items", [])}
                for item in guest_cart.get("items", []):
                    if item["product_id"] in existing_items:
                        existing_items[item["product_id"]]["quantity"] += item["quantity"]
                    else:
                        existing_items[item["product_id"]] = item
                await db.carts.update_one(  # type: ignore
                    {"user_id": user["user_id"]},
                    {"$set": {"items": list(existing_items.values()), "updated_at": datetime.now(timezone.utc).isoformat()}}
                )
            else:
                # Transfer guest cart to user
                await db.carts.update_one(  # type: ignore
                    {"session_id": sid},
                    {"$set": {"user_id": user["user_id"], "session_id": None}}
                )
            # Clean up old guest carts
            await db.carts.delete_many({"session_id": sid, "user_id": None})  # type: ignore
    
    access: str = make_token(user["user_id"], email)
    refresh: str = make_refresh(user["user_id"])
    response.set_cookie("access_token",  access,  httponly=True, samesite="lax", max_age=900,      secure=False)
    response.set_cookie("refresh_token", refresh, httponly=True, samesite="lax", max_age=604800,   secure=False)
    user.pop("password_hash"); user.pop("_id", None)
    return {"user": user, "access_token": access}

@api.post("/auth/login")
async def login(body: UserLogin, response: Response, request: Request) -> Dict[str, Any]:
    if not check_rate_limit(request):
        raise HTTPException(429, "Too many login attempts. Try again later.")
    
    email: str = body.email.lower()
    user: Optional[Dict[str, Any]] = await db.users.find_one({"email": email})  # type: ignore
    if not user or not verify_pw(body.password, user.get("password_hash", "")):
        raise HTTPException(401, "Invalid credentials")
    
    # Migrate guest cart to user account on successful login
    sid: str = request.cookies.get("cart_session_id") or ""
    if sid:
        guest_cart: Optional[Dict[str, Any]] = await db.carts.find_one({"session_id": sid})  # type: ignore
        if guest_cart:
            user_cart: Optional[Dict[str, Any]] = await db.carts.find_one({"user_id": user["user_id"]})  # type: ignore
            if user_cart:
                # Merge items
                existing_items: Dict[str, Any] = {item["product_id"]: item for item in user_cart.get("items", [])}
                for item in guest_cart.get("items", []):
                    if item["product_id"] in existing_items:
                        existing_items[item["product_id"]]["quantity"] += item["quantity"]
                    else:
                        existing_items[item["product_id"]] = item
                await db.carts.update_one(  # type: ignore
                    {"user_id": user["user_id"]},
                    {"$set": {"items": list(existing_items.values()), "updated_at": datetime.now(timezone.utc).isoformat()}}
                )
            else:
                # Transfer guest cart to user
                await db.carts.update_one(  # type: ignore
                    {"session_id": sid},
                    {"$set": {"user_id": user["user_id"], "session_id": None}}
                )
            await db.carts.delete_many({"session_id": sid, "user_id": None})  # type: ignore
    
    access: str = make_token(user["user_id"], email)
    refresh: str = make_refresh(user["user_id"])
    response.set_cookie("access_token",  access,  httponly=True, samesite="lax", max_age=900)
    response.set_cookie("refresh_token", refresh, httponly=True, samesite="lax", max_age=604800)
    user.pop("password_hash"); user.pop("_id", None)
    return {"user": user, "access_token": access}

@api.post("/auth/logout")
async def logout(response: Response) -> Dict[str, Any]:
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token")
    return {"message": "Logged out"}

@api.get("/auth/me")
async def me(request: Request) -> Dict[str, Any]:
    return await current_user(request)

@api.post("/auth/refresh")
async def refresh_token(request: Request, response: Response) -> Dict[str, Any]:
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(401, "No refresh token")
    try:
        p: Dict[str, Any] = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
        if p.get("type") != "refresh":
            raise HTTPException(401, "Invalid token")
        user = await db.users.find_one({"user_id": p["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(401, "User not found")
        access = make_token(user["user_id"], user["email"])
        response.set_cookie("access_token", access, httponly=True, samesite="lax", max_age=900)
        return {"access_token": access}
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Refresh token expired")

# Google OAuth
@api.get("/auth/google")
async def google_oauth(request: Request):
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(400, "Google OAuth not configured")
    params = {
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": f"{request.base_url}api/auth/google/callback",
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "offline",
    }
    from urllib.parse import urlencode
    return RedirectResponse(f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}")

@api.get("/auth/google/callback")
async def google_callback(code: str, request: Request, response: Response):
    async with httpx.AsyncClient() as c:
        token_r = await c.post("https://oauth2.googleapis.com/token", data={
            "code": code,
            "client_id": GOOGLE_CLIENT_ID,
            "client_secret": GOOGLE_CLIENT_SECRET,
            "redirect_uri": f"{request.base_url}api/auth/google/callback",
            "grant_type": "authorization_code",
        })
        tokens = token_r.json()
        info_r = await c.get("https://www.googleapis.com/oauth2/v2/userinfo",
                              headers={"Authorization": f"Bearer {tokens['access_token']}"})
        guser  = info_r.json()

    email = guser["email"].lower()
    user  = await db.users.find_one({"email": email})
    if not user:
        user = {
            "user_id": f"user_{uuid.uuid4().hex[:12]}",
            "email": email,
            "name": guser.get("name", ""),
            "phone": None,
            "password_hash": "",
            "role": "customer",
            "google_id": guser.get("id"),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.users.insert_one(user)

    access  = make_token(user["user_id"], email)
    refresh = make_refresh(user["user_id"])
    res = RedirectResponse(f"{FRONTEND_URL}/auth/callback#access_token={access}")
    res.set_cookie("access_token",  access,  httponly=True, samesite="lax", max_age=900)
    res.set_cookie("refresh_token", refresh, httponly=True, samesite="lax", max_age=604800)
    return res

# ── Products ──────────────────────────────────────────────────────────────────
@api.get("/products")
async def list_products(
    category: Optional[str] = None,
    featured: Optional[bool] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
) -> List[Dict[str, Any]]:
    q: Dict[str, Any] = {}
    if category:
        q["category"] = category
    if featured is not None:
        q["featured"] = featured
    if search:
        q["$or"] = [
            {"name":        {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
        ]
    items = await db.products.find(q, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    return items

@api.get("/products/{product_id}")
async def get_product(product_id: str) -> Dict[str, Any]:
    p: Optional[Dict[str, Any]] = await db.products.find_one({"product_id": product_id}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Product not found")
    return p

# ── Cart ──────────────────────────────────────────────────────────────────────
async def _get_or_create_cart(user_id: Optional[str], sid: str) -> Dict[str, Any]:
    q: Dict[str, Any] = {"user_id": user_id} if user_id else {"session_id": sid}
    cart: Optional[Dict[str, Any]] = await db.carts.find_one(q, {"_id": 0})  # type: ignore
    if not cart:
        cart = {
            "cart_id":   f"cart_{uuid.uuid4().hex[:12]}",
            "user_id":   user_id,
            "session_id": sid,
            "items":     [],
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.carts.insert_one(cart)  # type: ignore
        cart.pop("_id", None)
    return cart

async def _enrich_cart(cart: Dict[str, Any]) -> Dict[str, Any]:
    total: float = 0.0
    enriched: List[Dict[str, Any]] = []
    for item in cart.get("items", []):
        p: Optional[Dict[str, Any]] = await db.products.find_one({"product_id": item["product_id"]}, {"_id": 0})  # type: ignore
        if p:
            subtotal: float = p["price"] * item["quantity"]
            total   += subtotal
            enriched.append({**item, "product": p, "subtotal": subtotal})
    cart["items"] = enriched
    cart["total"] = total
    return cart

@api.get("/cart")
async def get_cart(request: Request) -> Dict[str, Any]:
    user: Optional[Dict[str, Any]] = await optional_user(request)
    sid: str = session_id(request)
    cart: Dict[str, Any] = await _get_or_create_cart(user["user_id"] if user else None, sid)
    return await _enrich_cart(cart)

@api.post("/cart/add")
async def add_to_cart(item: CartItem, request: Request, response: Response) -> Dict[str, Any]:
    user: Optional[Dict[str, Any]] = await optional_user(request)
    sid: str = session_id(request)
    uid: Optional[str] = user["user_id"] if user else None
    cart: Dict[str, Any] = await _get_or_create_cart(uid, sid)

    product: Optional[Dict[str, Any]] = await db.products.find_one({"product_id": item.product_id})  # type: ignore
    if not product:
        raise HTTPException(404, "Product not found")
    if product["stock"] < item.quantity:
        raise HTTPException(400, "Insufficient stock")

    items: List[Dict[str, Any]] = cart.get("items", [])
    existing: Optional[Dict[str, Any]] = next((i for i in items if i["product_id"] == item.product_id), None)
    if existing:
        existing["quantity"] += item.quantity
    else:
        items.append({"product_id": item.product_id, "quantity": item.quantity})

    q: Dict[str, Any] = {"user_id": uid} if uid else {"session_id": sid}
    await db.carts.update_one(q, {"$set": {"items": items, "updated_at": datetime.now(timezone.utc).isoformat()}})  # type: ignore

    if not request.cookies.get("cart_session_id"):
        response.set_cookie("cart_session_id", sid, samesite="lax", max_age=2592000)

    cart["items"] = items
    return await _enrich_cart(cart)

@api.put("/cart/update/{product_id}")
async def update_cart(product_id: str, item: CartItem, request: Request) -> Dict[str, Any]:
    user: Optional[Dict[str, Any]] = await optional_user(request)
    sid: str = session_id(request)
    uid: Optional[str] = user["user_id"] if user else None
    q: Dict[str, Any] = {"user_id": uid} if uid else {"session_id": sid}
    cart: Optional[Dict[str, Any]] = await db.carts.find_one(q, {"_id": 0})  # type: ignore
    if not cart:
        raise HTTPException(404, "Cart not found")

    items: List[Dict[str, Any]] = cart.get("items", [])
    if item.quantity <= 0:
        items = [i for i in items if i["product_id"] != product_id]
    else:
        for i in items:
            if i["product_id"] == product_id:
                i["quantity"] = item.quantity
                break

    await db.carts.update_one(q, {"$set": {"items": items, "updated_at": datetime.now(timezone.utc).isoformat()}})  # type: ignore
    cart["items"] = items
    return await _enrich_cart(cart)

@api.delete("/cart/remove/{product_id}")
async def remove_from_cart(product_id: str, request: Request) -> Dict[str, Any]:
    user: Optional[Dict[str, Any]] = await optional_user(request)
    sid: str = session_id(request)
    uid: Optional[str] = user["user_id"] if user else None
    q: Dict[str, Any] = {"user_id": uid} if uid else {"session_id": sid}
    cart: Optional[Dict[str, Any]] = await db.carts.find_one(q, {"_id": 0})  # type: ignore
    if not cart:
        raise HTTPException(404, "Cart not found")

    items: List[Dict[str, Any]] = [i for i in cart.get("items", []) if i["product_id"] != product_id]
    await db.carts.update_one(q, {"$set": {"items": items, "updated_at": datetime.now(timezone.utc).isoformat()}})  # type: ignore
    cart["items"] = items
    return await _enrich_cart(cart)

@api.delete("/cart/clear")
async def clear_cart(request: Request) -> Dict[str, Any]:
    user: Optional[Dict[str, Any]] = await optional_user(request)
    sid: str = session_id(request)
    uid: Optional[str] = user["user_id"] if user else None
    q: Dict[str, Any] = {"user_id": uid} if uid else {"session_id": sid}
    await db.carts.update_one(q, {"$set": {"items": [], "updated_at": datetime.now(timezone.utc).isoformat()}})  # type: ignore
    return {"message": "Cart cleared"}

# ── Orders ────────────────────────────────────────────────────────────────────
@api.post("/orders")
async def create_order(body: OrderCreate, request: Request) -> Dict[str, Any]:
    user: Optional[Dict[str, Any]] = await optional_user(request)
    sid: str = session_id(request)
    uid: Optional[str] = user["user_id"] if user else None
    q: Dict[str, Any] = {"user_id": uid} if uid else {"session_id": sid}
    cart: Optional[Dict[str, Any]] = await db.carts.find_one(q, {"_id": 0})  # type: ignore

    if not cart or not cart.get("items"):
        raise HTTPException(400, "Cart is empty")

    zone_info: Optional[Dict[str, str | int]] = DELIVERY_ZONES.get(body.delivery.zone)
    if not zone_info:
        raise HTTPException(400, "Invalid delivery zone")

    # Build order items with snapshot prices
    order_items: List[Dict[str, Any]] = []
    subtotal: float = 0.0
    for ci in cart["items"]:
        p: Optional[Dict[str, Any]] = await db.products.find_one({"product_id": ci["product_id"]}, {"_id": 0})  # type: ignore
        if not p:
            continue
        qty: int = ci["quantity"]
        item_total: float = p["price"] * qty
        subtotal  += item_total
        order_items.append({
            "product_id":  p["product_id"],
            "name":        p["name"],
            "image_url":   p["image_url"],
            "price":       p["price"],
            "quantity":    qty,
            "item_total":  item_total,
        })

    delivery_fee: int | float = zone_info["fee"]
    total: float = subtotal + delivery_fee

    order: Dict[str, Any] = {
        "order_id":      f"order_{uuid.uuid4().hex[:12]}",
        "user_id":       uid,
        "items":         order_items,
        "subtotal":      subtotal,
        "delivery_fee":  delivery_fee,
        "total":         total,
        "delivery": {
            "zone":      body.delivery.zone,
            "zone_name": zone_info["name"],
            "address":   body.delivery.address,
            "city":      body.delivery.city,
            "phone":     body.delivery.phone,
            "notes":     body.delivery.notes,
        },
        "payment_method": body.payment_method,
        "payment_status": "pending",
        "order_status":   "pending",
        "created_at":     datetime.now(timezone.utc).isoformat(),
    }
    await db.orders.insert_one(order)
    order.pop("_id", None)
    return order

@api.get("/orders")
async def list_orders(request: Request) -> List[Dict[str, Any]]:
    user = await current_user(request)
    orders = await db.orders.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return orders

@api.get("/orders/{order_id}")
async def get_order(order_id: str, request: Request) -> Dict[str, Any]:
    user  = await optional_user(request)
    q     = {"order_id": order_id}
    if user and user.get("role") != "admin":
        q["user_id"] = user["user_id"]
    order = await db.orders.find_one(q, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")
    return order

# ── Payments — M-Pesa ─────────────────────────────────────────────────────────
async def _mpesa_access_token() -> str:
    creds = base64.b64encode(f"{MPESA_KEY}:{MPESA_SECRET}".encode()).decode()
    async with httpx.AsyncClient() as c:
        r = await c.get(
            f"{MPESA_BASE}/oauth/v1/generate?grant_type=client_credentials",
            headers={"Authorization": f"Basic {creds}"},
            timeout=10,
        )
    return r.json()["access_token"]

@api.post("/payments/mpesa/initiate")
async def mpesa_initiate(body: MpesaRequest, request: Request) -> Dict[str, Any]:
    order = await db.orders.find_one({"order_id": body.order_id}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")

    # Sandbox: return mock response if no real credentials
    if not MPESA_KEY or not MPESA_SECRET:
        await db.orders.update_one(
            {"order_id": body.order_id},
            {"$set": {"payment_status": "pending_mpesa", "mpesa_phone": body.phone_number}},
        )
        return {
            "MerchantRequestID": "sandbox-mock",
            "CheckoutRequestID": f"mock_{uuid.uuid4().hex[:8]}",
            "ResponseCode": "0",
            "ResponseDescription": "Success. Request accepted for processing (SANDBOX)",
            "CustomerMessage": "Success. Request accepted for processing",
        }

    token = await _mpesa_access_token()
    now   = datetime.now().strftime("%Y%m%d%H%M%S")
    pw    = base64.b64encode(f"{MPESA_SHORTCODE}{MPESA_PASSKEY}{now}".encode()).decode()
    amount= max(1, int(order["total"]))
    cb    = os.environ.get("MPESA_CALLBACK_URL", f"{request.base_url}api/payments/mpesa/callback")

    async with httpx.AsyncClient() as c:
        r = await c.post(
            f"{MPESA_BASE}/mpesa/stkpush/v1/processrequest",
            json={
                "BusinessShortCode": MPESA_SHORTCODE,
                "Password": pw,
                "Timestamp": now,
                "TransactionType": "CustomerPayBillOnline",
                "Amount": amount,
                "PartyA": body.phone_number,
                "PartyB": MPESA_SHORTCODE,
                "PhoneNumber": body.phone_number,
                "CallBackURL": cb,
                "AccountReference": body.order_id,
                "TransactionDesc": f"Kenya Beauty Order {body.order_id}",
            },
            headers={"Authorization": f"Bearer {token}"},
            timeout=15,
        )
    data = r.json()
    if data.get("ResponseCode") == "0":
        await db.orders.update_one(
            {"order_id": body.order_id},
            {"$set": {"mpesa_checkout_id": data.get("CheckoutRequestID"), "mpesa_phone": body.phone_number}},
        )
    return data

@api.post("/payments/mpesa/callback")
async def mpesa_callback(request: Request) -> Dict[str, Any]:
    body: Dict[str, Any] = await request.json()
    result: Dict[str, Any] = body.get("Body", {}).get("stkCallback", {})
    checkout_id = result.get("CheckoutRequestID")
    code        = result.get("ResultCode")
    metadata    = result.get("CallbackMetadata", {})
    
    # Extract transaction ID from callback metadata if available
    mpesa_transaction_id = None
    if metadata:
        items = metadata.get("Item", [])
        for item in items:
            if item.get("Name") == "MpesaReceiptNumber":
                mpesa_transaction_id = item.get("Value")
                break
    
    order = await db.orders.find_one({"mpesa_checkout_id": checkout_id})
    if order:
        status = "paid" if code == 0 else "failed"
        update_data = {
            "payment_status": status,
            "order_status": "processing" if status == "paid" else "pending"
        }
        if mpesa_transaction_id:
            update_data["mpesa_transaction_id"] = mpesa_transaction_id
        
        await db.orders.update_one(
            {"_id": order["_id"]},
            {"$set": update_data},
        )
    return {"ResultCode": 0, "ResultDesc": "Accepted"}

@api.get("/payments/mpesa/status/{order_id}")
async def mpesa_status(order_id: str) -> Dict[str, Any]:
    order = await db.orders.find_one({"order_id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")
    return {"payment_status": order.get("payment_status"), "order_status": order.get("order_status")}

# ── Payments — Stripe ─────────────────────────────────────────────────────────
@api.post("/payments/stripe/create-session")
async def stripe_create(body: StripeRequest) -> Dict[str, Any]:
    import stripe
    stripe.api_key = STRIPE_KEY

    order = await db.orders.find_one({"order_id": body.order_id}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")

    line_items: List[Dict[str, Any]] = [
        {
            "price_data": {
                "currency": "kes",
                "product_data": {"name": item["name"], "images": [item["image_url"]]},
                "unit_amount": int(item["price"] * 100),
            },
            "quantity": item["quantity"],
        }
        for item in order["items"]
    ]
    line_items.append({
        "price_data": {
            "currency": "kes",
            "product_data": {"name": f"Delivery — {order['delivery']['zone_name']}"},
            "unit_amount": int(order["delivery_fee"] * 100),
        },
        "quantity": 1,
    })

    session = stripe.checkout.Session.create(
        payment_method_types=["card"],
        line_items=line_items,
        mode="payment",
        success_url=f"{body.origin_url}/order-success?session_id={{CHECKOUT_SESSION_ID}}&order_id={body.order_id}",
        cancel_url=f"{body.origin_url}/checkout",
        metadata={"order_id": body.order_id},
    )
    await db.orders.update_one(
        {"order_id": body.order_id},
        {"$set": {"stripe_session_id": session.id}},
    )
    return {"url": session.url, "session_id": session.id}

@api.get("/payments/stripe/status/{session_id}")
async def stripe_status(session_id: str) -> Dict[str, Any]:
    import stripe
    stripe.api_key = STRIPE_KEY
    session = stripe.checkout.Session.retrieve(session_id)
    if session.payment_status == "paid":
        order = await db.orders.find_one({"stripe_session_id": session_id})
        if order:
            update_data = {
                "payment_status": "paid",
                "order_status": "processing"
            }
            # Store Stripe transaction ID (payment intent ID) for audit trail
            if session.payment_intent:
                update_data["stripe_transaction_id"] = session.payment_intent
            
            await db.orders.update_one(
                {"_id": order["_id"]},
                {"$set": update_data},
            )
    return {"payment_status": session.payment_status}

# ── Admin ─────────────────────────────────────────────────────────────────────
@api.get("/admin/stats")
async def admin_stats(request: Request) -> Dict[str, Any]:
    await admin_user(request)
    total_orders    = await db.orders.count_documents({})
    total_revenue   = 0.0
    paid_orders     = await db.orders.find({"payment_status": "paid"}, {"total": 1}).to_list(10000)
    for o in paid_orders:
        total_revenue += o.get("total", 0)
    total_products  = await db.products.count_documents({})
    total_customers = await db.users.count_documents({"role": "customer"})
    pending_orders  = await db.orders.count_documents({"order_status": "pending"})
    return {
        "total_orders":    total_orders,
        "total_revenue":   total_revenue,
        "total_products":  total_products,
        "total_customers": total_customers,
        "pending_orders":  pending_orders,
    }

@api.get("/admin/orders")
async def admin_orders(request: Request, status: Optional[str] = None, skip: int = 0, limit: int = 50) -> List[Dict[str, Any]]:
    await admin_user(request)
    q = {}
    if status and status != "all":
        q["order_status"] = status
    orders = await db.orders.find(q, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return orders

@api.put("/admin/orders/{order_id}/status")
async def admin_update_order(order_id: str, body: OrderStatusUpdate, request: Request) -> dict:
    await admin_user(request)
    
    status = body.status
    if status not in VALID_ORDER_STATUSES:
        raise HTTPException(400, f"Status must be one of {VALID_ORDER_STATUSES}")
    
    order = await db.orders.find_one({"order_id": order_id})
    if not order:
        raise HTTPException(404, "Order not found")
    
    current_status = order.get("order_status", "pending")
    allowed_transitions = ORDER_STATUS_TRANSITIONS.get(current_status, [])
    
    if status not in allowed_transitions:
        raise HTTPException(400, f"Cannot transition from '{current_status}' to '{status}'. Allowed: {allowed_transitions}")
    
    r = await db.orders.update_one({"order_id": order_id}, {"$set": {"order_status": status}})
    if r.matched_count == 0:
        raise HTTPException(404, "Order not found")
    return {"message": "Status updated"}

@api.get("/admin/products")
async def admin_products(request: Request) -> List[Dict[str, Any]]:
    await admin_user(request)
    return await db.products.find({}, {"_id": 0}).to_list(500)

@api.post("/admin/products")
async def admin_create_product(body: ProductCreate, request: Request) -> Dict[str, Any]:
    await admin_user(request)
    product = {
        "product_id":  f"prod_{uuid.uuid4().hex[:12]}",
        "created_at":  datetime.now(timezone.utc).isoformat(),
        **body.model_dump(),
    }
    await db.products.insert_one(product)
    product.pop("_id", None)
    return product

@api.put("/admin/products/{product_id}")
async def admin_update_product(product_id: str, body: ProductUpdate, request: Request) -> Dict[str, Any]:
    await admin_user(request)
    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(400, "No updates provided")
    r = await db.products.update_one({"product_id": product_id}, {"$set": updates})
    if r.matched_count == 0:
        raise HTTPException(404, "Product not found")
    return await db.products.find_one({"product_id": product_id}, {"_id": 0})

@api.delete("/admin/products/{product_id}")
async def admin_delete_product(product_id: str, request: Request) -> Dict[str, Any]:
    await admin_user(request)
    r = await db.products.delete_one({"product_id": product_id})
    if r.deleted_count == 0:
        raise HTTPException(404, "Product not found")
    return {"message": "Product deleted"}

@api.get("/admin/customers")
async def admin_customers(request: Request) -> List[Dict[str, Any]]:
    await admin_user(request)
    users = await db.users.find({"role": "customer"}, {"_id": 0, "password_hash": 0}).to_list(500)
    return users

# ── Delivery Zones ────────────────────────────────────────────────────────────
@api.get("/delivery-zones")
async def get_delivery_zones() -> List[Dict[str, Any]]:
    return [{"id": k, **v} for k, v in DELIVERY_ZONES.items()]

# ── Startup Seed ──────────────────────────────────────────────────────────────
@app.on_event("startup")
async def seed():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@kenyabeauty.co.ke")
    admin_pass  = os.environ.get("ADMIN_PASSWORD", "Admin@Kenya2026!")

    if not await db.users.find_one({"email": admin_email}):
        await db.users.insert_one({
            "user_id":       f"user_{uuid.uuid4().hex[:12]}",
            "email":         admin_email,
            "name":          "Admin",
            "phone":         None,
            "password_hash": hash_pw(admin_pass),
            "role":          "admin",
            "created_at":    datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Admin seeded: {admin_email}")

    if await db.products.count_documents({}) == 0:
        seed_products = [
            {"product_id": "prod_001", "name": "Glow Serum", "description": "Vitamin C brightening serum for radiant skin", "price": 2500, "category": "skincare", "image_url": "https://images.pexels.com/photos/6800936/pexels-photo-6800936.jpeg", "stock": 50, "featured": True},
            {"product_id": "prod_002", "name": "Matte Lipstick Set", "description": "Long-lasting matte lipstick collection — 6 rich shades", "price": 1800, "category": "makeup", "image_url": "https://images.pexels.com/photos/7256092/pexels-photo-7256092.jpeg", "stock": 30, "featured": True},
            {"product_id": "prod_003", "name": "Argan Hair Oil", "description": "Nourishing argan oil for silky smooth hair", "price": 1500, "category": "haircare", "image_url": "https://images.pexels.com/photos/3993449/pexels-photo-3993449.jpeg", "stock": 40, "featured": True},
            {"product_id": "prod_004", "name": "Rose Perfume", "description": "Elegant floral fragrance with rose and oud notes", "price": 4500, "category": "fragrances", "image_url": "https://images.unsplash.com/photo-1739980296455-3f8d6051ca20", "stock": 25, "featured": True},
            {"product_id": "prod_005", "name": "Shea Body Butter", "description": "Rich moisturizing body butter with pure shea", "price": 1200, "category": "body_care", "image_url": "https://images.unsplash.com/photo-1760108249194-f9cafd970762", "stock": 60, "featured": False},
            {"product_id": "prod_006", "name": "Brazilian Hair Bundle", "description": "Premium quality Brazilian hair extensions — natural black", "price": 8500, "category": "hair_extensions", "image_url": "https://images.pexels.com/photos/14730878/pexels-photo-14730878.jpeg", "stock": 20, "featured": True},
            {"product_id": "prod_007", "name": "Hyaluronic Moisturizer", "description": "Deep hydration with triple-weight hyaluronic acid", "price": 2200, "category": "skincare", "image_url": "https://images.pexels.com/photos/6621462/pexels-photo-6621462.jpeg", "stock": 45, "featured": False},
            {"product_id": "prod_008", "name": "Eye Shadow Palette", "description": "24-color professional eye shadow palette — warm tones", "price": 3200, "category": "makeup", "image_url": "https://images.pexels.com/photos/2533266/pexels-photo-2533266.jpeg", "stock": 35, "featured": False},
            {"product_id": "prod_009", "name": "Keratin Treatment", "description": "Salon-grade keratin treatment for frizz control", "price": 3800, "category": "haircare", "image_url": "https://images.pexels.com/photos/3993444/pexels-photo-3993444.jpeg", "stock": 15, "featured": False},
            {"product_id": "prod_010", "name": "Midnight Oud", "description": "Deep woody fragrance with notes of oud and amber", "price": 5500, "category": "fragrances", "image_url": "https://images.pexels.com/photos/965989/pexels-photo-965989.jpeg", "stock": 18, "featured": True},
        ]
        for p in seed_products:
            p["created_at"] = datetime.now(timezone.utc).isoformat()
        await db.products.insert_many(seed_products)
        logger.info("10 products seeded")

app.include_router(api)

@app.on_event("shutdown")
async def shutdown():
    client.close()
