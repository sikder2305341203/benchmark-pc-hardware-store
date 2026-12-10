# BENCHMARK — PC Hardware & Custom System Builder

**Developed by:** Rifat Sikder

A full-stack, international-ready PC hardware e-commerce platform and real-time compatibility engine built with **React (Vite)** on the frontend and **Node.js + Express (`server.js`)** on the backend.

## Key Features

- **Custom PC Builder & Compatibility Engine:** Real-time validation for CPU socket matching (`AM5`, `AM4`, `LGA1700`, `LGA1851`), RAM generation (`DDR5`/`DDR4`), motherboard-to-case form factor clearance, and system PSU wattage headroom.
- **Dynamic Hardware Storefront:** Filter components by department (`CPU`, `Motherboard`, `GPU`, `RAM`, `Storage`, `PSU`, `Case`), partner brand, stock availability, price sorting, and instant search.
- **Global Checkout & Order Tracking:** Supports international payment methods (Visa/Mastercard/Amex, PayPal Express, Apple Pay/Google Pay, and Cash on Delivery), promo codes (`WELCOME10`, `BENCHMARK15`, `FREESHIP`), and live order tracking by order number.
- **Dedicated Admin Back-Office Portal (`/admin`):** Password-protected operations dashboard for adding new hardware SKUs, editing prices/stock/images, tracking revenue telemetry, and managing customer orders with automatic stock deduction and cancellation rollback.

## Project Architecture

- `server.js` — Express REST API backend handling catalog queries, checkout, promo validation, order tracking, and admin CRUD operations.
- `data/products.json` — Persistent JSON storage for hardware SKUs, technical specs, stock levels, and verified customer reviews.
- `data/orders.json` — Persistent JSON storage for customer orders, shipping details, and payment records.
- `client/` — React + Vite storefront (`Navbar`, `Hero`, `FilterBar`, `ProductCard`, `ProductModal`, `PCBuilderModal`, `CartDrawer`, `CheckoutModal`, `OrderLookupModal`, `AdminPortal`).

## Running Locally

1. **Install Dependencies:**
   ```bash
   npm install
   npm --prefix client install