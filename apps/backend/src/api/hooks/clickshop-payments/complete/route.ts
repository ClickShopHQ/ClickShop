import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http'
import { ContainerRegistrationKeys } from '@medusajs/framework/utils'
import { completeCartWorkflow } from '@medusajs/medusa/core-flows'
import { completeForService } from '../../../../modules/clickshop-payments/store-calls'

/**
 * POST /hooks/clickshop-payments/complete `{ cart_id, session_id }` → `{ order_id, payment_session_id }` — signed by the
 * payments service (src/api/middlewares.ts checks the signature first). "Paid, but no order": completes the cart.
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const result = await completeForService(
    {
      pg: req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION),
      logger: req.scope.resolve(ContainerRegistrationKeys.LOGGER),
      completeCart: async (cartId) => {
        await completeCartWorkflow(req.scope).run({ input: { id: cartId } })
      },
    },
    (req.body as any) ?? {}
  )
  res.status(result.status).json(result.body)
}
