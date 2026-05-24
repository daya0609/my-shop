# Madhav Paridhan — Complete Setup Guide

## What you have now (COMPLETE ✅)

| Part | Status |
|---|---|
| Backend API (Node.js + Express) | ✅ Complete |
| MongoDB database models | ✅ Complete |
| JWT login & role system | ✅ Complete |
| Login page | ✅ Complete |
| Admin Dashboard | ✅ Complete |
| Inventory management (CRUD + profit calc) | ✅ Complete |
| Reports & analytics | ✅ Complete |
| Settings page | ✅ Complete |
| Salesman billing page | ✅ Complete |
| Today's summary page | ✅ Complete |
| Bill history page | ✅ Complete |
| Electron desktop wrapper | ✅ Complete |

---

## Step-by-step install on Windows

### STEP 1 — Install Node.js
1. Go to https://nodejs.org
2. Download the LTS version (e.g. v20.x.x)
3. Run the installer — click Next all the way, keep all defaults
4. Open Command Prompt and type: node --version
   You should see: v20.x.x ✅

### STEP 2 — Install MongoDB
1. Go to https://www.mongodb.com/try/download/community
2. Select: Version 7.x | Platform: Windows | Package: MSI
3. Run the installer
4. Choose "Complete" installation
5. IMPORTANT: Make sure "Install MongoDB as a Service" is CHECKED
6. Click Install
7. MongoDB will now start automatically every time Windows boots

### STEP 3 — Extract this project
Extract the ZIP file to a simple location, e.g.:
  C:\madhav-paridhan\

### STEP 4 — Install all packages
Open Command Prompt and run these one by one:

  cd C:\madhav-paridhan\backend
  npm install

  cd C:\madhav-paridhan\frontend
  npm install

  cd C:\madhav-paridhan\electron
  npm install

### STEP 5 — Run the app (3 terminals needed)

TERMINAL 1 — Start the backend:
  cd C:\madhav-paridhan\backend
  npm run dev

Wait until you see:
  ✅ MongoDB connected
  🚀 Server running on http://localhost:5000
  ✅ Default admin created

TERMINAL 2 — Start the frontend:
  cd C:\madhav-paridhan\frontend
  npm start

Wait for browser to NOT open (it won't, that's fine).

TERMINAL 3 — Start Electron (the desktop window):
  cd C:\madhav-paridhan\electron
  npm start

The desktop app window will open! ✅

---

## Login credentials

| Role | Username | Password |
|---|---|---|
| Admin (Owner) | admin | admin123 |

⚠️ Change the password after first login in Settings.

### To create a salesman account:
1. Login as admin
2. Go to Settings
3. Use the API: POST http://localhost:5000/api/auth/create-user
   Body: { "name":"Ravi", "username":"ravi", "password":"ravi123", "role":"salesman" }
   (A staff management UI will be added in the next update)

---

## What each screen does

### Admin (owner login):
- Dashboard — monthly revenue, charts, top sellers, low stock
- Inventory — add/edit/delete products with profit calculator
- Reports — analytics by date range, CSV download
- Settings — shop info, GST, notifications, password

### Salesman (salesman login):
- New Bill — search products, add to bill, apply discount/GST, print
- Today's Summary — view-only daily stats and hourly chart
- Bill History — view bills generated today with full details

---

## Troubleshooting

Problem: "MongoDB connection failed"
Fix: Make sure MongoDB service is running. Open Services (Win+R → services.msc) and find MongoDB → Start

Problem: "npm is not recognized"
Fix: Node.js not installed properly. Reinstall from nodejs.org

Problem: Electron window shows blank screen
Fix: Make sure frontend (npm start) is running first, then start Electron

Problem: "Port 5000 already in use"
Fix: Change PORT=5001 in backend/.env
