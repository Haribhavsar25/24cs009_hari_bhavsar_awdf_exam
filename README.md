# SwiftParcel — Courier Booking & Tracking System

**Examination:** ITUE301 – SET A  
**Student Name:** Hari Bhavsar  
**Roll Number:** 24CS009  
**GitHub Repository:** [https://github.com/Haribhavsar25/24cs009_hari_bhavsar_awdf_exam](https://github.com/Haribhavsar25/24cs009_hari_bhavsar_awdf_exam)

---

## 1. Project Introduction

SwiftParcel is a full-stack courier booking, dispatch, and parcel tracking web application built with the MERN stack (MongoDB, Express.js, React.js, Node.js). It enables customers to register, authenticate with JWT, calculate live shipping fares, book parcels from operational city hubs, track shipments across delivery milestones, and cancel booked parcels. Logistics agents can manage operational hub availability and advance parcel statuses strictly through the required delivery pipeline.

---

## 2. Features

- **JWT Authentication & Role-Based Authorization:** Secure registration and login using `bcrypt` password hashing, `jsonwebtoken`, `authGuard` middleware, and `authorize('agent')` role guards. Password hashes are never exposed in API responses.
- **Dynamic Pricing Engine:** Live client-side fare preview while typing and authoritative server-side calculation:
  - Standard: `50 + (20 × weightKg)`
  - Express: `(50 + (20 × weightKg)) × 1.5` (rounded to the nearest rupee)
- **Operational Hub Validation:** Only hubs with `isOperational: true` can accept new parcel bookings.
- **Strict Parcel Lifecycle:**
  - Customers can cancel only their own parcels and only when status is `booked`.
  - Agents can advance status strictly in sequence: `booked → in-transit → out-for-delivery → delivered`.
- **Coloured Status Badges & Express Tag:** `ParcelCard` renders colour-coded badges (`booked`: Blue, `in-transit`: Orange, `out-for-delivery`: Purple, `delivered`: Green, `cancelled`: Grey) and displays an `EXPRESS` tag exclusively for express parcels.
- **In-Memory Hub Caching (`node-cache`):** `GET /api/v1/hubs` caches results for 60 seconds with `X-Cache: MISS` / `X-Cache: HIT` response headers and automatic cache invalidation on `PATCH /api/v1/hubs/:id`.
- **Event-Driven Background Notifications:** `EventEmitter` (`parcel-booked`) dispatches an asynchronous 2-second notification job without blocking the `POST /api/v1/parcels` HTTP response.
- **Code-Splitting with `React.lazy` & `Suspense`:** `AgentPanel` is dynamically imported as an isolated Vite chunk so regular customers do not download agent dashboard code.

---

## 3. Technologies Used

- **Frontend:** React 18, Vite 6, React Router DOM 7, Axios, Context API, CSS3
- **Backend:** Node.js, Express.js, Mongoose, `jsonwebtoken`, `bcrypt`, `node-cache`, `cors`, `dotenv`
- **Database:** MongoDB (Collections: `customers`, `hubs`, `parcels`)

---

## 4. Project Folder Structure

```text
24cs009_awdf/
├── .env.example
├── .gitignore
├── README.md
├── 24CS009_SetA_Report.pdf
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   ├── cache.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   └── seed/
│       └── seedHubs.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.css
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── api/
        │   └── client.js
        ├── components/
        │   ├── NavBar.jsx
        │   ├── ParcelCard.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        └── pages/
            ├── AgentPanel.jsx
            ├── BookParcelPage.jsx
            ├── LoginPage.jsx
            └── MyParcelsPage.jsx
```

---

## 5. Installation Instructions

Clone the repository and install dependencies for both backend and frontend:

```bash
git clone https://github.com/Haribhavsar25/24cs009_hari_bhavsar_awdf_exam.git
cd 24cs009_hari_bhavsar_awdf_exam
```

---

## 6. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Build check:
```bash
npm run build
```

---

## 7. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Optional manual hub seed (the server also auto-seeds 4 hubs—3 operational, 1 non-operational—on startup if the `hubs` collection is empty):

```bash
npm run seed
```

---

## 8. MongoDB Configuration

SwiftParcel uses three Mongoose models mapped to exact collections:
- `Customer` → `customers`
- `Hub` → `hubs` (with 6-digit pincode validation `/^\d{6}$/`)
- `Parcel` → `parcels` (with compound index `{ customerId: 1, createdAt: -1 }`)

You can connect to either:
1. **Local MongoDB:** `mongodb://127.0.0.1:27017/swiftparcel` (ensure the `mongod` service is running on port `27017`), or
2. **MongoDB Atlas:** Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), whitelist your IP, and paste the SRV connection string into `backend/.env` as `MONGODB_URI`.

---

## 9. Environment Variable Configuration

Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=replace_with_a_strong_secret_key
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

Create `frontend/.env` from `frontend/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

> **Security Note:** `.env` files and `node_modules/` are excluded via `.gitignore`. Never commit real passwords, JWT secrets, or MongoDB credentials.

---

## 10. API Endpoint Documentation

Base URL: `http://localhost:5000/api/v1`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new customer or agent; returns JWT + sanitized user |
| `POST` | `/auth/login` | Public | Authenticate user with email & password; returns JWT |
| `GET` | `/auth/me` | Authenticated | Return current authenticated user profile |
| `GET` | `/hubs` | Public | Fetch all hubs (`node-cache` 60s TTL, `X-Cache: MISS/HIT`) |
| `PATCH` | `/hubs/:id` | Agent only | Update hub details / `isOperational` and invalidate hub cache |
| `POST` | `/parcels` | Authenticated | Book a parcel from an operational hub; emits `parcel-booked` |
| `GET` | `/parcels/my` | Authenticated | List logged-in customer's parcels (supports `?status=...`) |
| `GET` | `/parcels` | Agent only | List all parcels across customers (supports `?status=...`) |
| `PATCH` | `/parcels/:id/cancel` | Owner only | Cancel a parcel if owned by caller and status is `booked` |
| `PATCH` | `/parcels/:id/status` | Agent only | Advance status strictly: `booked → in-transit → out-for-delivery → delivered` |

---

## 11. Richardson Maturity Model Explanation

SwiftParcel's REST API aligns with **Level 2** of the Richardson Maturity Model:

- **Level 0 (Swamp of POX):** Single URI endpoint (e.g. `/api`) using `POST` for all actions.
- **Level 1 (Resources):** Separates domain entities into distinct resource URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/auth`).
- **Level 2 (HTTP Verbs & Status Codes):** Uses proper HTTP semantics (`POST` to create, `GET` to read, `PATCH` for partial state transitions like `/cancel`, `/status`, and hub updates) together with accurate status codes (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`).
- **Level 3 (HATEOAS):** Would embed hypermedia `_links` in every JSON payload to advertise valid next actions (e.g., linking `cancel` only when `status === 'booked'`). SwiftParcel currently stops at Level 2, keeping payloads compact for the React SPA.

---

## 12. Lazy-Loading Bundle-Size Comparison

`AgentPanel` is loaded via `React.lazy(() => import('./pages/AgentPanel'))` and wrapped in `<Suspense>` inside `frontend/src/App.jsx`.

Actual `vite build` output observed on this project:

| Build Artifact | Size (Raw) | Size (Gzip) | Purpose |
| :--- | :--- | :--- | :--- |
| `dist/index.html` | `0.44 kB` | `0.31 kB` | Entry HTML shell |
| `dist/assets/index-KI25TK9m.css` | `10.97 kB` | `3.01 kB` | Application stylesheet |
| `dist/assets/index-wY8f4BBu.js` | `263.32 kB` | `88.31 kB` | Main customer bundle (Auth, Booking, MyParcels) |
| `dist/assets/AgentPanel-BUBifQLx.js` | `5.47 kB` | `1.85 kB` | Separate lazy-loaded chunk fetched only for `/agent` |

Without `React.lazy`, the `5.47 kB` (`1.85 kB` gzip) `AgentPanel` module would be merged into the main `index.js` bundle (`268.79 kB` total raw), forcing every customer to download agent-only UI code on initial page load.

---

## 13. Cache Performance Comparison

`GET /api/v1/hubs` uses `node-cache` (`stdTTL: 60` seconds).
- On a cold cache (or after `PATCH /api/v1/hubs/:id` invalidates the key), MongoDB is queried and the response includes `X-Cache: MISS`.
- Subsequent requests within 60 seconds are served directly from memory with `X-Cache: HIT`.

Actual measured response times against MongoDB Atlas (`SwiftParcelDB`):

| Request # | Cache State | Response Time (ms) | Notes |
| :--- | :--- | :--- | :--- |
| 1 | `MISS` | `27.56 ms` | Cold fetch from MongoDB Atlas after `PATCH /hubs/:id` invalidation |
| 2 | `MISS` | `26.90 ms` | Cold fetch from MongoDB Atlas after `PATCH /hubs/:id` invalidation |
| 3 | `MISS` | `28.31 ms` | Cold fetch from MongoDB Atlas after `PATCH /hubs/:id` invalidation |
| **Average MISS** | **`MISS`** | **`27.59 ms`** | Mean of 3 MongoDB Atlas queries |
| 1 | `HIT` | `0.59 ms` | Served from `node-cache` |
| 2 | `HIT` | `0.37 ms` | Served from `node-cache` |
| 3 | `HIT` | `0.34 ms` | Served from `node-cache` |
| **Average HIT** | **`HIT`** | **`0.43 ms`** | Mean of 3 in-memory cache hits (~64× faster) |

---

## 14. Scaling Analysis for Three Backend Instances

When scaling SwiftParcel horizontally behind a load balancer (e.g., NGINX or AWS ALB) across **3 Node.js backend instances**, two in-process components behave differently:

1. **`node-cache` (In-Memory Hub Cache):**
   - Each of the 3 instances maintains its own local RAM cache.
   - If an agent sends `PATCH /api/v1/hubs/:id` to **Instance 1**, only Instance 1's `hubCache` is invalidated. **Instances 2 and 3** will continue serving stale hub data for up to 60 seconds (`stdTTL: 60`), potentially allowing bookings on a hub that was just marked non-operational.
   - **Solution:** Replace `node-cache` with a centralized distributed cache such as **Redis** so all 3 instances share one cache store and invalidation (`DEL all_hubs`) takes effect globally and immediately.
2. **`EventEmitter` (`parcel-booked` Notifications):**
   - `EventEmitter` runs inside the single Node.js process that handled the `POST /api/v1/parcels` request. While each instance processes its own booked parcels without duplicating events across instances, in-flight 2-second notifications are lost if an instance restarts or crashes mid-flight.
   - **Solution:** Move background notification jobs to a persistent message queue (e.g., **BullMQ + Redis** or **RabbitMQ**) so jobs survive process restarts and can be retried by any available worker.

---

## 15. Instructions to Run the Project

### Terminal 1 — Start Backend
```bash
cd backend
cp .env.example .env
# Edit backend/.env to set MONGODB_URI and JWT_SECRET
npm install
npm run dev
```
Backend runs at: `http://localhost:5000`

### Terminal 2 — Start Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Frontend runs at: `http://localhost:5173`
