# PROJECT REPORT
## ON
# ONLINE FOOD ORDERING SYSTEM (FoodHub)

Submitted in partial fulfillment of the requirements for the award of the degree of  
**Master of Computer Applications (MCA) — 3rd Semester**

---

### Submitted By:
* **Name:** RAJA RAM OANDEY
* **University Roll No.:** 32524000222
* **Course:** MCA (3rd Semester)
* **Department:** `[Enter Department Name, e.g., Department of Computer Applications]`
* **College / University:** `[Enter Your College / University Name]`
* **Project Guide:** `[Enter Guide Name & Designation]`
* **Academic Session:** 2026–2027

---

## DECLARATION

I hereby declare that the project report entitled **"Online Food Ordering System (FoodHub)"** submitted by me for the partial fulfillment of the **MCA 3rd Semester** examination is my own original work carried out under the guidance of `[Enter Guide Name]`. The matter embodied in this report has not been submitted earlier for the award of any other degree or diploma.

**Date:** `____________`  
**Place:** `____________`  

**Signature of Student:**  
**RAJA RAM OANDEY**  
**Roll No.:** 32524000222

---

## CERTIFICATE

This is to certify that **RAJA RAM OANDEY**, bearing University Roll No. **32524000222**, student of **MCA 3rd Semester**, has successfully completed the project titled **"Online Food Ordering System (FoodHub)"** as part of the academic curriculum.

**Project Guide:** `____________________`  
**Head of Department:** `____________________`

---

## ACKNOWLEDGEMENT

I express my sincere gratitude to my project guide `[Enter Guide Name]` and the faculty of the Department of Computer Applications for their valuable guidance, encouragement, and support throughout the development of this project. I also thank my friends and family for their constant motivation.

**RAJA RAM OANDEY**  
MCA 3rd Semester (Roll No.: 32524000222)

---

## ABSTRACT

The **Online Food Ordering System (FoodHub)** is a full-stack web application designed to make ordering food from local restaurants simple, fast, and organized. Today, customers prefer browsing menus online and ordering meals from home instead of calling restaurants or waiting in long queues. At the same time, restaurants and delivery staff need an easy digital system to track orders without confusion or manual paperwork.

This system is built using **React.js** (HTML5, CSS3, JavaScript) for the frontend, **Node.js and Express.js** for the backend REST API, and **SQLite** for storing data safely. It supports four user roles: **Customer**, **Restaurant Owner**, **Delivery Partner**, and **Admin**. Customers can search and filter restaurants or dishes, add food to a shopping cart, place orders using **Cash on Delivery (COD)**, track order status, and give star ratings and reviews. Restaurant owners can manage their menus and prepare orders, delivery partners can pick up and deliver orders, and the admin can monitor the entire platform from one dashboard.

---

## TABLE OF CONTENTS

1. Introduction  
2. System Analysis & Requirements  
3. Technology Stack  
4. System Architecture & Database Design  
5. Modules Planned & Major Features  
6. Implementation Overview  
7. System Testing  
8. Conclusion & Future Scope  

---

## CHAPTER 1: INTRODUCTION

### 1.1 Overview
The **Online Food Ordering System** is a web-based platform that connects customers, restaurants, delivery personnel, and administrators in one place. Users can open the website, search for their favorite food, check prices and ratings, and place an order in just a few clicks.

### 1.2 Domain
* **Web Application Development** (Responsive Web Application accessible on desktop and mobile browsers).

### 1.3 Reason for Choosing This Topic
The main reason for choosing the **Online Food Ordering System** is the growing demand for fast, convenient, and reliable food delivery services. In traditional phone-based ordering, mistakes often happen in dish names, prices, or addresses. This project solves that problem by allowing customers to browse clear digital menus, filter dishes by price or preference, place orders directly, and view order progress step by step. It also helps restaurants and delivery personnel manage daily orders more efficiently.

### 1.4 Objectives
* To provide an easy-to-use website where customers can search restaurants and food items.
* To support role-based login for Customers, Restaurant Owners, Delivery Partners, and Admin.
* To simplify shopping cart management and **Cash on Delivery (COD)** order placement.
* To allow restaurant owners to add, update, and manage their food menus anytime.
* To help delivery partners view ready orders, pick them up, and mark them delivered.
* To provide order notifications, order history, ratings & reviews, and an admin control panel.

### 1.5 Project Scope
* **Included:** User registration & login, restaurant & dish search/filtering, veg/non-veg indicators, price filters, shopping cart, COD checkout, order status tracking, delivery management, in-app polling notifications, ratings & reviews, and admin dashboard.
* **Excluded (Out of Scope):** Online payment gateway integration (orders use Cash on Delivery only) and real-time WebSocket push servers (notifications use periodic in-app refresh/polling).

---

## CHAPTER 2: SYSTEM ANALYSIS & REQUIREMENTS

### 2.1 Existing System vs. Proposed System
* **Existing Manual / Phone System:**
  * Customers have to call restaurants and ask about menu items and prices.
  * High chance of wrong orders or misunderstood delivery addresses.
  * No easy way to track whether food is being cooked or out for delivery.
  * Difficult for owners to manage ratings, reviews, and order records.
* **Proposed System (FoodHub):**
  * Clear digital menus with dish photos, descriptions, veg/non-veg tags, and prices.
  * Instant search and filtering by cuisine, price range, rating, and veg-only option.
  * Automated order totals (subtotal + delivery fee) and digital order history.
  * Step-by-step live status tracking from `Placed` to `Delivered`.

### 2.2 Feasibility Study
* **Technical Feasibility:** Built using widely used, lightweight JavaScript technologies (React.js, Node.js, Express.js) and built-in SQLite, requiring no complex external server setup.
* **Operational Feasibility:** Simple buttons, clear forms, and role-specific dashboards make the system easy to learn for non-technical users.
* **Economic Feasibility:** Uses open-source tools and libraries with zero licensing cost.

### 2.3 Hardware & Software Requirements
* **Hardware Requirements (Minimum):**
  * Processor: Dual-Core 2.0 GHz or higher
  * RAM: 4 GB or higher
  * Storage: 500 MB free disk space
* **Software Requirements:**
  * Operating System: Windows 10/11, Linux, or macOS
  * Runtime: Node.js (v24+), npm
  * Launcher Utility: Python 3 (`run_project.py`)
  * Browser: Google Chrome, Microsoft Edge, or Mozilla Firefox

---

## CHAPTER 3: TECHNOLOGY STACK

| Layer | Technology Used | Purpose in Project |
| :--- | :--- | :--- |
| **Frontend** | React.js, HTML5, CSS3, JavaScript, Vite, React Router | Builds interactive user interfaces, role dashboards, forms, and shopping cart. |
| **Backend** | Node.js, Express.js | Provides REST APIs, business logic, and order workflow validation. |
| **Authentication & Security** | JWT (`jsonwebtoken`), `bcryptjs` | Encrypts passwords securely and verifies logged-in user roles. |
| **Database** | SQLite (`node:sqlite`) | Stores users, restaurants, menu items, orders, reviews, and notifications locally. |
| **Project Runner** | Python (`run_project.py`) | Starts both backend and frontend servers together with a single command. |

---

## CHAPTER 4: SYSTEM ARCHITECTURE & DATABASE DESIGN

### 4.1 System Architecture Flow

```mermaid
flowchart LR
    U["User Browser (React.js Frontend)"] -->|HTTP REST API /api/*| E["Node.js + Express.js Server"]
    E -->|JWT Auth & Role Check| R["Route Controllers"]
    R -->|SQL Queries| D[("SQLite Database (food_ordering.db)")]
```

### 4.2 User Roles
1. **Customer:** Browses restaurants/dishes, uses search & filters, adds items to cart, places COD orders, tracks status, and submits ratings & reviews.
2. **Restaurant Owner:** Opens/closes kitchen, updates restaurant details, manages food menu items (add/edit/delete/toggle stock), and processes incoming orders.
3. **Delivery Partner:** Views orders marked *Ready for Pickup*, claims deliveries, collects COD cash, and marks orders *Delivered*.
4. **Admin:** Views platform statistics, approves or suspends restaurants, activates or disables user accounts, monitors all orders, and moderates reviews.

### 4.3 Database Tables
1. `users` — Stores user id, name, email, hashed password, role, phone, address, and active status.
2. `restaurants` — Stores restaurant details, owner reference, cuisine, delivery fee, open/approval flags, and average rating.
3. `menu_items` — Stores dish name, description, category, price, veg/non-veg flag, availability, and image URL.
4. `orders` — Stores customer, restaurant, delivery partner, status, `COD` payment method, subtotal, delivery fee, total amount, and address.
5. `order_items` — Stores individual items and quantities linked to each order.
6. `reviews` — Stores star rating (`1–5`) and comments linked to delivered orders.
7. `notifications` — Stores order status alert messages for users.

---

## CHAPTER 5: MODULES PLANNED & MAJOR FEATURES

1. **User Registration & Login Module:** Allows new users to register as Customer, Restaurant Owner, or Delivery Partner. Uses password hashing and JWT tokens for secure login and profile editing.
2. **Customer Module:** Lets customers view approved restaurants, inspect menus, update their default delivery address, and check past orders.
3. **Restaurant & Food Menu Management Module:** Allows restaurant owners to add new dishes, update prices or descriptions, mark dishes available/unavailable, delete dishes, and open/close their kitchen.
4. **Search & Filter Module:** Enables searching by restaurant name, cuisine, or dish name. Users can filter by cuisine chips, veg-only, open-now, minimum rating, and price range, as well as sort results.
5. **Shopping Cart & Checkout Module:** Supports adding dishes, increasing/decreasing quantities, single-restaurant validation, and Cash on Delivery (COD) checkout.
6. **Order Management Module:** Tracks every order through clear stages: `Placed → Confirmed → Preparing → Ready for Pickup → Out for Delivery → Delivered` (or `Cancelled`).
7. **Delivery Management Module:** Provides delivery partners a dedicated dashboard to pick up ready orders, view customer addresses and COD amounts, and mark orders delivered.
8. **Notification Module:** Generates in-app notifications whenever an order is placed, confirmed, prepared, picked up, delivered, or reviewed, displayed via a notification bell in the navbar.
9. **Review & Rating Module:** Allows customers to rate completed (delivered) orders from 1 to 5 stars with a comment; restaurant average ratings update automatically.
10. **Admin Dashboard Module:** Gives administrators an overview of total users, restaurants, orders, revenue, and controls to approve/suspend restaurants, enable/disable users, and moderate reviews.

---

## CHAPTER 6: IMPLEMENTATION OVERVIEW

### 6.1 Project Directory Structure
```text
nerproject/
├── backend/
│   ├── src/
│   │   ├── config.js           # Port, JWT, and database path configuration
│   │   ├── db.js               # SQLite schema initialization & seeding
│   │   ├── seedCatalog.js      # Sample data (8 restaurants, 57 dishes)
│   │   ├── server.js           # Express server setup
│   │   ├── middleware/auth.js  # Token & role verification
│   │   └── routes/             # auth, restaurants, orders, delivery, reviews, notifications, admin
│   └── tests/api.test.js       # Automated API workflow test
├── frontend/
│   └── src/
│       ├── api/client.js       # Fetch API helper
│       ├── context/            # AuthContext & CartContext
│       ├── components/         # Navbar, RestaurantCard, StatusBadge, ProtectedRoute
│       └── pages/              # HomePage, RestaurantPage, CartPage, OrdersPage, Dashboards
├── run_project.py              # Python script to start backend & frontend together
└── README.md
```

### 6.2 Key REST API Endpoints
* `POST /api/auth/register` & `POST /api/auth/login` — User signup and authentication
* `GET /api/restaurants` & `GET /api/restaurants/dishes` — Search and filter restaurants and dishes
* `POST /api/restaurants/:id/menu` — Add new menu items
* `POST /api/orders` & `GET /api/orders/my` — Place COD order and view order history
* `POST /api/delivery/:id/claim` & `PATCH /api/delivery/:id/deliver` — Delivery assignment and completion
* `POST /api/reviews` & `GET /api/reviews/recent` — Submit and view ratings & reviews
* `GET /api/notifications` — Fetch in-app order updates
* `GET /api/admin/stats` — Platform statistics for Admin Dashboard

### 6.3 How to Run the Project
From the project root directory, run:
```powershell
python run_project.py --open
```
This launches the Express backend on `http://localhost:5000` and the React frontend on `http://localhost:5173`.

---

## CHAPTER 7: SYSTEM TESTING

### 7.1 Sample Test Cases

| Test ID | Module | Test Scenario | Expected Output | Status |
| :--- | :--- | :--- | :--- | :--- |
| TC-01 | Auth | Register a new customer and log in | Account created and JWT token returned | Pass |
| TC-02 | Search & Filter | Search `"Paneer"` with Veg Only & Rating filter | Matching vegetarian restaurants & dishes shown | Pass |
| TC-03 | Cart & Checkout | Add dishes and place Cash on Delivery order | Order saved with `status = placed`, `payment = COD` | Pass |
| TC-04 | Restaurant Panel | Add menu item & move order to `ready_for_pickup` | Menu updated and order visible to delivery partners | Pass |
| TC-05 | Delivery Panel | Claim ready order and mark delivered | Status changes to `out_for_delivery` then `delivered` | Pass |
| TC-06 | Notifications | Check customer notifications after status changes | Unread order update alerts appear in bell menu | Pass |
| TC-07 | Reviews | Submit 5-star review for delivered order | Review saved and restaurant rating updated | Pass |
| TC-08 | Admin Dashboard | Fetch platform stats and manage entities | Total users, restaurants, orders, and revenue shown | Pass |

### 7.2 Automated Verification Results
* **Backend Integration Test (`node --test backend/tests/api.test.js`):** Passed (1/1 end-to-end workflow test passed).
* **Frontend Production Build (`npm run build --prefix frontend`):** Passed (58 modules compiled successfully using Vite).
* **Seeded Catalog Verification:** Confirmed **8 restaurants** and **57 menu items** stored in SQLite (`food_ordering.db`).

---

## CHAPTER 8: CONCLUSION & FUTURE SCOPE

### 8.1 Conclusion
The **Online Food Ordering System (FoodHub)** successfully demonstrates a complete, role-based web application for browsing restaurants, managing food menus, placing Cash on Delivery orders, coordinating deliveries, collecting customer reviews, and administering the platform. Using React.js, Node.js, Express.js, and SQLite keeps the application fast, modular, and easy to deploy and demonstrate.

### 8.2 Future Scope
* Integration of online payment gateways (UPI, Credit/Debit Cards, Net Banking).
* Real-time WebSocket notifications and live GPS map tracking for delivery partners.
* Discount coupons, loyalty reward points, and scheduled pre-orders.
* Native mobile application using React Native for Android and iOS.
