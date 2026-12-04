# 🌱 FarmLink

**Pool your harvest. Command wholesale prices. Zero middlemen.**

FarmLink is a full-stack web platform that connects smallholder farmers in Kenya directly to commercial off-takers. Farmers log their expected harvests into regional **aggregation pools**; buyers browse those pools, reserve bulk volume, and pay through **Stripe** or **M-Pesa**. An admin dashboard gives platform operators a live view of users, harvests, pools, and payment revenue.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [How It Works](#how-it-works)
- [API Reference](#api-reference)
- [Data Models](#data-models)
- [Frontend Routes](#frontend-routes)

---

## Features

### For farmers
- Register and sign in with email and password (JWT-based sessions)
- **Log a harvest** with crop, quantity (kg), harvest date, quality grade, and notes
- **Pin the farm location** on an interactive Leaflet map
- Join an existing pool for the same crop and hub, or automatically create a new one
- **Farmer Portal** showing active pledged yield, pending payout, yield bought, and a full pledge history table
- Transparent payout estimate: gross payout minus a 3% logistics fee

### For buyers
- Browse the **Wholesale Marketplace** with search (crop or hub) and category filters (Tubers, Alliums, Vegetables, Legumes)
- View a pool's progress, contract rate, cutoff date, and a **map of contributing farms**
- Reserve volume and check out with:
  - **Stripe** hosted checkout (card)
  - **M-Pesa STK Push** (simulated, with status polling)
- A 2% QA & logistics fee is added at checkout

### For admins
- **Admin Statistics** dashboard (read-only), covering:
  - User counts by role
  - Harvest logs by status, total pledged kg, and gross/net/logistics payout totals
  - Pool counts by status, target vs. pooled volume, and average fill rate
  - Checkout revenue, split by Stripe and M-Pesa
  - Per-hub and per-crop breakdown

---

## Tech Stack

| Layer     | Technology |
|-----------|------------|
| Frontend  | React, React Router v6, `react-router-hash-link`, Axios, `react-icons`, Leaflet / `react-leaflet`, plain CSS |
| Backend   | Node.js, Express |
| Database  | MongoDB with Mongoose |
| Auth      | JSON Web Tokens (`jsonwebtoken`), password hashing with `bcryptjs` |
| Payments  | Stripe Checkout, simulated Safaricom M-Pesa STK Push |

---

## Project Structure

```
farmlink/
├── client/                         # React frontend
│   └── src/
│       ├── App.js                  # Routes
│       ├── App.css                 # Global styles
│       ├── components/
│       │   └── Header.js           # Navigation bar (role-aware links)
│       ├── pages/
│       │   ├── HomePage.js
│       │   ├── SignUpPage.js
│       │   ├── LoginPage.js
│       │   ├── MarketplacePage.js
│       │   ├── ReserveBatchPage.js
│       │   ├── CheckoutPage.js
│       │   ├── LogHarvestPage.js
│       │   ├── FarmerPortalPage.js
│       │   └── AdminPage.js
│       └── services/
│           └── api.js              # Axios instance with JWT interceptor
│
└── server/                         # Express backend
    ├── app.js                      # Server entry point
    ├── models/
    │   ├── User.js
    │   ├── Pool.js
    │   ├── Pledge.js
    │   └── Reservation.js
    └── routes/
        ├── authRoutes.js
        ├── poolRoutes.js
        ├── pledgeRoutes.js
        ├── paymentRoutes.js
        └── adminRoutes.js
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- [MongoDB](https://www.mongodb.com/) running locally, or a MongoDB Atlas connection string
- A [Stripe](https://stripe.com/) account (test mode is fine) for card payments

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/farmlink.git
cd farmlink
```

### 2. Set up the server

```bash
cd server
npm install
```

Create a `.env` file in `server/` (see [Environment Variables](#environment-variables)), then start the API:

```bash
npm start
```

The API runs on `http://localhost:5000`. Check it with `GET /health`.

### 3. Set up the client

```bash
cd client
npm install
npm start
```

The app runs on `http://localhost:3000`.

### 4. Create the admin account

Public registration is limited to the `FARMER` and `BUYER` roles, and the email `admin@farmlink.co.ke` is reserved and cannot be registered through the API. To get an admin account, insert a user directly into MongoDB with:

- `email`: `admin@farmlink.co.ke`
- `role`: `ADMIN`
- `passwordHash`: a bcrypt hash of your chosen password

You can generate the hash with a short Node script:

```js
const bcrypt = require('bcryptjs');
bcrypt.hash('your-strong-password', 10).then(console.log);
```

An admin must match **both** the reserved email and the `ADMIN` role to access `/api/admin/stats`.

---

## Environment Variables

### Server (`server/.env`)

| Variable            | Description                                   | Default                              |
|---------------------|-----------------------------------------------|--------------------------------------|
| `PORT`              | Port the API listens on                       | `5000`                               |
| `MONGO_URI`         | MongoDB connection string                     | `mongodb://localhost:27017/farmlink` |
| `JWT_SECRET`        | Secret used to sign JWTs                      | **Set your own, always**             |
| `CLIENT_URL`        | Allowed CORS origin                           | `http://localhost:3000`              |
| `FRONTEND_URL`      | Base URL for Stripe success/cancel redirects  | `http://localhost:3000`              |
| `STRIPE_SECRET_KEY` | Stripe secret key (use a `sk_test_...` key)   | none                                 |

### Client (`client/.env`)

| Variable            | Description          | Default                     |
|---------------------|----------------------|-----------------------------|
| `REACT_APP_API_URL` | Base URL of the API  | `http://localhost:5000/api` |

Example `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/farmlink
JWT_SECRET=replace-with-a-long-random-string
CLIENT_URL=http://localhost:3000
FRONTEND_URL=http://localhost:3000
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxxxxxx
```

> ⚠️ Never commit `.env` files. Add them to `.gitignore`.

---

## How It Works

### Pool lifecycle

1. A farmer logs a harvest. FarmLink looks for an existing pool matching the **crop and hub**. If none is open, a new pool is created with a generated code such as `MER-POT-4821`.
2. Each pledge adds to the pool's `currentKg`. Pledge and pool statuses move through `IN_POOLING` → `POOLED` → `COMPLETED` as volume approaches and reaches the target.
3. Buyers browse open pools on the marketplace, reserve volume, and pay.
4. After a successful payment the pool is marked `CLOSED`, its pledges are marked `BOUGHT`, and a `Reservation` record is saved. Closed pools disappear from the marketplace.

### Money flow

| Party  | Calculation                                              |
|--------|----------------------------------------------------------|
| Farmer | `gross = kg × pool price` → `net = gross − 3% logistics fee` |
| Buyer  | `subtotal = kg × pool price` → `total = subtotal + 2% QA & logistics fee` |

### Authentication

- On login or registration the API returns a JWT (valid 7 days) and a user object. The client stores both in `localStorage`.
- `src/services/api.js` attaches the token as a `Bearer` header on every request.
- The header shows **Admin Statistics** to admins and **Farmer Portal** to other signed-in users.

---

## API Reference

Base URL: `http://localhost:5000/api`

### Auth — `/auth`

| Method | Endpoint     | Description                                              |
|--------|--------------|----------------------------------------------------------|
| POST   | `/register`  | Create an account (`FARMER` or `BUYER`); returns token and user |
| POST   | `/login`     | Sign in; returns token and user                          |
| GET    | `/me`        | Return the current user (requires `Authorization` header) |

### Pools — `/pools`

| Method | Endpoint | Description                                             |
|--------|----------|---------------------------------------------------------|
| GET    | `/`      | List all pools, newest first                            |
| POST   | `/`      | Create a pool (`crop`, `hub`, `unitPriceNum` required)  |
| GET    | `/:id`   | Get a pool by MongoDB `_id` or `poolCode`               |

### Pledges — `/pledges`

| Method | Endpoint          | Description                                                       |
|--------|-------------------|-------------------------------------------------------------------|
| GET    | `/`               | Pledges for the signed-in farmer, with pool details populated     |
| GET    | `/pool/:poolId`   | Contributing farmers for a pool (by `_id` or `poolCode`)          |
| POST   | `/`               | Log a harvest; joins or auto-creates a pool                       |

### Payments — `/payments`

| Method | Endpoint                    | Description                                              |
|--------|-----------------------------|----------------------------------------------------------|
| POST   | `/create-checkout-session`  | Create a Stripe Checkout session; returns `{ url }`      |
| POST   | `/verify-stripe-session`    | Confirm Stripe return; closes pool, marks pledges bought, records reservation |
| POST   | `/mpesa-stk`                | Start a simulated M-Pesa STK Push; returns `checkoutRequestID` |
| GET    | `/status/:id`               | Poll M-Pesa request status (`PENDING` / `SUCCESS` / `FAILED`) |

### Admin — `/admin`

| Method | Endpoint  | Description                                              |
|--------|-----------|----------------------------------------------------------|
| GET    | `/stats`  | Aggregated platform statistics (admin only)              |

---

## Data Models

**User** — `fullName`, `phoneNumber` (unique), `email` (unique), `passwordHash`, `role` (`FARMER` | `BUYER` | `ADMIN`)

**Pool** — `poolCode` (unique), `crop`, `category` (`Tubers` | `Alliums` | `Vegetables` | `Legumes`), `hub`, `targetKg`, `currentKg`, `unitPriceNum`, `cutoffDate`, `status` (`OPEN` | `IN_POOLING` | `POOLED` | `CLOSED` | `COMPLETED`), `grade`

**Pledge** — `pledgeCode` (unique), `farmer` → User, `pool` → Pool, `quantityKg`, `harvestDate`, `farmLocation`, `latitude`, `longitude`, `qualityGrade`, `notes`, `grossPayout`, `logisticsFee`, `netPayout`, `status` (`IN_POOLING` | `POOLED` | `COMPLETED` | `BOUGHT`)

**Reservation** — `reservationCode` (unique), `buyer` → User, `pool` → Pool, `quantityKg`, `totalAmount`, `paymentMethod` (`STRIPE_CARD` | `MPESA_STK_PUSH`), `transactionId`, `status` (`CONFIRMED` | `CANCELLED`)

---

## Frontend Routes

| Path                  | Page                | Purpose                                   |
|-----------------------|---------------------|-------------------------------------------|
| `/`                   | Home                | Landing page, how it works, impact        |
| `/signup`             | Sign Up             | Farmer registration                       |
| `/login`              | Login               | Sign in; redirects by role                |
| `/marketplace`        | Marketplace         | Browse and filter open pools              |
| `/reserve/:batchId`   | Reserve Batch       | Pool details, contributor map, volume selection |
| `/checkout/:batchId`  | Checkout            | Stripe or M-Pesa payment                  |
| `/log-harvest`        | Log Harvest         | Submit a harvest pledge with map pin      |
| `/farmer-portal`      | Farmer Portal       | Farmer dashboard and pledge history       |
| `/admin`              | Admin Statistics    | Platform-wide statistics                  |

---

© 2026 FarmLink Agro Logistics Technologies Ltd.
