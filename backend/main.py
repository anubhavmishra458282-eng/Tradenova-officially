import os
import hmac
import hashlib
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
import httpx
import psycopg2
from psycopg2.extras import RealDictCursor
from fastapi import Request, Request, FastAPI, Depends, HTTPException, BackgroundTasks, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from pydantic import BaseModel

# --- Environment Config ---
DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
DB_PORT = os.getenv("DB_PORT", "5432")
DB_NAME = os.getenv("DB_NAME", "tradenova")
DB_USER = os.getenv("DB_USER", "tradenova_admin")
DB_PASS = os.getenv("DB_PASS", "tradenova_secret_123")

JWT_SECRET = os.getenv("JWT_SECRET", "tradenova_super_secret_jwt_key_2026")
JWT_ALGO = "HS256"
ADMIN_INVITE_CODE = os.getenv("ADMIN_INVITE_CODE", "TRADENOVA_ADMIN_2026")

N8N_PAYMENT_WEBHOOK = os.getenv(
    "N8N_WEBHOOK_URL",
    "http://localhost:5678/webhook/tradenova-payment-success",
)
N8N_USER_SYNC_WEBHOOK = os.getenv("N8N_USER_SYNC_WEBHOOK_URL", "http://localhost:5678/webhook/tradenova-master")
N8N_SIGNAL_WEBHOOK = os.getenv(
    "N8N_SIGNAL_WEBHOOK_URL",
    "http://localhost:5678/webhook/tradenova-master",
)

RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "")
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "")

app = FastAPI(title="TradeNova API", version="3.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
security = HTTPBearer()


def get_db():
    db_url = os.getenv("DATABASE_URL")
    if db_url:
        conn = psycopg2.connect(db_url, cursor_factory=RealDictCursor)
    else:
        conn = psycopg2.connect(
            host=DB_HOST,
            port=DB_PORT,
            dbname=DB_NAME,
            user=DB_USER,
            password=DB_PASS,
            cursor_factory=RealDictCursor,
        )
    try:
        yield conn
    finally:
        conn.close()


def create_access_token(user_id: str, email: str, role: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=24)
    return jwt.encode(
        {"sub": user_id, "email": email, "role": role, "exp": expire},
        JWT_SECRET,
        algorithm=JWT_ALGO,
    )


def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(security),
    db=Depends(get_db),
):
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGO])
        user_id: Optional[str] = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Token expired or invalid")

    with db.cursor() as cur:
        cur.execute(
            "SELECT id, full_name, email, mobile, role, telegram_user_id FROM users WHERE id = %s",
            (user_id,),
        )
        user = cur.fetchone()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user["id"] = str(user["id"])
    return user


def require_admin(current_user=Depends(get_current_user)):
    if current_user.get("role") != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
        )
    return current_user


def has_active_pro(user_id: str, db) -> bool:
    with db.cursor() as cur:
        cur.execute(
            """
            SELECT status, expiry_date
            FROM subscriptions
            WHERE user_id = %s
            ORDER BY expiry_date DESC
            LIMIT 1
            """,
            (user_id,),
        )
        sub = cur.fetchone()
    if not sub:
        return False
    return (
        sub["status"] == "ACTIVE"
        and sub["expiry_date"] is not None
        and sub["expiry_date"] > datetime.now(timezone.utc)
    )


async def trigger_n8n_user_sync(user_data: dict, event: str = "REGISTERED"):
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            await client.post(
                N8N_USER_SYNC_WEBHOOK,
                json={"event": event, "user": user_data},
            )
    except Exception as exc:
        print(f"[n8n User Sync Webhook Warning]: {exc}")


async def trigger_n8n_signal_broadcast(signal_data: dict, pro_users: list):
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            await client.post(
                N8N_SIGNAL_WEBHOOK,
                json={"event": "SIGNAL_CREATED", "signal": signal_data, "recipients": pro_users},
            )
    except Exception as exc:
        print(f"[n8n Signal Webhook Warning]: {exc}")


# --- Schemas ---
class RegisterRequest(BaseModel):
    full_name: str
    email: str
    mobile: str
    password: str
    role: str = "USER"  # USER or ADMIN
    admin_code: Optional[str] = None


class LoginRequest(BaseModel):
    email: str
    password: str


class CreateOrderRequest(BaseModel):
    plan: str = "PRO"
    duration_days: int = 30
    amount_inr: int = 60


class PaymentVerifyRequest(BaseModel):
    plan: str = "PRO"
    duration_days: int = 30
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str


class SignalCreateRequest(BaseModel):
    symbol: str
    direction: str
    entry_zone: str
    stop_loss: float
    tp1: float
    tp2: Optional[float] = None
    risk_reward: Optional[str] = "1:2.5"
    timeframe: str = "1H"
    analysis: Optional[str] = None


class SignalUpdateRequest(BaseModel):
    status: str  # TP1_HIT / TP2_HIT / SL_HIT / CLOSED / ACTIVE
    pips_gained: float = 0.0


class RoleUpdateRequest(BaseModel):
    role: str  # USER / ADMIN


# --- Health & Auth ---
@app.get("/")
def root():
    return {"service": "TradeNova API v3", "docs": "/docs", "health": "/health"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/auth/me")
def get_me(current_user=Depends(get_current_user)):
    return current_user


@app.post("/auth/register", status_code=status.HTTP_201_CREATED)
def register(body: RegisterRequest, background_tasks: BackgroundTasks, db=Depends(get_db)):
    requested_role = body.role.upper().strip()
    if requested_role not in {"USER", "ADMIN"}:
        raise HTTPException(status_code=400, detail="Invalid role selection")

    if requested_role == "ADMIN":
        if not body.admin_code or body.admin_code.strip() != ADMIN_INVITE_CODE:
            raise HTTPException(status_code=403, detail="Invalid Admin Secret Code")

    pw_hash = bcrypt.hashpw(body.password.encode(), bcrypt.gensalt()).decode()
    try:
        with db.cursor() as cur:
            cur.execute(
                """
                INSERT INTO users (full_name, email, mobile, password_hash, role)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id, full_name, email, mobile, role
                """,
                (
                    body.full_name.strip(),
                    body.email.lower().strip(),
                    body.mobile.strip(),
                    pw_hash,
                    requested_role,
                ),
            )
            user = cur.fetchone()
        db.commit()
    except psycopg2.IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Email or mobile already registered")

    uid = str(user["id"])
    token = create_access_token(uid, user["email"], user["role"])
    user_payload = {
        "id": uid,
        "full_name": user["full_name"],
        "email": user["email"],
        "mobile": user["mobile"],
        "role": user["role"],
        "plan": "FREE",
        "status": "NONE",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    background_tasks.add_task(trigger_n8n_user_sync, user_payload, "REGISTERED")
    return {"access_token": token, "token_type": "bearer", "user": {**user, "id": uid}}


@app.post("/auth/login")
def login(body: LoginRequest, db=Depends(get_db)):
    with db.cursor() as cur:
        cur.execute(
            "SELECT id, full_name, email, mobile, password_hash, role FROM users WHERE email = %s",
            (body.email.lower().strip(),),
        )
        user = cur.fetchone()

    if not user or not bcrypt.checkpw(body.password.encode(), user["password_hash"].encode()):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    uid = str(user["id"])
    token = create_access_token(uid, user["email"], user["role"])
    del user["password_hash"]
    return {"access_token": token, "token_type": "bearer", "user": {**user, "id": uid}}


# --- Subscription & Razorpay Payment ---
@app.get("/subscription/status")
def subscription_status(current_user=Depends(get_current_user), db=Depends(get_db)):
    with db.cursor() as cur:
        cur.execute(
            """
            SELECT id, plan, status, start_date, expiry_date
            FROM subscriptions
            WHERE user_id = %s
            ORDER BY expiry_date DESC
            LIMIT 1
            """,
            (current_user["id"],),
        )
        sub = cur.fetchone()

    if not sub:
        return {
            "user_id": current_user["id"],
            "has_active_subscription": True,
            "plan": "FREE",
            "status": "NONE",
            "expiry_date": None,
        }

    is_active = (
        sub["status"] == "ACTIVE"
        and sub["expiry_date"] is not None
        and sub["expiry_date"] > datetime.now(timezone.utc)
    )
    return {
        "user_id": current_user["id"],
        "subscription_id": str(sub["id"]),
        "has_active_subscription": True,
        "plan": sub["plan"],
        "status": sub["status"],
        "start_date": sub["start_date"].isoformat() if sub["start_date"] else None,
        "expiry_date": sub["expiry_date"].isoformat() if sub["expiry_date"] else None,
    }


@app.post("/payment/create-order")
async def create_payment_order(
    body: CreateOrderRequest,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    amount_paise = body.amount_inr * 100
    is_live_razorpay = bool(RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET)

    if is_live_razorpay:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                "https://api.razorpay.com/v1/orders",
                auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET),
                json={
                    "amount": amount_paise,
                    "currency": "INR",
                    "receipt": f"rcpt_{uuid.uuid4().hex[:12]}",
                    "notes": {"user_id": current_user["id"], "plan": body.plan},
                },
            )
            if resp.status_code >= 400:
                raise HTTPException(status_code=502, detail=f"Razorpay order failed: {resp.text}")
            order_id = resp.json()["id"]
    else:
        order_id = f"order_demo_{uuid.uuid4().hex[:14]}"

    with db.cursor() as cur:
        cur.execute(
            """
            INSERT INTO payments (user_id, order_id, plan, amount, status)
            VALUES (%s, %s, %s, %s, 'CREATED')
            """,
            (current_user["id"], order_id, body.plan.upper(), body.amount_inr),
        )
    db.commit()

    return {
        "mode": "RAZORPAY_LIVE" if is_live_razorpay else "RAZORPAY_DEMO",
        "key_id": RAZORPAY_KEY_ID or "rzp_test_demo_key",
        "order_id": order_id,
        "amount": amount_paise,
        "currency": "INR",
        "plan": body.plan.upper(),
        "duration_days": body.duration_days,
        "user": {
            "name": current_user["full_name"],
            "email": current_user["email"],
            "contact": current_user["mobile"],
        },
    }


@app.post("/payment/verify")
async def verify_payment(
    body: PaymentVerifyRequest,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    if RAZORPAY_KEY_SECRET and not body.razorpay_order_id.startswith("order_demo_"):
        msg = f"{body.razorpay_order_id}|{body.razorpay_payment_id}".encode("utf-8")
        expected_sig = hmac.new(
            RAZORPAY_KEY_SECRET.encode("utf-8"), msg, hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(expected_sig, body.razorpay_signature):
            raise HTTPException(status_code=400, detail="Invalid Razorpay payment signature")

    with db.cursor() as cur:
        cur.execute(
            """
            UPDATE payments
            SET payment_id = %s, status = 'PAID'
            WHERE order_id = %s AND user_id = %s
            """,
            (body.razorpay_payment_id, body.razorpay_order_id, current_user["id"]),
        )
    db.commit()

    payload = {
        "user_id": current_user["id"],
        "plan": body.plan.upper(),
        "duration_days": body.duration_days,
    }
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(N8N_PAYMENT_WEBHOOK, json=payload)
            resp.raise_for_status()
            n8n_result = resp.json()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"n8n webhook error: {exc}")

    return {
        "verified": True,
        "order_id": body.razorpay_order_id,
        "payment_id": body.razorpay_payment_id,
        "activated_plan": body.plan.upper(),
        "n8n_response": n8n_result,
    }


# --- Notifications ---
@app.get("/notifications")
def get_notifications(current_user=Depends(get_current_user), db=Depends(get_db)):
    with db.cursor() as cur:
        cur.execute(
            """
            SELECT id, title, message, is_read, created_at
            FROM notifications
            WHERE user_id = %s
            ORDER BY created_at DESC
            LIMIT 50
            """,
            (current_user["id"],),
        )
        rows = cur.fetchall()

    items = [
        {
            "id": str(r["id"]),
            "title": r["title"],
            "message": r["message"],
            "is_read": r["is_read"],
            "created_at": r["created_at"].isoformat() if r["created_at"] else None,
        }
        for r in rows
    ]
    return {
        "unread_count": sum(1 for item in items if not item["is_read"]),
        "notifications": items,
    }


@app.patch("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: str,
    current_user=Depends(get_current_user),
    db=Depends(get_db),
):
    with db.cursor() as cur:
        cur.execute(
            """
            UPDATE notifications
            SET is_read = true
            WHERE id = %s AND user_id = %s
            RETURNING id, is_read
            """,
            (notification_id, current_user["id"]),
        )
        updated = cur.fetchone()
    db.commit()
    if not updated:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"id": str(updated["id"]), "is_read": updated["is_read"]}


# --- Performance Analytics & Trading Signals ---
@app.get("/signals/stats")
def signal_stats(current_user=Depends(get_current_user), db=Depends(get_db)):
    with db.cursor() as cur:
        cur.execute(
            """
            SELECT
                COUNT(*) AS total_signals,
                COUNT(*) FILTER (WHERE status = 'ACTIVE') AS active_signals,
                COUNT(*) FILTER (WHERE status IN ('TP1_HIT', 'TP2_HIT')) AS wins,
                COUNT(*) FILTER (WHERE status = 'SL_HIT') AS losses,
                COALESCE(SUM(pips_gained), 0) AS total_pips
            FROM signals
            """
        )
        row = cur.fetchone()

    wins = int(row["wins"] or 0)
    losses = int(row["losses"] or 0)
    closed_trades = wins + losses
    win_rate = round((wins / closed_trades) * 100, 1) if closed_trades > 0 else 0.0

    return {
        "total_signals": int(row["total_signals"] or 0),
        "active_signals": int(row["active_signals"] or 0),
        "wins": wins,
        "losses": losses,
        "win_rate": win_rate,
        "total_pips": float(row["total_pips"] or 0),
    }


@app.post("/signals", status_code=status.HTTP_201_CREATED)
def create_signal(
    body: SignalCreateRequest,
    background_tasks: BackgroundTasks,
    admin_user=Depends(require_admin),
    db=Depends(get_db),
):
    try:
        with db.cursor() as cur:
            cur.execute(
                """
                INSERT INTO signals (symbol, direction, entry_zone, stop_loss, tp1, tp2, risk_reward, timeframe, analysis, created_by)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id, symbol, direction, entry_zone, stop_loss, tp1, tp2, risk_reward, timeframe, analysis, status, pips_gained, created_at
                """,
                (
                    body.symbol.upper().strip(),
                    body.direction.upper().strip(),
                    body.entry_zone.strip(),
                    body.stop_loss,
                    body.tp1,
                    body.tp2,
                    body.risk_reward,
                    body.timeframe.strip(),
                    body.analysis,
                    admin_user["id"],
                ),
            )
            sig = cur.fetchone()

            cur.execute(
                """
                SELECT DISTINCT u.id::text AS user_id, u.full_name, u.email, u.telegram_user_id
                FROM users u
                JOIN subscriptions s ON s.user_id = u.id
                WHERE s.status = 'ACTIVE' AND s.expiry_date > NOW()
                """
            )
            pro_users = [dict(r) for r in cur.fetchall()]
        db.commit()
        _broadcast_signal_to_telegram(sig, db)
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc))

    signal_payload = {
        "id": str(sig["id"]),
        "symbol": sig["symbol"],
        "direction": sig["direction"],
        "entry_zone": sig["entry_zone"],
        "stop_loss": float(sig["stop_loss"]),
        "tp1": float(sig["tp1"]),
        "tp2": float(sig["tp2"]) if sig["tp2"] is not None else None,
        "risk_reward": sig["risk_reward"],
        "timeframe": sig["timeframe"],
        "analysis": sig["analysis"],
        "status": sig["status"],
        "pips_gained": float(sig["pips_gained"] or 0),
        "created_at": sig["created_at"].isoformat() if sig["created_at"] else None,
    }

    background_tasks.add_task(trigger_n8n_signal_broadcast, signal_payload, pro_users)
    return signal_payload


@app.patch("/signals/{signal_id}")
def update_signal_status(
    signal_id: str,
    body: SignalUpdateRequest,
    admin_user=Depends(require_admin),
    db=Depends(get_db),
):
    allowed = {"TP1_HIT", "TP2_HIT", "SL_HIT", "CLOSED", "ACTIVE"}
    new_status = body.status.upper().strip()
    if new_status not in allowed:
        raise HTTPException(status_code=400, detail=f"Status must be one of {allowed}")

    try:
        with db.cursor() as cur:
            cur.execute(
                """
                UPDATE signals
                SET status = %s,
                    pips_gained = %s,
                    closed_at = CASE WHEN %s != 'ACTIVE' THEN NOW() ELSE NULL END
                WHERE id = %s
                RETURNING id, symbol, status, pips_gained, closed_at
                """,
                (new_status, body.pips_gained, new_status, signal_id),
            )
            updated = cur.fetchone()
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc))

    if not updated:
        raise HTTPException(status_code=404, detail="Signal not found")

    return {
        "id": str(updated["id"]),
        "symbol": updated["symbol"],
        "status": updated["status"],
        "pips_gained": float(updated["pips_gained"] or 0),
        "closed_at": updated["closed_at"].isoformat() if updated["closed_at"] else None,
    }


@app.get("/signals")
def list_signals(current_user=Depends(get_current_user), db=Depends(get_db)):
    is_pro = True

    with db.cursor() as cur:
        cur.execute(
            """
            SELECT id, symbol, direction, entry_zone, stop_loss, tp1, tp2, risk_reward, timeframe, analysis, status, pips_gained, created_at
            FROM signals
            ORDER BY created_at DESC
            LIMIT 50
            """
        )
        rows = cur.fetchall()

    signals = []
    for r in rows:
        if is_pro:
            signals.append(
                {
                    "id": str(r["id"]),
                    "locked": False,
                    "symbol": r["symbol"],
                    "direction": r["direction"],
                    "entry_zone": r["entry_zone"],
                    "stop_loss": float(r["stop_loss"]),
                    "tp1": float(r["tp1"]),
                    "tp2": float(r["tp2"]) if r["tp2"] is not None else None,
                    "risk_reward": r["risk_reward"],
                    "timeframe": r["timeframe"],
                    "analysis": r["analysis"],
                    "status": r["status"],
                    "pips_gained": float(r["pips_gained"] or 0),
                    "created_at": r["created_at"].isoformat() if r["created_at"] else None,
                }
            )
        else:
            signals.append(
                {
                    "id": str(r["id"]),
                    "locked": True,
                    "symbol": r["symbol"],
                    "direction": "PRO ONLY",
                    "entry_zone": None,
                    "stop_loss": None,
                    "tp1": None,
                    "tp2": None,
                    "risk_reward": r["risk_reward"],
                    "timeframe": r["timeframe"],
                    "analysis": "Upgrade to PRO to unlock entry zone, TP1/TP2 & stop-loss.",
                    "status": r["status"],
                    "pips_gained": float(r["pips_gained"] or 0),
                    "created_at": r["created_at"].isoformat() if r["created_at"] else None,
                }
            )

    return {"is_pro": is_pro, "signals": signals}


# --- Admin User Management ---
@app.get("/admin/users")
def list_all_users(admin_user=Depends(require_admin), db=Depends(get_db)):
    with db.cursor() as cur:
        cur.execute(
            """
            SELECT u.id::text AS id, u.full_name, u.email, u.mobile, u.role, u.created_at,
                   COALESCE(s.plan::text, 'FREE') AS plan,
                   COALESCE(s.status::text, 'NONE') AS sub_status, s.expiry_date
            FROM users u
            LEFT JOIN LATERAL (
                SELECT plan, status, expiry_date FROM subscriptions
                WHERE user_id = u.id ORDER BY expiry_date DESC LIMIT 1
            ) s ON true ORDER BY u.created_at DESC
            """
        )
        rows = cur.fetchall()
    return {
        "users": [
            {
                "id": r["id"],
                "full_name": r["full_name"],
                "email": r["email"],
                "mobile": r["mobile"],
                "role": r["role"],
                "plan": r["plan"],
                "sub_status": r["sub_status"],
                "expiry_date": r["expiry_date"].isoformat() if r["expiry_date"] else None,
                "created_at": r["created_at"].isoformat() if r["created_at"] else None,
            }
            for r in rows
        ]
    }



@app.patch("/admin/users/{target_user_id}/role")
def update_user_role(
    target_user_id: str,
    body: RoleUpdateRequest,
    background_tasks: BackgroundTasks,
    admin_user=Depends(require_admin),
    db=Depends(get_db),
):
    new_role = body.role.upper().strip()
    if new_role not in {"USER", "ADMIN"}:
        raise HTTPException(status_code=400, detail="Role must be USER or ADMIN")

    with db.cursor() as cur:
        cur.execute(
            "UPDATE users SET role = %s WHERE id = %s RETURNING id::text AS id, full_name, email, mobile, role",
            (new_role, target_user_id),
        )
        updated = cur.fetchone()
    db.commit()

    if not updated:
        raise HTTPException(status_code=404, detail="User not found")
    payload = {
        **dict(updated),
        "plan": "FREE",
        "status": "ROLE_UPDATED",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    background_tasks.add_task(trigger_n8n_user_sync, payload, "ROLE_UPDATED")
    return dict(updated)


class SheetSyncRequest(BaseModel):
    active_emails: list[str]

@app.post("/internal/sync-sheets")
def sync_sheets(body: SheetSyncRequest, request: Request, db=Depends(get_db)):
    if request.headers.get("X-Sync-Secret") != "TRADENOVA_SYNC_2026":
        raise HTTPException(status_code=403, detail="Forbidden")
    active = [e.lower().strip() for e in body.active_emails if e and e.strip()]
    with db.cursor() as cur:
        if active:
            cur.execute("DELETE FROM users WHERE LOWER(email) != ALL(%s) RETURNING email", (active,))
        else:
            cur.execute("DELETE FROM users RETURNING email")
        deleted = [r["email"] for r in cur.fetchall()]
        db.commit()
    return {"ok": True, "deleted_count": len(deleted), "deleted_emails": deleted}


# ==========================================
# TRADING CLASSES & BROKER LINKS (PHASE 1)
# ==========================================

class ClassCreateRequest(BaseModel):
    title: str
    topic: str
    description: Optional[str] = None
    scheduled_at: str
    live_meeting_link: Optional[str] = None
    recording_url: Optional[str] = None
    status: str = "UPCOMING"


class ClassUpdateRequest(BaseModel):
    title: Optional[str] = None
    topic: Optional[str] = None
    description: Optional[str] = None
    scheduled_at: Optional[str] = None
    live_meeting_link: Optional[str] = None
    recording_url: Optional[str] = None
    status: Optional[str] = None


class BrokerCreateRequest(BaseModel):
    broker_name: str
    referral_url: str
    ib_code: Optional[str] = None
    instructions: Optional[str] = None
    is_active: bool = True


class BrokerUpdateRequest(BaseModel):
    broker_name: Optional[str] = None
    referral_url: Optional[str] = None
    ib_code: Optional[str] = None
    instructions: Optional[str] = None
    is_active: Optional[bool] = None


def _serialize_class(r: dict) -> dict:
    r = dict(r)
    r["id"] = str(r["id"])
    if r.get("scheduled_at"):
        r["scheduled_at"] = r["scheduled_at"].isoformat()
    if r.get("created_at"):
        r["created_at"] = r["created_at"].isoformat()
    return r


def _serialize_broker(r: dict) -> dict:
    r = dict(r)
    r["id"] = str(r["id"])
    if r.get("updated_at"):
        r["updated_at"] = r["updated_at"].isoformat()
    return r


@app.get("/classes")
def list_classes(db=Depends(get_db)):
    with db.cursor() as cur:
        cur.execute(
            """
            SELECT id, title, topic, description, scheduled_at, live_meeting_link, recording_url, status, created_at
            FROM trading_classes
            ORDER BY scheduled_at DESC
            """
        )
        rows = [_serialize_class(r) for r in cur.fetchall()]
    return {"classes": rows}


@app.post("/admin/classes", status_code=status.HTTP_201_CREATED)
def create_class(
    body: ClassCreateRequest,
    admin_user=Depends(require_admin),
    db=Depends(get_db),
):
    with db.cursor() as cur:
        cur.execute(
            """
            INSERT INTO trading_classes (title, topic, description, scheduled_at, live_meeting_link, recording_url, status)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            RETURNING id, title, topic, description, scheduled_at, live_meeting_link, recording_url, status, created_at
            """,
            (
                body.title.strip(),
                body.topic.strip(),
                body.description,
                body.scheduled_at,
                body.live_meeting_link,
                body.recording_url,
                body.status.upper(),
            ),
        )
        row = _serialize_class(cur.fetchone())
    db.commit()
    return row


@app.patch("/admin/classes/{class_id}")
def update_class(
    class_id: str,
    body: ClassUpdateRequest,
    admin_user=Depends(require_admin),
    db=Depends(get_db),
):
    fields = {k: v for k, v in body.dict().items() if v is not None}
    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update")
    if "status" in fields:
        fields["status"] = fields["status"].upper()

    set_clause = ", ".join(f"{k} = %s" for k in fields.keys())
    values = list(fields.values()) + [class_id]

    with db.cursor() as cur:
        cur.execute(
            f"""
            UPDATE trading_classes
            SET {set_clause}
            WHERE id = %s
            RETURNING id, title, topic, description, scheduled_at, live_meeting_link, recording_url, status, created_at
            """,
            values,
        )
        row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Class not found")
    db.commit()
    return _serialize_class(row)


@app.delete("/admin/classes/{class_id}")
def delete_class(
    class_id: str,
    admin_user=Depends(require_admin),
    db=Depends(get_db),
):
    with db.cursor() as cur:
        cur.execute("DELETE FROM trading_classes WHERE id = %s RETURNING id", (class_id,))
        row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Class not found")
    db.commit()
    return {"ok": True, "deleted_id": class_id}


@app.get("/brokers")
def list_active_brokers(db=Depends(get_db)):
    with db.cursor() as cur:
        cur.execute(
            """
            SELECT id, broker_name, referral_url, ib_code, instructions, is_active, updated_at
            FROM broker_links
            WHERE is_active = TRUE
            ORDER BY updated_at DESC
            """
        )
        rows = [_serialize_broker(r) for r in cur.fetchall()]
    return {"brokers": rows}


@app.get("/admin/brokers")
def list_all_brokers(admin_user=Depends(require_admin), db=Depends(get_db)):
    with db.cursor() as cur:
        cur.execute(
            """
            SELECT id, broker_name, referral_url, ib_code, instructions, is_active, updated_at
            FROM broker_links
            ORDER BY updated_at DESC
            """
        )
        rows = [_serialize_broker(r) for r in cur.fetchall()]
    return {"brokers": rows}


@app.post("/admin/brokers", status_code=status.HTTP_201_CREATED)
def create_broker(
    body: BrokerCreateRequest,
    admin_user=Depends(require_admin),
    db=Depends(get_db),
):
    with db.cursor() as cur:
        cur.execute(
            """
            INSERT INTO broker_links (broker_name, referral_url, ib_code, instructions, is_active)
            VALUES (%s, %s, %s, %s, %s)
            RETURNING id, broker_name, referral_url, ib_code, instructions, is_active, updated_at
            """,
            (body.broker_name.strip(), body.referral_url.strip(), body.ib_code, body.instructions, body.is_active),
        )
        row = _serialize_broker(cur.fetchone())
    db.commit()
    return row


@app.patch("/admin/brokers/{broker_id}")
def update_broker(
    broker_id: str,
    body: BrokerUpdateRequest,
    admin_user=Depends(require_admin),
    db=Depends(get_db),
):
    fields = {k: v for k, v in body.dict().items() if v is not None}
    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clause = ", ".join(f"{k} = %s" for k in fields.keys()) + ", updated_at = NOW()"
    values = list(fields.values()) + [broker_id]

    with db.cursor() as cur:
        cur.execute(
            f"""
            UPDATE broker_links
            SET {set_clause}
            WHERE id = %s
            RETURNING id, broker_name, referral_url, ib_code, instructions, is_active, updated_at
            """,
            values,
        )
        row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Broker link not found")
    db.commit()
    return _serialize_broker(row)


# --- 24/7 Telegram Bot Auto-Reply Webhook ---
import json as _json
import urllib.request as _urllib_req

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")


def _ensure_tg_table(cur):
    cur.execute("""
        CREATE TABLE IF NOT EXISTS telegram_subscribers (
            chat_id BIGINT PRIMARY KEY,
            chat_type TEXT NOT NULL DEFAULT 'private',
            updated_at TIMESTAMPTZ DEFAULT NOW()
        )
    """)

def _save_tg_subscriber(chat_id: int, chat_type: str):
    try:
        conn = psycopg2.connect(DATABASE_URL)
        with conn.cursor() as cur:
            _ensure_tg_table(cur)
            cur.execute(
                """
                INSERT INTO telegram_subscribers (chat_id, chat_type, updated_at)
                VALUES (%s, %s, NOW())
                ON CONFLICT (chat_id) DO UPDATE SET chat_type = EXCLUDED.chat_type, updated_at = NOW()
                """,
                (chat_id, chat_type or "private"),
            )
        conn.commit()
        conn.close()
    except Exception:
        pass

def _broadcast_signal_to_telegram(sig, db):
    if not TELEGRAM_BOT_TOKEN:
        return
    chat_ids = set()
    env_ch = os.getenv("TELEGRAM_CHANNEL_ID", "").strip()
    if env_ch:
        chat_ids.add(env_ch)
    try:
        with db.cursor() as cur:
            _ensure_tg_table(cur)
            cur.execute("SELECT chat_id FROM telegram_subscribers")
            for r in cur.fetchall():
                chat_ids.add(r["chat_id"] if isinstance(r, dict) else r[0])
            cur.execute("SELECT telegram_user_id FROM users WHERE telegram_user_id IS NOT NULL AND telegram_user_id <> ''")
            for r in cur.fetchall():
                val = r["telegram_user_id"] if isinstance(r, dict) else r[0]
                if str(val).lstrip("-").isdigit():
                    chat_ids.add(int(val))
        db.commit()
    except Exception:
        pass

    if not chat_ids:
        return

    s = sig if isinstance(sig, dict) else {
        "symbol": sig[1], "direction": sig[2], "entry_zone": sig[3],
        "stop_loss": sig[4], "tp1": sig[5], "tp2": sig[6],
        "risk_reward": sig[7], "timeframe": sig[8], "analysis": sig[9],
    }

    msg_text = (
        f"🚨 *NEW TRADENOVA SIGNAL* 🚨\n\n"
        f"📊 *Pair:* {s.get('symbol')}\n"
        f"📈 *Action:* {s.get('direction')}\n"
        f"🎯 *Entry:* {s.get('entry_zone')}\n"
        f"🛑 *Stop Loss:* {s.get('stop_loss')}\n"
        f"✅ *TP 1:* {s.get('tp1')}\n"
        f"✅ *TP 2:* {s.get('tp2')}\n"
        f"⚖️ *R:R:* {s.get('risk_reward') or '-'}\n"
        f"⏱ *Timeframe:* {s.get('timeframe')}\n\n"
        f"📝 *Analysis:*\n{s.get('analysis') or 'Trade with proper risk management.'}"
    )

    for cid in chat_ids:
        payload = {"chat_id": cid, "text": msg_text, "parse_mode": "Markdown"}
        req = _urllib_req.Request(
            f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage",
            data=_json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            _urllib_req.urlopen(req, timeout=4)
        except Exception:
            pass

@app.post("/telegram/webhook")
async def telegram_webhook(request: Request):
    if not TELEGRAM_BOT_TOKEN:
        return {"ok": False, "error": "TELEGRAM_BOT_TOKEN not set"}
    try:
        data = await request.json()
    except Exception:
        return {"ok": True}

    msg = data.get("message") or data.get("channel_post") or {}
    chat_id = msg.get("chat", {}).get("id")
    chat_type = msg.get("chat", {}).get("type")
    text_in = (msg.get("text") or "").strip().lower()

    if not chat_id:
        return {"ok": True}
    _save_tg_subscriber(int(chat_id), chat_type)

    # Signal broadcast par reply mat karo
    if "tradenova signal" in text_in or "welcome to tradenova" in text_in:
        return {"ok": True}

    # Channel ya group mein sirf greeting/query par reply karo
    if chat_type != "private":
        triggers = ("hi", "hii", "hiii", "hello", "hey", "/start", "start", "help", "course", "broker", "link")
        if not any(t in text_in for t in triggers):
            return {"ok": True}

    reply_text = (
        "👋 *Welcome to TradeNova — 100% Free XAUUSD Signals!*\n\n"
        "🔥 *Free Live Signals Channel:*\n"
        "Daily Gold (XAUUSD) Entry, SL, TP1 & TP2 bilkul free.\n\n"
        "🏦 *Official Broker Partner (EC Markets):*\n"
        "Low spreads & fast execution — IB Code: `WT0TB`\n\n"
        "🎓 *Full Trading Basic to Advanced Course:*\n"
        "Complete program sirf *₹9,999* mein (Dashboard → Classes section mein available).\n\n"
        "Niche diye buttons se abhi join karo 👇"
    )

    payload = {
        "chat_id": chat_id,
        "text": reply_text,
        "parse_mode": "Markdown",
        "reply_markup": {
            "inline_keyboard": [
                [{"text": "📢 Join Free Signals Channel", "url": "https://t.me/+3ZaY9ztstnY1MmQ1"}],
                [{"text": "🏦 Open EC Markets Account (WT0TB)", "url": "https://ib.ecmarkets.com/PL/2/WT0TB"}],
                [{"text": "🌐 Open TradeNova Dashboard", "url": "https://tradenovaofficially.vercel.app"}],
            ]
        },
    }

    req = _urllib_req.Request(
        f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage",
        data=_json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        _urllib_req.urlopen(req, timeout=5)
    except Exception:
        pass
    return {"ok": True}
