import { configureStoreSearch, defineMiddlewares } from '@medusajs/framework/http'
import { proMiddlewares } from '../pro/middlewares'
import { requireServiceSignature } from '../modules/clickshop-payments/store-calls'
import { originalPathOfVariant } from '../lib/image-variants'

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
    {
      method: ['POST'],
      matcher: '/store/search',
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
    // ClickShop payments connector: the payments service's signed calls to this store. The signature is over the RAW
    // body, so it is kept. 404 when CLICKSHOP_PAYMENTS_URL / _TOKEN are not set.
    {
      methods: ['POST'],
      matcher: '/hooks/clickshop-payments/*',
      bodyParser: { preserveRawBody: true },
      middlewares: [requireServiceSignature],
    },
    // Image copies (src/modules/file-local-resized): Medusa's /static handler runs first and serves a copy that
    // exists; one not made yet (just uploaded, or an old upload the backfill job has not reached) lands here and is
    // redirected to its original, so the storefront's srcset never shows a broken picture. The redirect is built
    // from the URL alone (strict suffix pattern, no `..`), never from a file path.
    {
      methods: ['GET', 'HEAD'],
      matcher: '/static/*',
      middlewares: [
        (req: any, res: any, next: any) => {
          const original = originalPathOfVariant(String(req.originalUrl || req.url || '').split('?')[0])
          if (!original) return next()
          res.setHeader('Cache-Control', 'no-store')
          res.redirect(302, original)
        },
      ],
    },
    // Extension point (src/pro/middlewares.ts): extra route middlewares. None in the plain store.
    ...proMiddlewares,
  ],
})
