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

## Custom integrations (`src/integrations/`)
A custom integration is the store's own "plugin". Its **recipe** — name, settings form, data lists, triggers
(webhooks, emails) and HTML/JS snippets — is store data: you write it with the custom-integration tools, and it
works at once, with no build. Write **page code** only when the integration needs its own UI on the page (a
free-shipping bar, a sign-up box, a size chart). Page code is ordinary storefront code and goes live through
`store_build` → `store_preview` → `store_publish` like any other change.

1. Put the components in `src/integrations/<key>/` (`<key>` is the integration's key, e.g. `custom_free_shipping`).
2. Register them in `src/integrations/index.ts` — one line per integration, one component per slot:
   `custom_free_shipping: { slots: { body: FreeShippingBar } }`.
3. Slots (where a component is drawn; the mounts are already in the pages — keep them):

   | Slot | Where | Extra props |
   | --- | --- | --- |
   | `head` | inside `<head>` (only `<meta>`, `<link>`, `<script>` tags) | — |
   | `body` | every page, after the main content (bars, popups, floating buttons) | — |
   | `home` | home page, under its sections | — |
   | `product` | product page, under the product | `product` |
   | `cart` | cart page, under the cart | `cart` |
   | `checkout` | checkout page, under the form | `cart` |
   | `footer` | footer, above the copyright line | — |

4. Every component gets `SlotProps` (`src/integrations/types.ts`): `settings` (the recipe fields marked
   `public: true`, by name — never a secret), `lang` (`"he"` | `"en"`), `countryCode`, and `product` / `cart`
   where listed. It is drawn **only while the integration is switched on** (and its required settings are filled);
   the owner turns it on and off in the Dashboard with no rebuild.
5. To save a shopper's input in one of the integration's data lists (the list needs `public_write: true`), call
   `submitToList(key, list, data, consent?)` from `src/integrations/submit.ts` in a client component. It returns
   `{ ok: true }` or `{ ok: false, code, message }`: `bad-data` (the data does not match the list's fields — send
   ONLY fields the list declares, required ones filled), `consent-required`, `limit-entries` (list full),
   `rate-limited`, `not-found` (off, no such list, or the list does not allow storefront writes). Ask for consent
   (a checkbox with the list's consent text) when the list requires it.
   A "notify me when it is back" list must have `product_id` and `variant_id` fields: the back-in-stock trigger
   (`to: "entry"`) emails the entries whose `variant_id` matches the restocked variant (or, with no variant,
   whose `product_id` matches).
6. Snippets in the recipe (analytics, chat widgets) need no page code: the hosted store adds them for you, and
   the ones marked `tracking` only after the shopper accepts cookies.
7. **Outside APIs (AI, shipping quotes, CRM …) go through the recipe's `calls[]`, never through `fetch()` in page
   code.** A call runs on the store's server: its key is a secret setting (`{{secret.x}}`) that only the owner types
   in the Dashboard — you never see or set it — and only the fields the call maps in `output` come back. From a
   client component use `callIntegration(key, call, input, { onText?, orderId? })` from `src/integrations/call.ts`.
   It returns `{ ok: true, data }` (the mapped fields; for a streaming call `data.text` is the whole answer and
   `onText` gets each piece as it arrives) or `{ ok: false, reason, message }`: `bad-input` (input does not match the
   call's `input` fields), `needs-login` (the call uses `{{customer.*}}`/`{{order.*}}`: only a signed-in shopper, with
   their own data), `off`, `not-found`, `rate-limited`, `limit-day`, `blocked-host`, `upstream-error`,
   `upstream-timeout`, `too-large`, `bad-response`, `server-error`, `unreachable`. Always show something sensible on
   failure. The shopper's cart and sign-in go along by themselves.
8. Styling: Tailwind utilities work in `src/integrations/` (it is in the Tailwind content list). Store designs keep
   their sticky header and menus up to `z-index: 100`, so a popup, drawer or modal needs `z-[1000]` or more (a
   `z-50` dialog opens UNDER the header). Floating buttons: look at the other integrations in `src/integrations/`
   first and never put two in the same corner (stack them, e.g. `bottom-5` and `bottom-24`), or one hides the other.

Example — a free-shipping bar (`settings.threshold` and `settings.message` are public recipe fields):

```tsx
// src/integrations/custom_free_shipping/bar.tsx
import type { SlotProps } from "../types"

export function FreeShippingBar({ settings, lang }: SlotProps) {
  const min = Number(settings.threshold) || 0
  const text = String(settings.message || (lang === "he" ? `משלוח חינם מעל ₪${min}` : `Free shipping over ₪${min}`))
  return (
    <div dir={lang === "he" ? "rtl" : "ltr"} className="fixed top-0 inset-x-0 z-[1000] bg-black text-white text-center text-sm py-2">
      {text}
    </div>
  )
}
```

```ts
// src/integrations/index.ts
import type { CustomIntegrationCode } from "./types"
import { FreeShippingBar } from "./custom_free_shipping/bar"

export type { SlotName, SlotProps, SlotComponent, CustomIntegrationCode, ActiveCustomIntegration } from "./types"

export const customIntegrations: Record<string, CustomIntegrationCode> = {
  custom_free_shipping: { slots: { body: FreeShippingBar } },
}
```

Example — a back-in-stock waitlist on the product page (list `waiting` with fields `email`, `product_id`,
`variant_id`; a `product.back_in_stock` trigger emails `to: "entry"`, `list: "waiting"`):

```tsx
// src/integrations/custom_back_in_stock/waitlist.tsx
"use client"
import { useState } from "react"
import { submitToList } from "../submit"
import type { SlotProps } from "../types"

export function Waitlist({ product, lang }: SlotProps) {
  const [email, setEmail] = useState("")
  const [done, setDone] = useState<string | null>(null)
  const soldOut = product?.variants?.filter((v) => v.manage_inventory && (v.inventory_quantity ?? 0) <= 0) ?? []
  if (!product || soldOut.length === 0) return null
  return (
    <form
      className="content-container my-6 flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        const r = await submitToList("custom_back_in_stock", "waiting", { email, product_id: product.id, variant_id: soldOut[0].id })
        setDone(r.ok ? (lang === "he" ? "נעדכן אותך" : "We will tell you") : r.code)
      }}
    >
      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="border px-3 py-2" />
      <button type="submit" className="border px-3 py-2">{lang === "he" ? "עדכנו אותי" : "Notify me"}</button>
      {done && <span>{done}</span>}
    </form>
  )
}
```

Example — an AI product search box (the recipe has a call `search` with `input: [{ name: "q", type: "string",
required: true, max_length: 200 }]` and `output: { answer: "$.choices[0].message.content" }`; a second call `ask`
with `stream: "openai"` streams a chat answer):

```tsx
// src/integrations/custom_ai_search/search-box.tsx
"use client"
import { useState } from "react"
import { callIntegration } from "../call"
import type { SlotProps } from "../types"

export function AiSearch({ lang }: SlotProps) {
  const [q, setQ] = useState("")
  const [answer, setAnswer] = useState("")
  const [busy, setBusy] = useState(false)
  const he = lang === "he"
  return (
    <form
      className="content-container my-6 flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setAnswer("")
        // streaming: the text arrives piece by piece
        const r = await callIntegration("custom_ai_search", "ask", { q }, { onText: (t) => setAnswer((a) => a + t) })
        if (!r.ok) setAnswer(he ? "החיפוש לא זמין כרגע" : "Search is not available right now")
        setBusy(false)
      }}
    >
      <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={200} className="border px-3 py-2" />
      <button type="submit" disabled={busy || !q.trim()} className="border px-3 py-2">{he ? "חיפוש" : "Search"}</button>
      {answer && <p className="whitespace-pre-wrap">{answer}</p>}
    </form>
  )
}
```

Then `store_build` → `store_preview` (turn the integration on to see it) → `store_publish`. Components are server
components by default; add `"use client"` to one that needs state, `submitToList` or `callIntegration`. Never put a
key in page code, and never `fetch()` another server from it — add a call to the recipe instead.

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
