# KOVA — E-Commerce Web App (React + JS + `server.js`)

Full-stack e-commerce storefront built with **React (JavaScript + Vite)** on the frontend and an **Express (`server.js`)** REST API backend.

## Project Structure

- `server.js` — Express server serving `/api/*` endpoints and the production React build (`client/dist`)
- `data/products.json` — Seeded 10-product catalog with stock, finishes, specs, and customer reviews
- `data/store.js` — Catalog persistence, promo code validation, and server-side pricing/tax calculation
- `client/` — React + Vite JavaScript storefront (`Navbar`, `Hero`, `FilterBar`, `ProductCard`, `ProductModal`, `CartDrawer`, `CheckoutModal`, `OrderLookupModal`, `CartContext`)

## Running Locally

### Install Dependencies (first time)
```bash
npm install
npm --prefix client install
```

### Option 1: Single server (production bundle)
```bash
npm run build
node server.js
```
Open `http://localhost:3001`.

### Option 2: Development mode (API + Vite HMR)
```bash
npm run dev
```
- Frontend: `http://localhost:5173` (proxies `/api` to `http://localhost:3001`)
- Backend API: `http://localhost:3001`

## Demo Promo Codes

- `WELCOME10` — 10% off any order
- `KOVA20` — 20% off orders of $150+
- `FREESHIP` — Free express shipping on any order
