# Your ClickShop storefront — guide for AI agents

This is the storefront of a **ClickShop** online store: a Next.js 16 (App Router,
React 19, Tailwind 3) app that shows the store's products and runs the cart and checkout. The store's
backend (products, prices, orders, payments) is a separate service you do NOT edit here — you change store
DATA with the `store_*` data tools (products, categories, settings, orders), not with code.

## How a change goes live
1. Edit files with `store_write_file` / `store_delete_file` / `store_move_file`. Edits land in a DRAFT; the
   live store does not change.
2. `store_build` — builds the draft in an isolated container and returns errors if it fails. Fix and build
   again until it passes. A build takes a few minutes.
3. `store_preview` — gives a secret preview link of that build. Show it to the user.
4. `store_publish` — makes a build live (only when the user asked for it). `store_rollback` goes back to an
   earlier live version; `store_versions` lists them.

## Where things are (paths relative to this folder)
| What | Where |
| --- | --- |
| Colours, fonts, spacing (Tailwind theme) | `tailwind.config.js`, `src/styles/globals.css` |
| Header / navigation | `src/modules/layout/templates/nav/` |
| Footer | `src/modules/layout/templates/footer/` |
| Home page | `src/app/[countryCode]/(main)/page.tsx`, `src/modules/home/components/` (hero, featured products) |
| Product page | `src/app/[countryCode]/(main)/products/[handle]/`, `src/modules/products/` |
| Store / category / collection listings | `src/modules/store/`, `src/modules/categories/`, `src/modules/collections/` |
| Cart, checkout | `src/modules/cart/`, `src/modules/checkout/`, `src/app/[countryCode]/(checkout)/` |
| Static pages (contact, terms, privacy, shipping, returns) | `src/app/[countryCode]/(main)/<page>/` (policy text can come from `src/content/policies/`) |
| Content pages, blog posts, menus, redirects | `src/content/` (see "Store content" below) |
| Shared UI pieces | `src/modules/common/components/` |
| Root layout, `<head>`, fonts | `src/app/layout.tsx` |
| Images and other static files | `public/` (served at `/<file>`) |
| Store name, constants | `src/lib/constants.tsx`, `src/lib/config.ts` |

## Store content — pages, blog posts, menus, redirects (`src/content/`)
Content pages, blog posts, menus and old-URL redirects are JSON files under `src/content/` (a store moved from
Shopify gets them from the import). Edit them like any other file, then build. Read by `src/lib/content.ts`;
`body_html` is sanitized when shown (no scripts, no inline event handlers). Site paths below carry NO country
code — the store adds it (`/pages/about` → `/il/pages/about`).

| File | Shape | Shown at |
| --- | --- | --- |
| `pages/<handle>.json` | `{ "handle", "title", "body_html", "seo": { "title"?, "description"? }, "updated_at"? }` | `/<cc>/pages/<handle>` |
| `blog/<blog>/_blog.json` | `{ "handle", "title" }` | `/<cc>/blogs/<blog>` (posts newest first) |
| `blog/<blog>/<post>.json` | `{ "handle", "title", "body_html", "excerpt_html"?, "author"?, "published_at"?, "image"?: { "url", "alt"? }, "tags"?: [], "seo"? }` | `/<cc>/blogs/<blog>/<post>` |
| `menus.json` | `{ "main"?: MenuItem[], "footer"?: MenuItem[] }`, `MenuItem = { "title", "url", "items"?: MenuItem[] }` | header and footer (one sub-level) |
| `redirects.json` | `[{ "from": "/old/path", "to": "/new/path" }]` | permanent (301) redirects |
| `policies/<privacy\|terms\|shipping\|returns>.json` | `{ "title", "body_html" }` | replaces the text of `/<cc>/privacy` etc. |

- The file name is the handle (`pages/about.json` → `/pages/about`). Pages and posts are in the sitemap.
- `menus.json` `{}` = the template's own header/footer links; a `main` / `footer` list replaces them. A menu
  `url` is an absolute URL (`https://…`, `mailto:`) or a site path (`/`, `/store`, `/products/x`,
  `/collections/y`, `/pages/about`, `/blogs/news`).
- `redirects.json`: `from` is an old path, `to` a site path or an absolute URL. Old Shopify URLs
  (`/products/x`, `/collections/x`, `/collections/all` → `/store`, `/pages/x`, `/blogs/…`) already redirect
  without an entry. Keep `menus.json` and `redirects.json` (`{}` / `[]` when empty) — the build needs them.
- Earlier orders from the previous shop live in the customer's `metadata.shopify_orders` (shown read-only on
  the account's Orders page), not in `src/content/`.

Texts are written directly in the components (there is no translation layer). Keep the page direction
right for the store's language (Hebrew = `dir="rtl"`).

## Add-on slots (`src/pro/`)
`src/pro/` holds small extension points: extra payment providers, product reviews, home-page sections and
`<head>` tags. In the plain store every file there does nothing. A hosting provider may fill them in at build
time (for example card payments or product reviews), so the store you see live can have more than this code
shows.
- Keep the places that use them (`<ProHomeSections />` on the home page, `<ProductReviewsBlock />` and
  `loadProductReviews` on the product page, `<ProductCardRating />` on product cards, `useHitRatings` /
  `<HitRating />` in `src/modules/store/components/store-hits/`, `proPaymentButton` in the checkout payment
  button, `proPaymentReturn` in `src/app/api/payment-return/`, `<ProHeadLinks />` in the root layout,
  `pro.next.js` in `next.config.js`). Remove one and that add-on disappears from the page.
- Move or restyle them freely: wrap them in your own markup, put them elsewhere on the page.
- Do not edit the files inside `src/pro/` themselves: on a hosted store they are replaced at build time.
- Store language: `getStoreLang()` (`src/lib/i18n/lang.ts`) on the server, `useStoreLang()` in client
  components. It comes from the optional `src/content/locale.json` `{ "lang": "he" | "en" }` (missing →
  English; Hebrew is right-to-left).

## Card payments (ClickShop payments connector)
The checkout can offer card payments run by a ClickShop payments service: provider `pp_clickshop_clickshop`. The
buyer clicks `ClickShopPaymentButton` (`src/modules/checkout/components/payment-button/`), goes to the hosted
payment page in the session's `data.redirect_url`, and comes back to `/api/payment-return?provider=clickshop`,
which places the order (the backend confirms the payment with the service first). It appears only when the
backend has `CLICKSHOP_PAYMENTS_URL` and `CLICKSHOP_PAYMENTS_TOKEN` set and the service has it switched on —
nothing to configure in the storefront. Keep that button branch and the `provider=clickshop` branch of the
return route.

## Rules — breaking these breaks the store
- **Never hardcode the backend URL, the publishable key, the store domain or the store name.** They are read
  at runtime in `src/lib/runtime-env.ts`; use that module. The same build runs on the preview link and the
  live domain.
- **Keep `src/lib/runtime-env.ts`, `src/lib/data/`, `src/app/sitemap.ts` and `src/app/robots.ts` working.**
  They carry SEO and the cart/checkout API calls.
- Do not create files under `src/app/ucp/`, `src/app/buy/`, `src/app/.well-known/`, `src/app/llms.txt/`,
  `src/app/api/reviews/` or `src/app/[countryCode]/(main)/cart/resume/`: a hosted store adds its own there at
  build time and would overwrite yours.
- Keep `experimental: { cpus: 2, workerThreads: false }` in `next.config.js` — the build runs with a process limit.
- Catalogue data refreshes every 60 s (`getCacheOptions` in `src/lib/data/cookies.ts`): a new product shows within a
  minute; do not switch it back to a permanent cache.
- Do not add `.env` files — there are none at build time, and secrets never reach the storefront.
- New npm packages: add them to `package.json` `dependencies` (exact or caret version). The build installs
  them. Prefer small, well-known packages.
- Server code must not call other servers on private networks; the store's own backend is reached through
  `src/lib/data/` only.
- Keep pages fast: server components by default, `"use client"` only where interaction needs it, images
  through `next/image`.
