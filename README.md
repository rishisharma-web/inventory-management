# Inventory Management System

A full-stack web application for tracking and managing inventory across multiple warehouses. Built as part of the Full Stack Developer assignment for **Innovatiview India Ltd.**

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL with Prisma ORM |
| Auth | bcrypt + JWT (HTTP-only cookies) |
| Charts | Recharts |

## Features

- **Authentication** — Secure login with Admin/Viewer roles and Root Admin controls
- **Inventory Management** — Add, edit, delete products with stock tracking across warehouses
- **Stock Operations** — Inward (receive), Outward (issue), Transfer between warehouses
- **Stock Validation** — Prevents issuing more than available quantity with atomic transactions
- **Dashboard** — Summary cards, warehouse bar chart, low-stock alerts, recent transactions
- **Reports** — Current stock, inward/outward movements, warehouse-wise breakdown with CSV export
- **User Management** — Root Admin can create Admins; Admins manage Viewers; password reset with forced change

## Database Structure

```
users ──────────── stock_transactions
                        │
items ──── inventory ───┤
                        │
warehouses ─────────────┘
```

**Key tables:**
- `users` — id, name, email, passwordHash, role (ADMIN/VIEWER), isRoot, isActive, mustChangePassword
- `items` — id, itemCode (unique), name, category, isActive
- `warehouses` — id, name (unique), location, isActive
- `inventory` — id, itemId, warehouseId, quantity (unique pair: itemId + warehouseId)
- `stock_transactions` — id, itemId, type (INWARD/OUTWARD/TRANSFER), quantity, fromWarehouseId, toWarehouseId, performedBy, remarks

**Constraints:** Non-negative inventory quantities, positive movement quantities, unique emails/warehouse names/item codes.

## API Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| POST | /api/auth/login | Login |
| POST | /api/auth/logout | Logout |
| GET | /api/auth/me | Current user |
| PATCH | /api/auth/change-password | Change password |
| GET/POST | /api/users | List/create users |
| PATCH | /api/users/:id | Edit user |
| PATCH | /api/users/:id/reset-password | Reset password |
| GET/POST | /api/warehouses | List/create warehouses |
| PATCH | /api/warehouses/:id | Edit warehouse |
| GET/POST | /api/items | List/create items |
| PATCH/DELETE | /api/items/:id | Edit/delete item |
| GET | /api/inventory | Filtered stock list |
| PATCH | /api/inventory/:id | Correct balance |
| POST | /api/stock/inward | Receive stock |
| POST | /api/stock/outward | Issue stock |
| POST | /api/stock/transfer | Transfer stock |
| GET | /api/stock/transactions | Movement history |
| GET | /api/dashboard | Dashboard data |
| GET | /api/reports/warehouses | Warehouse report |

## Local Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+

### 1. Clone and install

```bash
git clone <repo-url>
cd inventory-management

cd server && npm install
cd ../client && npm install
```

### 2. Configure environment

```bash
# server/.env
DATABASE_URL="postgresql://user:password@localhost:5432/inventory_db"
JWT_SECRET="your-secret-key"
PORT=5000
CLIENT_URL="http://localhost:5173"
ROOT_ADMIN_EMAIL="admin@inventory.com"
ROOT_ADMIN_PASSWORD="Admin@123"
DEMO_VIEWER_EMAIL="viewer@inventory.com"
DEMO_VIEWER_PASSWORD="Viewer@123"
```

### 3. Database setup

```bash
cd server
npx prisma migrate dev --name init
npx prisma db seed
```

### 4. Run locally

```bash
# Terminal 1 — Server
cd server && npm run dev

# Terminal 2 — Client
cd client && npm run dev
```

Open http://localhost:5173

### 5. Build for production

```bash
cd client && npm run build
cd ../server && npm run build
```

## Seed Data

The seed creates:
- **Root Admin** — admin@inventory.com / Admin@123
- **Demo Viewer** — viewer@inventory.com / Viewer@123
- **Warehouses** — Noida, Mundaka
- **Items** — CCTV Camera (100 @ Noida), DVR (50 @ Noida), Network Switch (40 @ Mundaka)
- **Total** — 190 units across 2 warehouses

## Sample Scenario

| Operation | CCTV Noida | CCTV Mundaka | Total |
|-----------|-----------|-------------|-------|
| Initial | 100 | 0 | 190 |
| Receive 20 cameras | 120 | 0 | 210 |
| Issue 10 cameras | 110 | 0 | 200 |
| Transfer 15 to Mundaka | 95 | 15 | 200 |
| Issue 100 from Noida | **REJECTED** — Only 95 available | 15 | 200 |

## Assumptions

- Quantities are whole units (integers)
- Low stock threshold: 1–10 units; Out of stock: 0 units
- One product has one Item ID across all warehouses
- No public signup — accounts created by Admins only
- Available stock = sum of current balances (no reservations)
- Dates displayed in India Standard Time (IST)
