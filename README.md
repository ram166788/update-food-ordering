# Online Food Ordering System (FoodHub)

A full-stack **Online Food Ordering System** built with **React.js**, **Node.js**, **Express.js**, and **SQLite** (using Node's built-in `node:sqlite`), configured for **Cash on Delivery (COD)** checkout and **in-app polling notifications**.

---

## Technology Stack

- **Frontend:** React.js (Vite), React Router, HTML5, CSS3, JavaScript
- **Backend:** Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`
- **Database:** SQLite (`node:sqlite` — relational database stored locally at `backend/data/food_ordering.db`, auto-seeded on first run)

---

## Implemented Modules & Features

1. **User Registration & Login Module** — Register as Customer, Restaurant Owner, or Delivery Partner; JWT authentication; profile & address management.
2. **Customer Module** — Browse approved restaurants, inspect menus & reviews, view order history and delivery progress.
3. **Search & Filter Module** — Search restaurants and dishes by keyword, filter by cuisine, veg-only, open-now, and sort by rating/speed/fee.
4. **Restaurant & Food Menu Management Module** — Open/close restaurant toggle, create/edit/delete menu items, toggle dish availability, confirm/prepare orders.
5. **Shopping Cart & Checkout Module** — Quantity controls, single-restaurant cart guard, delivery address & notes, **Cash on Delivery (COD)** order placement.
6. **Order Management Module** — Full status lifecycle (`placed → confirmed → preparing → ready_for_pickup → out_for_delivery → delivered / cancelled`).
7. **Delivery Management Module** — Delivery partners can view ready-for-pickup orders, claim deliveries, and mark orders delivered upon COD collection.
8. **Notification Module** — In-app order status alerts stored in the database and refreshed via periodic polling / manual refresh.
9. **Review & Rating Module** — Customers can rate (1–5 stars) and review delivered orders; restaurant ratings update automatically.
10. **Admin Dashboard Module** — Platform KPIs, approve/suspend restaurants, activate/disable users, monitor all platform orders.

---

## Demo Accounts (Password: `Demo@123`)

| Role | Email | Password |
| :--- | :--- | :--- |
| Customer | `customer@foodhub.com` | `Demo@123` |
| Restaurant Owner | `spice@foodhub.com` | `Demo@123` |
| Delivery Partner | `delivery@foodhub.com` | `Demo@123` |
| Admin | `admin@foodhub.com` | `Demo@123` |

---

## Running Locally (Single Unified Server)

### Option A: Single Python Launcher (Recommended)
```bash
python run_project.py --open
```
This builds the React frontend and starts **one single Express server** serving both the UI and API at **`http://localhost:5000`**.
*(Use `python run_project.py --dev` if you want separate Vite hot-reload dev mode on port `5173`.)*

### Option B: Direct Node Commands
```bash
npm run build
npm start
```
Open **`http://localhost:5000`** in your browser.

---

## Deploying Live (24/7 Public URL Anywhere)

This project is configured as a single unified Node.js web service (`npm run build` + `npm start`) with [render.yaml](render.yaml) and [Dockerfile](Dockerfile):

1. Push this folder (`c:\antigravity ide\nerproject`) to a **GitHub** repository.
2. Go to **https://render.com** (free tier) → **New +** → **Blueprint** (or **Web Service**) → connect your GitHub repo.
3. Render automatically reads `render.yaml` (`buildCommand: npm run build`, `startCommand: npm start`) and gives you a live public `https://...onrender.com` link anyone can open anytime, anywhere!
4. Alternatively, deploy the included `Dockerfile` on **Railway**, **Koyeb**, or **Fly.io**.
