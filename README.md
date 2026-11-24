# 🍸 DrinkIt — Full-Stack Quick-Commerce Alcohol & Snacks Delivery Platform

[![Next.js 14](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React 18](https://img.shields.io/badge/React-18-blue?style=for-the-badge&logo=react)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-green?style=for-the-badge&logo=node.js)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express-4.18-lightgrey?style=for-the-badge&logo=express)](https://expressjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?style=for-the-badge&logo=postgresql)](https://www.postgresql.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-6.0-47A248?style=for-the-badge&logo=mongodb)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-7.0-DC382D?style=for-the-badge&logo=redis)](https://redis.io/)
[![Apache Kafka](https://img.shields.io/badge/Apache_Kafka-7.4-231F20?style=for-the-badge&logo=apachekafka)](https://kafka.apache.org/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.6-010101?style=for-the-badge&logo=socket.io)](https://socket.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.3-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Enabled-2496ED?style=for-the-badge&logo=docker)](https://www.docker.com/)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-Ready-326CE5?style=for-the-badge&logo=kubernetes)](https://kubernetes.io/)

**DrinkIt** is a production-ready, ultra-low latency quick-commerce platform engineered specifically for on-demand beverage, cocktail mixer, and gourmet bar snack delivery (inspired by Blinkit, Swiggy Instamart, and Drizly).

It combines **polyglot persistence** (Neon PostgreSQL + MongoDB Atlas + Upstash Redis), an **event-driven streaming pipeline** (Apache Kafka with graceful zero-broker direct Socket.io fallback), an automated **State Excise Compliance Engine**, **geospatial driver auto-dispatch** via Haversine trigonometry, **distributed stock locking** with atomic 10-minute reservation TTLs, **AI-powered Drink & Snack Sommelier pairings**, and a seamless **Razorpay payment gateway** wrapped in an ultra-responsive dark-mode Next.js 14 web application.

---

## ⚡ 1-Click Recruiter Demo Access

DrinkIt features a **1-Click Demo Login Bar** on the `/login` page. Seeded accounts are ready out of the box:

| Role | Demo Email | Password | Pre-Configured State | Landing Page |
| :--- | :--- | :--- | :--- | :--- |
| **Customer** | `customer@drinkit.com` | `Password@123` | Age 26 • AI KYC Verified • Gurugram Cyber Hub Address | `/` (Storefront) |
| **Administrator** | `admin@drinkit.com` | `Password@123` | Full Access to BI Analytics, Excise Rules, User Management | `/admin` (BI Dashboard) |
| **Delivery Partner** | `partner@drinkit.com` | `Password@123` | Active EV Bike • Online Status • Live GPS Telemetry | `/delivery` (Rider Portal) |

> **Tip**: Click any of the 3 role buttons on the `/login` page to sign in and redirect to the corresponding portal.

---

## 📑 Table of Contents

- [Architectural Overview](#-architectural-overview)
- [Key Engineering Highlights](#-key-engineering-highlights)
- [System Architecture & Data Flow](#-system-architecture--data-flow)
- [State Excise Compliance Engine](#-state-excise-compliance-engine)
- [Geospatial Dispatch & Dynamic Delivery Pricing](#-geospatial-dispatch--dynamic-delivery-pricing)
- [Distributed Stock Locking & Reservation Engine](#-distributed-stock-locking--reservation-engine)
- [AI Sommelier Drink & Snack Pairing Engine](#-ai-sommelier-drink--snack-pairing-engine)
- [Real-Time Tracking & Graceful Kafka Fallback](#-real-time-tracking--graceful-kafka-fallback)
- [GST Tax Invoice & Notification Pipeline](#-gst-tax-invoice--notification-pipeline)
- [Observability, Metrics & Admin BI Analytics](#-observability-metrics--admin-bi-analytics)
- [Repository Structure](#-repository-structure)
- [End-to-End Installation & Setup](#-end-to-end-installation--setup)
  - [Prerequisites](#prerequisites)
  - [Option A: Hybrid Cloud Setup (Neon + Atlas + Upstash)](#option-a-hybrid-cloud-setup-recommended)
  - [Option B: 100% Local Containerized Setup (Docker Compose)](#option-b-100-local-containerized-setup-docker-compose)
  - [Database Seeding](#database-seeding)
  - [Running Frontend & Backend](#running-frontend--backend)
- [API Reference](#-api-reference)
- [Kubernetes & Production Deployment](#-kubernetes--production-deployment)
  - [Deploying Backend to Render / Railway](#deploying-backend-to-render--railway)
  - [Deploying Frontend to Vercel](#deploying-frontend-to-vercel)
  - [Kubernetes Manifests (HPA, Ingress)](#kubernetes-manifests)
- [Stress Testing with k6](#-stress-testing-with-k6)
- [Playwright E2E Test Suite](#-playwright-e2e-test-suite)
- [Troubleshooting & FAQs](#-troubleshooting--faqs)

---

## 🏛️ Architectural Overview

DrinkIt solves the high-concurrency, geospatial, and regulatory challenges unique to alcohol quick-commerce:

1. **Polyglot Persistence Layer**:
   - **PostgreSQL 15 (Prisma ORM)**: Strictly enforces relational integrity for financial payments, user identities, role-based permissions, address coordinates, state excise policies, dry days, and order lifecycles.
   - **MongoDB 6 (Mongoose)**: Manages the dynamic beverage catalog, volume specifications (`750ml`, `6-pack 330ml`), alcohol by volume (`ABV`), and tasting notes.
   - **Redis 7 (ioredis)**: Delivers sub-millisecond query caching (`products:list:*`), distributed locks (`lock:product:*`), 10-minute cart reservation TTLs, and sliding-window rate limiting.
2. **Hybrid Real-Time Ingestion**:
   - High-frequency GPS updates are streamed through **Apache Kafka** (`delivery-location-updates` topic) with an automatic, zero-config **direct Socket.io fallback** (`order:{orderId}` room) when `ENABLE_KAFKA=false`.
3. **Automated Excise & Legal Compliance**:
   - Express middleware enforcing state delivery legality, age threshold checking against state statutes (Haryana: 21, Delhi: 25, Goa: 18), active dry-day calendar enforcement, and delivery operating hour windows (10:00 AM – 10:00 PM IST).
4. **Resilient Financial Transactions**:
   - Server-side cryptographic HMAC signature verification for **Razorpay** and **Stripe**, raw-body webhook ingestion, and automated reconciliation.

---

## ✨ Key Engineering Highlights

### 🏛️ State Excise Compliance Engine
- Modelled via `StatePolicy` and `DryDay` in PostgreSQL.
- Express middleware `enforceExciseCompliance` intercepts all checkout attempts (`POST /api/orders`):
  - Validates delivery state permission (`isDeliveryAllowed: false` blocks Gujarat & Bihar).
  - Cross-verifies user's AI-verified age against state minimums (e.g. 25 in Delhi/Maharashtra, 21 in Haryana, 18 in Goa).
  - Checks server operating time against `openHour` and `closeHour`.
  - Rejects checkout with clear `403 Forbidden` JSON if today is an active national or state dry day (e.g., Jan 26, Aug 15, Oct 2).
  - Admins can toggle policies and dry days via `/admin/compliance`.

### 📍 Geospatial Haversine Dispatch & Pricing
- Mathematical Haversine implementation in `backend/src/utils/geo.ts` computes distance (km) and estimated ETA between store coordinates (`28.4595, 77.0266`) and customer address.
- **Dynamic Delivery Pricing**: Base ₹30 for first 3km + ₹10/km thereafter (free delivery for orders exceeding ₹1500).
- **Auto-Dispatch Engine** (`backend/src/services/dispatchService.ts`): Upon payment confirmation, queries online delivery partners, calculates distances, assigns the nearest partner, and dispatches a WebSocket notification (`newOrderAssigned`).

### 🔒 Distributed Stock Locking & Auto-Restoration
- **Redis Mutex** (`backend/src/utils/redisLock.ts`): Acquires locks using atomic `SET NX EX` with cryptographically secure token release via Lua scripts.
- **Inventory Reservation**: Prevents checkout race conditions. Atomically decrements MongoDB stock and creates a temporary Redis key (`reservation:{orderId}`) with a 10-minute TTL.
- **Expiration Worker** (`backend/src/services/inventoryWorker.ts`): Periodic worker scans for abandoned `PENDING` orders, automatically cancels the order in PostgreSQL, and restores reserved stock to MongoDB.

### 🍸 AI Sommelier Pairing Engine
- Backend service `aiPairingService.ts` utilizes the Google Gemini API / OpenAI SDK to cross-examine current cart spirits with in-stock mixers and snacks from MongoDB.
- Recommends top 3 pairings with tasting notes (e.g., *"Single Malt Whiskey pairs with Salted Almonds"*).
- Pairings cached in Redis (`pairing:product:{productId}`) with a 24-hour TTL.
- Frontend features an interactive "Pairs Well With 🍸" horizontal drawer with 1-click "Add to Cart" capability.

### 🛰️ Live Leaflet Satellite Radar & Telemetry
- Client-side Leaflet integration (`components/delivery/DeliveryMap.tsx`) rendered with SSR disabled (`dynamic(() => ..., { ssr: false })`).
- Recruiter **"Simulate Rider GPS"** button triggers a 20-step waypoint simulation moving the delivery bike in real time over Socket.io.

---

## 🔄 System Architecture & Data Flow

```mermaid
flowchart TD
    subgraph ClientLayer["🖥️ Frontend Clients (Next.js 14 - Port 3001)"]
        Customer["Customer Storefront (/ & /products)"]
        Admin["Admin BI & Excise Portal (/admin)"]
        Partner["Delivery Partner App (/delivery)"]
        LiveMap["Live Leaflet Radar (/track/:orderId)"]
    end

    subgraph GatewayLayer["🌐 Express API Gateway (Port 5000)"]
        RateLimiter["Redis Sliding-Window Rate Limiter"]
        ExciseGuard["State Excise Compliance Middleware"]
        AuthMiddleware["JWT Token & Role Verification"]
        SocketServer["Socket.io Server (Rooms: order:id, partner:id)"]
    end

    subgraph ServiceLayer["⚙️ Core Business Engines"]
        LockService["Distributed Redis Lock (redisLock.ts)"]
        DispatchEngine["Haversine Auto-Dispatch (dispatchService.ts)"]
        PairingAI["AI Sommelier Pairing Engine (Gemini / OpenAI)"]
        InvoiceGen["GST PDF Generator (notificationConsumer.ts)"]
        InventoryWorker["10-Min Reservation Cleanup Worker"]
    end

    subgraph DataLayer["💾 Polyglot Data Store"]
        Postgres[("PostgreSQL 15 (Prisma)\nUsers, Orders, Policies, DryDays, Fleet")]
        Mongo[("MongoDB 6 (Mongoose)\nProducts, Categories, Inventory")]
        RedisCache[("Upstash Redis 7\nCache, Mutex Locks, TTL Reservations")]
        Kafka[("Apache Kafka Broker (Optional)\nTopic: delivery-location-updates")]
    end

    Customer -->|Browse & Checkout| RateLimiter --> ExciseGuard --> LockService
    LockService -->|Atomic Stock Lock| Mongo
    LockService -->|Order Creation| Postgres
    Customer -->|Live Map Tracking| LiveMap <-->|Socket Events| SocketServer
    Partner -->|GPS Broadcast| SocketServer
    Partner -->|GPS Ingestion| Kafka
    Kafka -->|Location Topic| Postgres
    Admin -->|Excise Policies & BI| Postgres
    Customer -->|AI Sommelier Recommendations| PairingAI <--> RedisCache
```

---

## 📁 Repository Structure

```
drinkit-project/
├── backend/                        # Express.js + TypeScript REST API
│   ├── prisma/
│   │   └── schema.prisma           # Relational schema (PostgreSQL)
│   ├── src/
│   │   ├── config/                 # DB, Redis (TLS), Kafka configurations
│   │   ├── controllers/            # Auth, Admin, Order, Product, Payment, Delivery
│   │   ├── middleware/             # Excise compliance, metrics, rate limiting, auth
│   │   ├── models/                 # Mongoose schemas (Product, Category)
│   │   ├── routes/                 # Express routers (/api/orders, /api/compliance, etc.)
│   │   ├── services/               # Auto-dispatch, AI Sommelier, Kafka consumer, workers
│   │   └── utils/                  # Haversine geo calculations, Redis locks, seeder
│   ├── Dockerfile                  # Multi-stage production container
│   └── package.json
│
├── frontend/                       # Next.js 14 App Router Web Client
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/             # /login (1-Click Demo), /register, /verify-age
│   │   │   ├── (main)/             # /products, /cart, /checkout, /profile/orders
│   │   │   ├── admin/              # /admin (BI), /compliance, /users, /delivery, /settings
│   │   │   ├── delivery/           # /delivery partner dashboard
│   │   │   └── track/              # /track/[orderId] live Leaflet GPS radar
│   │   ├── components/             # Reusable UI, DeliveryMap, CartDrawer, Navigation
│   │   ├── hooks/                  # useAuth, useCart, useOrders, useSocket
│   │   └── services/               # API client services (admin, order, product, auth)
│   ├── Dockerfile                  # Multi-stage Next.js production build
│   └── next.config.js              # Remote image domains & CSP config
│
├── kubernetes/                     # Production K8s manifests
│   ├── deployments.yaml            # Scaled frontend & backend pods
│   ├── services.yaml               # ClusterIP & LoadBalancer services
│   ├── hpa.yaml                    # Horizontal Pod Autoscaler (2-10 replicas)
│   ├── ingress.yaml                # NGINX Ingress controller configuration
│   └── configmap.yaml              # Environment configuration maps
│
├── load-tests/                     # k6 high-concurrency stress test script
├── monitoring/                     # Prometheus scraping & Grafana dashboards
├── docker-compose.yml              # Local container stack
├── render.yaml                     # Render.com web service blueprint
└── README.md
```

---

## 🛠️ End-to-End Installation & Setup

### Prerequisites
- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm** or **pnpm**
- **Git**
- **Docker Desktop** *(Optional: only required if running databases & Kafka locally)*

---

### Option A: Hybrid Cloud Setup (Recommended)
*Fastest setup using free-tier cloud databases without local memory overhead.*

1. **PostgreSQL**: Create a free database on [Neon.tech](https://neon.tech) and set `DATABASE_URL` (ensure `?sslmode=require`).
2. **MongoDB**: Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and set `MONGODB_URI`.
3. **Redis**: Create a free database on [Upstash Redis](https://upstash.com/redis) and set `REDIS_URL` (`rediss://...`).
4. **Kafka**: Leave `ENABLE_KAFKA=false` to use the automatic direct Socket.io mode.

#### 1. Setup Backend Environment (`backend/.env`):
```properties
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3001,http://localhost:3000

# Cloud Databases
DATABASE_URL="postgresql://user:password@ep-host.neon.tech/drinkit?sslmode=require"
MONGODB_URI="mongodb+srv://user:password@cluster0.mongodb.net/drinkit?retryWrites=true&w=majority"
REDIS_URL="rediss://default:token@host.upstash.io:6379"

# Security
JWT_SECRET="super_secret_drinkit_jwt_key_32_characters"
JWT_EXPIRES_IN="7d"

# Kafka (set to false for direct socket mode)
ENABLE_KAFKA=false
KAFKA_BROKERS="localhost:9092"

# Payment Gateways
RAZORPAY_KEY_ID="rzp_test_your_key_id"
RAZORPAY_KEY_SECRET="your_razorpay_secret"
RAZORPAY_WEBHOOK_SECRET="your_webhook_secret"

# AI Engine
OPENAI_API_KEY="sk-..."
```

#### 2. Setup Frontend Environment (`frontend/.env.local`):
```properties
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_your_key_id
```

---

### Option B: 100% Local Containerized Setup (Docker Compose)

From the project root, start all infrastructure containers:
```bash
docker compose up -d postgres mongodb redis zookeeper kafka
```

| Service | Host Port | Internal Port | Status Probe |
| :--- | :--- | :--- | :--- |
| **PostgreSQL** | `5433` | `5432` | `localhost:5433` |
| **MongoDB** | `27017` | `27017` | `localhost:27017` |
| **Redis** | `6379` | `6379` | `localhost:6379` |
| **Apache Kafka** | `9092` | `9092` | `localhost:9092` |
| **Zookeeper** | `2181` | `2181` | `localhost:2181` |

---

### Database Seeding

Run the automated seeder to push the schema and seed demo accounts, state policies, dry days, and beverage products:

```bash
cd backend

# 1. Generate Prisma Client
npx prisma generate

# 2. Push relational schema to PostgreSQL
npx prisma db push

# 3. Seed accounts, state excise rules, and product catalog
npm run seed
```

Output:
```text
⏳ Connecting to Database...
✅ PostgreSQL connected
✅ MongoDB connected
✅ Redis connected
👤 Seeding 1-Click Demo Accounts into PostgreSQL...
✅ Seeded 3 Demo Accounts (customer@drinkit.com, admin@drinkit.com, partner@drinkit.com)
🏛️ Seeding State Excise Policies into PostgreSQL...
✅ Seeded 7 State Policies
🚫 Seeding Dry Days into PostgreSQL...
✅ Seeded 4 National & State Dry Days
🗑️ Clearing existing products in MongoDB...
🌱 Inserting verified products into MongoDB...
✅ Successfully seeded 8 products!
👋 Seeding complete. All database connections closed.
```

---

### Running Frontend & Backend

#### 1. Start the Backend API (Port 5000)
```bash
cd backend
npm run dev
```

Startup log:
```text
✅ PostgreSQL connected
✅ MongoDB connected
✅ Redis connected
✅ Inventory expiration cleanup worker running (interval: 60s)
ℹ️ Kafka disabled via env - using direct Socket.io mode
🚀 Server running on port 5000
```

#### 2. Start the Frontend Application (Port 3001)
In a new terminal:
```bash
cd frontend
npm run dev
```

Open **[http://localhost:3001](http://localhost:3001)** in your browser!

---

## 📡 API Reference

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth Level |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register customer / partner account | Public |
| `POST` | `/api/auth/login` | Authenticate credentials and receive JWT | Public |
| `POST` | `/api/auth/verify-age` | Submit ID & selfie for AI age verification | 🔒 Authenticated |
| `GET` | `/api/auth/profile` | Retrieve authenticated user profile & addresses | 🔒 Authenticated |

### 🍾 Products & AI Sommelier (`/api/products`)
| Method | Endpoint | Description | Auth Level |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | Paginated product list with category & ABV filters | Public (Cached) |
| `GET` | `/api/products/:id` | Fetch product details & tasting notes | Public (Cached) |
| `GET` | `/api/products/:id/pairings`| Get AI Sommelier recommended mixers & snacks | Public (Cached 24h) |
| `POST` | `/api/cart/pairings` | Suggest pairings based on entire cart contents | Public |
| `POST` | `/api/products` | Create new product catalog item | 🔒 Admin |
| `PUT` | `/api/products/:id` | Update product details / stock | 🔒 Admin |
| `DELETE`| `/api/products/:id` | Archive / soft-delete product | 🔒 Admin |

### 🛍️ Orders & Compliance (`/api/orders`)
| Method | Endpoint | Description | Auth Level |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders` | Place order (runs `enforceExciseCompliance` & stock lock) | 🔒 User |
| `GET` | `/api/orders/my-orders` | Fetch user's order history | 🔒 User |
| `GET` | `/api/orders/:id` | Get order summary, delivery status & live telemetry | 🔒 User |
| `GET` | `/api/orders/:id/invoice` | Download official GST-compliant tax PDF invoice | 🔒 User |
| `PUT` | `/api/orders/:id/status` | Advance order status lifecycle | 🔒 Admin / Partner |

### 🏛️ State Excise Compliance (`/api/admin/compliance`)
| Method | Endpoint | Description | Auth Level |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/compliance/policies` | Retrieve all state legal drinking ages & hours | 🔒 Admin |
| `PATCH`| `/api/admin/compliance/policies/:id` | Toggle delivery permission & legal ages | 🔒 Admin |
| `GET` | `/api/admin/compliance/dry-days` | List active state & national dry days | 🔒 Admin |
| `POST` | `/api/admin/compliance/dry-days` | Add new dry day entry | 🔒 Admin |
| `DELETE`| `/api/admin/compliance/dry-days/:id` | Remove upcoming dry day | 🔒 Admin |

### 💳 Payments (`/api/payments`)
| Method | Endpoint | Description | Auth Level |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/payments/create-order` | Generate Razorpay order with server-verified amount | 🔒 User |
| `POST` | `/api/payments/verify` | Verify HMAC SHA256 signature & trigger dispatch | 🔒 User |
| `POST` | `/api/payments/webhook` | Raw-body webhook listener for gateway callbacks | Public (HMAC Verified) |

### 📍 Fleet & Real-Time Tracking (`/api/delivery` & `/api/track`)
| Method | Endpoint | Description | Auth Level |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/delivery/orders` | List dispatches assigned to partner | 🔒 Partner |
| `POST` | `/api/delivery/location` | Stream rider coordinates (Socket.io + DB) | 🔒 Partner |
| `POST` | `/api/delivery/status` | Toggle rider availability (`isOnline`) | 🔒 Partner |
| `POST` | `/api/track/simulate` | Trigger 20-step real-time GPS simulation on map | Public |

### 🩺 System Health & Observability (`/api/health` & `/metrics`)
| Method | Endpoint | Description | Auth Level |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Comprehensive health probe (Postgres, Mongo, Redis, Kafka) | Public |
| `GET` | `/metrics` | Prometheus metrics scraper endpoint | Public |
| `GET` | `/api/admin/analytics` | Business intelligence revenue time-series & metrics | 🔒 Admin |
| `GET` | `/api/admin/users` | User management directory with age-verification status | 🔒 Admin |
| `PATCH`| `/api/admin/users/:id/verify` | Toggle AI age-verification KYC status | 🔒 Admin |

---

## 🚢 Kubernetes & Production Deployment

### Deploying Backend to Render / Railway

The repository includes a ready-to-use [`render.yaml`](file:///c:/Users/risha/Code/New%20folder/drinkit-project/render.yaml) blueprint:
1. Connect your GitHub repository to **Render.com**.
2. Create a new **Web Service** pointing to the `backend/` directory.
3. Set build command: `npm install --legacy-peer-deps && npm run build`.
4. Set start command: `npm run start`.
5. Health check path: `/api/health`.
6. Add environment variables: `DATABASE_URL`, `MONGODB_URI`, `REDIS_URL`, `JWT_SECRET`, `ENABLE_KAFKA=false`, `FRONTEND_URL`.

### Deploying Frontend to Vercel

1. Import the repository on **Vercel**.
2. Select Root Directory as `frontend`.
3. Add Environment Variables:
   - `NEXT_PUBLIC_API_URL`: Your Render backend URL (e.g., `https://drinkit-backend.onrender.com/api`).
   - `NEXT_PUBLIC_SOCKET_URL`: Your Render backend root (e.g., `https://drinkit-backend.onrender.com`).
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID`: Your Razorpay test key.
4. Deploy!

### Kubernetes Manifests

Apply production manifests with Horizontal Pod Autoscaling (2 to 10 replicas):
```bash
# 1. ConfigMaps and Secrets
kubectl apply -f kubernetes/configmap.yaml
kubectl apply -f kubernetes/secrets.example.yaml

# 2. Deployments & Cluster Services
kubectl apply -f kubernetes/services.yaml
kubectl apply -f kubernetes/deployments.yaml

# 3. Horizontal Pod Autoscaler & Ingress
kubectl apply -f kubernetes/hpa.yaml
kubectl apply -f kubernetes/ingress.yaml
```

---

## ⚡ Stress Testing with k6

Simulate 100 concurrent users browsing cached products and 20 concurrent users attempting simultaneous checkout on a single bottle to verify the distributed stock locking engine:

```bash
# Run k6 concurrency test
k6 run load-tests/checkout-stress.js
```

Observe real-time telemetry on Prometheus (`http://localhost:9090`) and Grafana (`http://localhost:3000`):
- Cache hit ratio (`X-Cache: HIT`) > 90% with sub-50ms p95 latency.
- Zero overselling: atomic `201 Created` on remaining inventory vs `409 Conflict` on exhausted stock.

---

## 🧪 Playwright E2E Test Suite

End-to-end browser tests validate user registration, catalog search, age-verification gating, checkout, and live tracking:

```bash
cd frontend
npm run test:e2e
```

Test specifications covered:
- `auth-and-catalog.spec.ts`: Login, registration, category filtration, and ABV sorting.
- `checkout-and-compliance.spec.ts`: State excise compliance checks, dry day blocking, and dynamic delivery fee calculations.
- `live-tracking.spec.ts`: Live Leaflet radar rendering, WebSocket order room connection, and GPS waypoint updates.

---

## ❓ Troubleshooting & FAQs

<details>
<summary><b>1. Error: <code>NOPERM this user has no permissions to run the 'script' command</code></b></summary>

- **Cause**: Upstash Redis default user tokens do not have access to the Lua `SCRIPT LOAD` command required by older rate-limiting libraries.
- **Fix**: DrinkIt includes a built-in `UniversalRedisStore` (`backend/src/middleware/rateLimiter.ts`) that uses native atomic `INCR` + `EXPIRE` commands, completely eliminating the need for Lua scripts and guaranteeing 100% compatibility with all cloud Redis providers.
</details>

<details>
<summary><b>2. Error: <code>Failed to connect to Kafka: ECONNREFUSED localhost:9092</code></b></summary>

- **Cause**: Running locally or on free cloud tiers without Docker or Kafka running.
- **Fix**: Set `ENABLE_KAFKA=false` in `backend/.env`. DrinkIt will automatically switch to direct Socket.io mode (`ℹ️ Kafka disabled via env - using direct Socket.io mode`), and live GPS tracking will work seamlessly.
</details>

<details>
<summary><b>3. Neon PostgreSQL Cold-Start Delay</b></summary>

- **Cause**: Neon free-tier compute automatically suspends after 5 minutes of inactivity and takes 1–3 seconds to wake up on the first incoming query.
- **Fix**: `connectDB()` in `backend/src/config/database.ts` is configured with non-blocking cold-start tolerance. Instead of crashing the server on boot, it logs a warning while Prisma automatically reconnects when Neon finishes resuming.
</details>

<details>
<summary><b>4. Port 3000 Conflict with Grafana</b></summary>

- **Cause**: Next.js defaults to port 3000, which is also used by Grafana.
- **Fix**: DrinkIt frontend is configured to run on **port 3001** (`npm run dev -p 3001`).
</details>

---

## 📄 License

This project is licensed under the [MIT License](LICENSE). Built for high-performance quick-commerce engineering and technical demonstrations.
