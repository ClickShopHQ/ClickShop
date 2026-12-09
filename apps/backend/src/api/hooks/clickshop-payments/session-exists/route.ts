import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http'
import { ContainerRegistrationKeys } from '@medusajs/framework/utils'
import { isSessionId, sessionExists } from '../../../../modules/clickshop-payments/store-calls'

/**
 * POST /hooks/clickshop-payments/session-exists `{ session_id }` → `{ exists }` — signed by the payments service
 * (src/api/middlewares.ts checks the signature first).
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const sessionId = (req.body as any)?.session_id
  if (!isSessionId(sessionId)) {
    res.status(400).json({ error: 'invalid_request' })
    return
  }
  const pg = req.scope.resolve(ContainerRegistrationKeys.PG_CONNECTION)
  res.json({ exists: await sessionExists(pg, sessionId) })
}
