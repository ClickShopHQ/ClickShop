import { configureStoreSearch, defineMiddlewares } from '@medusajs/framework/http'
import { proMiddlewares } from '../pro/middlewares'
import { requireServiceSignature } from '../modules/clickshop-payments/store-calls'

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
    // Extension point (src/pro/middlewares.ts): extra route middlewares. None in the plain store.
    ...proMiddlewares,
  ],
})
