# `src/pro/` — extension points

Every file here is a **stub that does nothing**. The plain store builds and runs with them as they are.

A hosting provider may ship add-ons (for example a payment provider, product reviews, or extra pages) by
replacing these files at build time. If you run this store yourself, you can ignore this folder, or fill a slot
with your own code:

| File | What it may add | Used by |
|------|-----------------|---------|
| `payments.tsx` | title + icon for extra payment providers | `lib/constants.tsx` |
| `payment-button.tsx` | the "pay" button for an extra provider | checkout `payment-button` |
| `payment-return.ts` | handling for a provider's return to `/api/payment-return` | `app/api/payment-return` |
| `home.tsx` | extra sections at the bottom of the home page | home page |
| `head.tsx` | extra `<link>` tags in `<head>` | root layout |
| `reviews.tsx` | product reviews: page block, JSON-LD, card stars (server) | product page, product cards |
| `reviews-client.tsx` | review stars on search/listing hits (client) | `store-hits` |
| `body.tsx` | providers + floating widgets around the page (e.g. a cookie banner) | root layout |
| `metadata.ts` | extra root metadata (e.g. site-verification `<meta>` tags) | root layout |
| `footer.tsx` | an extra footer row | footer |
| `account.tsx` | other ways to sign in; extra register inputs; extra lines in an order's delivery block (e.g. tracking) | login + register forms, order details |
| `checkout.tsx` | extra inputs on the checkout address step; content under the chosen delivery option (e.g. a pickup-point picker) and whether it is complete | `shipping-address`, checkout `shipping` |
| `form-metadata.ts` | metadata from those extra inputs (server) | `lib/data/customer`, `lib/data/cart` |
| `track.tsx` | shop events: product view, add to cart, checkout, purchase | product page + actions, checkout, order confirmation |
| `support-chat.tsx` | a floating chat bubble for shoppers (client) | `(main)` layout |
| `middleware.ts` | requests the store's country routing must leave alone (extra pages) | `src/middleware.ts` |
| `store-settings.ts` | load settings the owner changes while the store runs (language, name, logo — `lib/store-settings.ts`) | root layout |
| `order-extra.tsx` | extra blocks on the buyer's order pages, under the items (e.g. download links for digital products; server) | order confirmed + order details pages |
| `custom-integrations.ts` | the switched-on custom integrations, so `<IntegrationSlot>` draws their components (`src/integrations/`) | `modules/custom-integrations/integration-slot` |

Keep the exported names and types: the rest of the store imports them.
