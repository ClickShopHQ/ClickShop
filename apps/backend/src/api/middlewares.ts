import { configureStoreSearch, defineMiddlewares } from '@medusajs/framework/http'
import { proMiddlewares } from '../pro/middlewares'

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
    // Extension point (src/pro/middlewares.ts): extra route middlewares. None in the plain store.
    ...proMiddlewares,
  ],
})
