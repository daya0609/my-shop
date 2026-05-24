# Madhav Paridhan — Shop Management System
## Setup & Run Instructions

---

## Prerequisites

Install these on your Windows PC before anything else:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | v18 or above | https://nodejs.org |
| MongoDB Community | v7.x | https://www.mongodb.com/try/download/community |
| Git (optional) | latest | https://git-scm.com |

---

## Project Structure

```
madhav-paridhan/
│
├── backend/                  ← Node.js + Express API
│   ├── config/
│   │   └── db.js             ← MongoDB connection
│   ├── middleware/
│   │   └── auth.js           ← JWT protect + role check
│   ├── models/
│   │   ├── User.js           ← Admin & Salesman accounts
│   │   ├── Product.js        ← Inventory with profit calc
│   │   └── Bill.js           ← Bills with auto stock deduct
│   ├── routes/
│   │   ├── auth.js           ← Login, create user, change password
│   │   ├── products.js       ← Full product CRUD (admin only write)
│   │   ├── bills.js          ← Generate bill, history, analytics
│   │   └── settings.js       ← Shop info & notifications
│   ├── .env                  ← Environment config
│   └── server.js             ← Express app entry point
│
├── frontend/                 ← React.js UI
│   └── src/
│       ├── context/
│       │   └── AuthContext.js  ← Global login state + role
│       ├── utils/
│       │   └── api.js          ← Axios client with auto token
│       ├── pages/
│       │   ├── LoginPage.jsx
│       │   ├── admin/
│       │   │   ├── AdminDashboard.jsx
│       │   │   ├── InventoryPage.jsx
│       │   │   ├── ReportsPage.jsx
│       │   │   └── SettingsPage.jsx
│       │   └── salesman/
│       │       ├── BillingPage.jsx
│       │       ├── TodaySummary.jsx
│       │       └── BillHistory.jsx
│       └── App.jsx           ← Routes + role-based redirect
│
├── electron/                 ← Desktop wrapper
│   ├── main.js               ← Electron entry point
│   ├── preload.js            ← Secure bridge
│   └── package.json
│
└── package.json              ← Root scripts
```

---

## Step 1 — Install MongoDB

1. Download MongoDB Community from https://www.mongodb.com/try/download/community
2. Run the installer (choose "Complete")
3. Make sure "Install MongoDB as a Service" is checked
4. MongoDB will start automatically on Windows boot
5. Default connection: `mongodb://127.0.0.1:27017`

---

## Step 2 — Install all dependencies

Open a terminal in the project root folder:

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..

# Install electron dependencies
cd electron
npm install
cd ..
```

Or use the shortcut (from root):
```bash
npm run install:all
```

---

## Step 3 — Configure environment

Edit `backend/.env` if needed:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/madhav_paridhan
JWT_SECRET=madhav_paridhan_super_secret_key_2026
JWT_EXPIRES_IN=8h
NODE_ENV=development
```

---

## Step 4 — Run in development mode

Open **3 terminals**:

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
```
You should see:
```
✅ MongoDB connected: 127.0.0.1
🚀 Server running on http://localhost:5000
✅ Default admin created — username: admin | password: admin123
```

**Terminal 2 — Frontend (React):**
```bash
cd frontend
npm start
```
React starts on http://localhost:3000

**Terminal 3 — Electron:**
```bash
cd electron
npm start
```
The desktop window opens, pointing to the React dev server.

---

## Default Login Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin (Owner) | `admin` | `admin123` |

> ⚠️ Change the admin password immediately after first login via Settings.

**To create a salesman account:**
- Login as admin
- Go to Settings → Staff Management
- Click "Add Salesman" and set their username and password

---

## API Endpoints Reference

### Auth
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | /api/auth/login | Public | Login (admin or salesman) |
| GET | /api/auth/me | Protected | Get current user |
| PUT | /api/auth/change-password | Protected | Change own password |
| POST | /api/auth/create-user | Admin only | Create salesman account |
| GET | /api/auth/users | Admin only | List all staff |

### Products
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | /api/products | Both | List products (search, filter by category, lowStock) |
| GET | /api/products/stats | Both | Inventory summary stats |
| GET | /api/products/:id | Both | Single product |
| POST | /api/products | Admin only | Create product |
| PUT | /api/products/:id | Admin only | Update product |
| DELETE | /api/products/:id | Admin only | Soft delete product |

### Bills
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | /api/bills | Both | Generate bill + auto deduct stock |
| GET | /api/bills | Both | Bills (salesman=own, admin=all) |
| GET | /api/bills/stats | Admin only | Analytics (revenue, top products, charts) |
| GET | /api/bills/:id | Both | Single bill detail |
| PUT | /api/bills/:id/cancel | Admin only | Cancel bill + restore stock |

### Settings
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | /api/settings | Admin only | Get shop settings |
| PUT | /api/settings | Admin only | Update settings |

---

## Build Windows Installer (.exe)

```bash
# First build the React frontend
cd frontend
npm run build
cd ..

# Then build the Electron installer
cd electron
npm run build
```

The `.exe` installer will be in the `/dist` folder.

---

## Key Business Logic (implemented in backend)

1. **Selling price** = `Math.round(costPrice * (1 + profitMargin / 100))`
   - Recalculated automatically on every product save

2. **Bill total** = `(subtotal - discount) + GST`
   - `discount` = subtotal × discountPct / 100
   - `GST` = (subtotal − discount) × gstPct / 100

3. **Stock deduction** — happens atomically when a bill is generated
   - If any item is out of stock, the whole bill is rejected

4. **Bill cancellation** — admin can cancel, which restores stock

5. **Low stock alert** — `stock <= lowStockThreshold` (per product)

6. **Bill numbering** — auto-incremented, format: `MP-0001`

7. **Role routing** — JWT decoded on every request; 403 returned if role doesn't match

---

## Tech Stack Summary

| Layer | Technology |
|-------|-----------|
| Desktop shell | Electron v28 |
| Frontend UI | React 18 + React Router v6 |
| Charts | Recharts |
| HTTP client | Axios |
| State management | React Context + React Query |
| Backend | Node.js + Express |
| Database | MongoDB (local) + Mongoose ODM |
| Authentication | JWT (jsonwebtoken) |
| Password hashing | bcryptjs |
| Validation | express-validator |
| PDF/Print | react-to-print + browser print |

---

*Madhav Paridhan Shop Management System — v1.0 — May 2026*
