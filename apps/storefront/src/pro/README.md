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

Keep the exported names and types: the rest of the store imports them.
