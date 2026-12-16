import { loadEnv, defineConfig } from '@medusajs/framework/utils'
import pro from './pro.config'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

/*
 * ClickShop store backend — one Medusa per store.
 *
 * Everything store-specific comes from the environment the store's process starts with
 * (see env.example). Nothing here may depend on a value
 * known only at build time: the artifact is built ONCE and started for every store.
 *
 * REDIS_URL being set is what turns on Redis: defineConfig() then wires the event bus, workflow engine, cache
 * and locking to Redis by itself, and `redisUrl` below puts admin sessions there too. Unset (local dev) →
 * in-memory modules.
 *
 * Payments: Medusa's built-in manual one (`pp_system_default`), the ClickShop payments connector when
 * CLICKSHOP_PAYMENTS_URL + CLICKSHOP_PAYMENTS_TOKEN are set, plus any provider the `pro.config.ts` extension point
 * adds (none in the plain store).
 *
 * Extension point: `pro.config.ts` (next to this file) may add modules, payment providers and auth providers. It is a stub in the
 * plain store; a hosting provider replaces it at build time.
 */

const backendUrl = (process.env.MEDUSA_BACKEND_URL || 'http://localhost:9000').replace(/\/$/, '')

// Hosting may run each store as two processes from this one build: `server` (HTTP API + admin) and `worker`
// (subscribers, scheduled jobs, workflows). Unset (local dev) = `shared`, one process doing both.
const workerMode = (process.env.MEDUSA_WORKER_MODE || 'shared') as 'shared' | 'worker' | 'server'

// Admin-session key prefix. Empty unless the store gets a prefixed login on a SHARED Redis.
// ⚠️ A prefix alone does not make a shared Redis safe: workflow-engine-redis keeps fixed key names and the
// fixed pub/sub channel `orchestrator:<workflowId>`, so two stores on one Redis cross workflows. Hosting
// So when a prefix is set, every Redis name Medusa lets a config set carries it (event bus + workflow engine
// queues, locking); hosting patches the few names a config cannot reach. No prefix (the docker kit, local dev)
// = Medusa's defaults.
const redisPrefix = process.env.MEDUSA_REDIS_PREFIX || ''
const redisUrl = process.env.REDIS_URL
const prefixedRedisModules =
  redisUrl && redisPrefix
    ? [
        {
          resolve: '@medusajs/medusa/event-bus-redis',
          options: { redisUrl, queueOptions: { prefix: redisPrefix + 'bull' }, workerOptions: { prefix: redisPrefix + 'bull' } },
        },
        {
          resolve: '@medusajs/medusa/workflow-engine-redis',
          options: {
            redis: { redisUrl, queueOptions: { prefix: redisPrefix + 'bull' }, workerOptions: { prefix: redisPrefix + 'bull' } },
          },
        },
        {
          resolve: '@medusajs/medusa/locking',
          options: {
            providers: [
              {
                resolve: '@medusajs/medusa/locking-redis',
                id: 'locking-redis',
                is_default: true,
                options: { redisUrl, namespace: redisPrefix + 'lock:' },
              },
            ],
          },
        },
      ]
    : []

// A store served over plain http (the docker kit on localhost, before HTTPS) cannot keep a `Secure` cookie, and
// Medusa makes the admin session cookie Secure in production — the admin login would silently fail. Only then is
// it relaxed; an https store (every hosted one) keeps Medusa's default.
const plainHttp = /^http:\/\//i.test(process.env.MEDUSA_BACKEND_URL || '')

// ClickShop payments connector (src/modules/clickshop-payments): card payments run by a ClickShop payments service.
// Registered only when both its URL and the store's token are set; otherwise the store runs exactly as without it.
// id "clickshop" + identifier "clickshop" → provider `pp_clickshop_clickshop`, webhook /hooks/payment/clickshop_clickshop.
const clickshopPayments =
  process.env.CLICKSHOP_PAYMENTS_URL && process.env.CLICKSHOP_PAYMENTS_TOKEN
    ? [{ resolve: './src/modules/clickshop-payments', id: 'clickshop' }]
    : []
const paymentProviders = [...clickshopPayments, ...pro.paymentProviders]

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl,
    redisPrefix,
    workerMode,
    ...(plainHttp ? { cookieOptions: { secure: false } } : {}),
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
      ...(pro.authMethodsPerActor ? { authMethodsPerActor: pro.authMethodsPerActor } : {}),
    },
  },
  admin: {
    // The worker unit never serves the admin; only the server does.
    disable: process.env.DISABLE_MEDUSA_ADMIN === 'true',
    // Same origin: LiteSpeed serves /app and /admin from this process under the store's own domain. Set
    // explicitly so the admin bundle never bakes in whatever MEDUSA_BACKEND_URL the build machine had.
    backendUrl: '/',
    path: '/app',
  },
  modules: [
    ...prefixedRedisModules,
    ...pro.modules,
    // Extra auth providers from pro.config.ts (none in the plain store = Medusa's default email + password module).
    ...(pro.authProviders.length
      ? [
          {
            resolve: '@medusajs/medusa/auth',
            options: { providers: [{ resolve: '@medusajs/medusa/auth-emailpass', id: 'emailpass' }, ...pro.authProviders] },
          },
        ]
      : []),
    ...(paymentProviders.length
      ? [{ resolve: '@medusajs/medusa/payment', options: { providers: paymentProviders } }]
      : []),
    // Extra fulfillment providers from pro.config.ts (none in the plain store = Medusa's default manual one only).
    ...(pro.fulfillmentProviders?.length
      ? [
          {
            resolve: '@medusajs/medusa/fulfillment',
            options: { providers: [{ resolve: '@medusajs/medusa/fulfillment-manual', id: 'manual' }, ...pro.fulfillmentProviders] },
          },
        ]
      : []),
    // Tax: Medusa's system provider (always there) + `tp_areas_default` — the system rates plus AREAS inside a country
    // found by city / postal code (e.g. Eilat 0% in Israel; src/modules/tax-areas, src/lib/tax-areas.ts). A country's
    // tax region opts in with provider_id "tp_areas_default"; one with no area behaves exactly like tp_system.
    {
      resolve: '@medusajs/medusa/tax',
      options: { providers: [{ resolve: './src/modules/tax-areas', id: 'default' }] },
    },
    {
      resolve: '@medusajs/medusa/file',
      options: {
        providers: [
          {
            // Medusa's file-local + 400/800/1600 px WebP copies of each public image (src/modules/file-local-resized).
            resolve: './src/modules/file-local-resized',
            id: 'local',
            options: {
              upload_dir: process.env.STORE_UPLOAD_DIR || process.env.UPLOAD_DIR || 'static',
              // Uploaded product images are public at https://<store domain>/static/… (proxied to this process).
              backend_url: process.env.FILE_BACKEND_URL || `${backendUrl}/static`,
            },
          },
        ],
      },
    },
  ],
})
