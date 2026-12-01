# CRITICAL

An interactive luxury-accessories showroom built with Vue 3, TypeScript, Three.js, and Vite.

## Run locally

```sh
npm ci
npm run dev
```

Run the production type-check and build with:

```sh
npm run build
```

## Project structure

- `src/components/` — focused storefront components for navigation, product browsing, product details, checkout, and cart flows.
- `src/views/ShopExperience.vue` — route-level orchestration, shared showroom state, and page metadata.
- `src/components/WorldCanvas.vue` — persistent Three.js showroom and product models.
- `src/data/products.json` — local catalog data.
- `public/products/` — locally served product images.
- `src/stores/shop.ts` — shared cart and wishlist state.

The catalog is kept separate from the UI so it can be replaced by a backend API later.
The current catalog is sample/reference content, not verified CRITICAL inventory. Confirm product details, pricing, availability, and image usage rights before using it for real sales.

## Current commerce status

The cart and order form work in the browser, but checkout is a demonstration flow: it does not charge a payment method, create a server-side order, or verify live stock. Connect a payment provider and inventory/order API before accepting real orders.

Page titles and descriptions update by route, and cart, checkout, account, and order-history routes are marked `noindex`. Search and social previews can only be fully verified after the production domain and hosting are configured; set canonical URLs and an absolute social sharing image once that domain is known.
