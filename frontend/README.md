# Teepec Frontend

Teepec is a modern ecommerce preorder storefront for gadgets, electronics, and everyday wears. The site is built for cleaner launches, faster product discovery, and a smooth shopping experience from browse to checkout.

## About Teepec

Teepec brings useful tech and quality footwear together in one place. Whether you are shopping for a smart gadget, home electronics, or shoes and slippers, the storefront is designed to make browsing, ordering, and checkout straightforward.

### What We Sell

**Gadgets**
- Smart watches
- Power banks
- Tablets

**Electronics**
- Blenders
- Kitchen appliances
- Other everyday electronics

**Wears**
- Shoes
- Slippers

## What It Includes
- A marketplace-inspired React storefront with responsive navigation, hero, and footer
- Product discovery, category browsing, search, and product detail pages
- Cart, checkout, order history, notifications, and account flows
- Admin-connected frontend views for managing products and operations

## Design Direction
- Minimal ecommerce styling inspired by large marketplaces such as Amazon and AliExpress
- A restrained visual system built around neutral surfaces and a warm accent for preorder CTAs
- Global `Inter` typography for a cleaner, more modern storefront feel

## Tech Stack
- React + Vite
- Tailwind CSS
- React Router
- Redux
- Backend API from `backend/`

## Getting Started
1. Install frontend dependencies with `npm install`
2. Start the frontend dev server with `npm run dev`

Create a `frontend/.env` file and configure the backend base URL:

```env
VITE_APP_BACKEND_URI=https://your-backend-url
```

The backend lives in `backend/` and should be running for authenticated flows, cart actions, checkout, and order data.

## Branding
- Product name: `Teepec`
- Storefront direction: preorder store for gadgets, electronics, and wears
- Text logo: `Teepec`
- Tagline: `Gadgets · Electronics · Wears`
- Categories: gadgets, electronics, wears (shoes and slippers for now)

## License
Proprietary. All rights reserved by Teepec.
