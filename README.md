# ClickShop

An open-source online store: a [Medusa](https://medusajs.com) 2 backend (products, orders, payments, admin) and a
Next.js 16 storefront. Hebrew (right-to-left) and English out of the box, with Israel defaults (ILS prices, an
Israel region, flat shipping), and ready for any other country.

ClickShop is the store that [ClickPress](https://click.press) hosting runs. This repository is the whole store:
you can run it yourself, change it, and take it anywhere. MIT licensed.

## Run it with Docker

You need Docker with the compose plugin.

```bash
git clone https://github.com/ClickShopHQ/ClickShop.git
cd ClickShop
./setup.sh                  # or: ./setup.sh https://your-domain  — see "The address" below
docker compose up -d --build
```

`setup.sh` writes `.env` for you: random secrets, a random database password and a random admin password. It
prints the admin login at the end (it is also in `.env`). It never overwrites an existing `.env`.

The first start builds the images and fills the database with a demo catalogue. It takes a few minutes.

- The shop: <http://localhost:8080>
- The admin: <http://localhost:8080/app> — sign in with the login `setup.sh` printed.

### The address (`STORE_URL`) — set it before the first start

`STORE_URL` is the address shoppers type, with no trailing slash. The admin login and the shop's links depend on
it, so set it **before** the first `docker compose up`: `./setup.sh https://shop.example.com`, or edit
`STORE_URL` in `.env`. On your own computer the default, `http://localhost:8080`, is right. If you change it later,
run `docker compose up -d` again.

Five containers run: Postgres 16, Redis 7, the backend, the storefront, and a small Caddy proxy that serves
everything on one address (the shop at `/`, the Medusa API at `/store`, `/admin`, `/auth`, the admin at `/app`,
uploaded images at `/static`).

### Go live

1. Point your domain at the server. Run `./setup.sh https://your-domain` (or set `STORE_URL=https://your-domain`
   in an existing `.env`).
2. Put HTTPS in front: either change `docker/Caddyfile` to `your-domain { … }` (Caddy then gets a certificate by
   itself and you publish ports 80 and 443), or use the HTTPS proxy you already have, pointed at `PORT`.
3. `docker compose up -d --build`.
4. In the admin: set your products, prices, regions, shipping and a payment provider
   ([Medusa payment providers](https://docs.medusajs.com/resources/commerce-modules/payment/payment-provider)).

### Hebrew

The shop's texts follow `apps/storefront/src/content/locale.json`: `{ "lang": "he" }` gives Hebrew, right to left;
no file (the default) gives English. Rebuild after changing it: `docker compose up -d --build storefront`.

### Day to day

- Logs: `docker compose logs -f backend storefront`
- Update to a new release: `git pull && docker compose up -d --build` (database migrations run on start).
- Back up: the `postgres` and `uploads` volumes.

## Develop

Node 22 and pnpm 10.

```bash
pnpm install
cp apps/backend/env.example apps/backend/.env         # fill DATABASE_URL etc.
cp apps/storefront/env.example apps/storefront/.env   # MEDUSA_PUBLISHABLE_KEY from the seed below
cd apps/backend && npx medusa db:migrate && ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=… npx medusa exec ./src/scripts/clickshop-seed.ts
pnpm dev
```

| Folder | What |
|--------|------|
| `apps/backend` | Medusa backend + admin (`medusa-config.ts`, custom API routes, the Israel seed) |
| `apps/storefront` | Next.js storefront (pages, cart, checkout, account; texts in `src/lib/i18n`) |
| `apps/storefront/AGENTS.md` | A guide to the storefront for AI coding agents (and people) |
| `apps/*/src/pro`, `pro.config.ts`, `pro.next.js` | Extension points that do nothing in this repo (see below) |

### Card payments through a ClickShop payments service (optional)

The backend has an open connector for a ClickShop payments service, which runs the card processor (the store keeps
no processor keys). Set both in the backend's environment (`.env` for the docker kit):

| Variable | What |
|----------|------|
| `CLICKSHOP_PAYMENTS_URL` | The payments service's base URL |
| `CLICKSHOP_PAYMENTS_TOKEN` | This store's token for that service |

With both set, the provider `pp_clickshop_clickshop` is registered and offered at checkout in every region whose
currency the service takes, while the service has it switched on (checked every minute). The buyer pays on the
service's hosted page. Leave either empty and the store runs exactly as without it. Code:
`apps/backend/src/modules/clickshop-payments`.

### Extension points

The `src/pro` folders, `apps/backend/pro.config.ts` and `apps/storefront/pro.next.js` are empty slots for add-ons:
extra payment providers, product reviews, home-page sections. In this repository they do nothing. ClickPress
hosting fills them with its own add-ons when it builds a hosted store. You can fill them with your own code too.
See `apps/storefront/src/pro/README.md`.

## בעברית

ClickShop היא חנות אונליין בקוד פתוח (MIT): צד שרת Medusa וחזית Next.js, עם עברית (מימין לשמאל) וברירות מחדל
לישראל (מחירים בשקלים, אזור ישראל, משלוח במחיר קבוע). אפשר להריץ אותה לבד עם Docker (ההוראות למעלה), לשנות אותה
ולקחת אותה לכל מקום. זו החנות שעליה רצות החנויות של ClickPress.

## License

MIT — see [LICENSE](LICENSE). Built on [Medusa's DTC starter](https://github.com/medusajs/dtc-starter) (MIT).
