# Marketly - Walmart-Inspired E-Commerce Re-Engineering

Marketly is an original, responsive e-commerce prototype built with React, Vite, Node.js, Express and MongoDB. It does not copy Walmart branding or claim to use Walmart private APIs.

## Features

- Product browsing, search, category filters and sorting
- Product details and saved items
- Cart quantity management
- JWT registration and login
- Test checkout with delivery, pickup or shipping
- Test payment and idempotent order creation
- Order history, tracking information and cancellation
- Responsive original “Marketly” interface

## Prerequisites

- Node.js 20 or newer
- npm
- MongoDB optional for the demo

## Setup

```bash
cd client
npm install
cd ../server
npm install
```

Start the backend:

```bash
cd server
npm run dev
```

Start the frontend in another terminal:

```bash
cd client
npm run dev
```

Open `http://localhost:5173`. The backend runs at `http://localhost:5000`.

To run the API smoke test:

```bash
node scripts/api-smoke-test.js
```

## Configuration

Copy `server/.env.example` to `server/.env`. Without `MONGO_URI`, the backend uses an in-memory store and is intended for development only.

```env
PORT=5000
JWT_SECRET=replace-with-a-long-random-secret
MONGO_URI=mongodb://127.0.0.1:27017/marketly
```

## Test Accounts

Create an account through the Sign In / Create Account dialog. No preconfigured account is required.

## Test Checkout

Use any address or pickup location and select one of the test payment options. The checkout does not process real money or require payment credentials.

## API Overview

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/products`
- `GET /api/products/:id`
- `GET /api/categories`
- `GET /api/cart`
- `POST /api/cart/items`
- `PATCH /api/cart/items/:productId`
- `DELETE /api/cart/items/:productId`
- `GET /api/wishlist`
- `POST /api/wishlist/:productId`
- `DELETE /api/wishlist/:productId`
- `POST /api/checkout/validate`
- `POST /api/checkout/submit`
- `GET /api/orders`
- `GET /api/orders/:id`
- `POST /api/orders/:id/cancel`

Protected routes require `Authorization: Bearer <JWT>`.

## Word Documents

Generate the editable documentation deliverables with:

```bash
python generate_documents.py
```

The output includes the comprehensive system documentation, FST/class document and SST/API/component document.
