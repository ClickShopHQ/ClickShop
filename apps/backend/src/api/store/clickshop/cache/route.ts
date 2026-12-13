import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http'
import { ContainerRegistrationKeys } from '@medusajs/framework/utils'

/**
 * GET /store/clickshop/cache — the storefront's page-cache settings (see the storefront's src/lib/cache-settings.ts):
 * `{ cache: <store.metadata.clickshop_cache> | null }`. Only that one key of the store's metadata is returned; the
 * storefront validates it. Written by the store admin API (POST /admin/stores/:id, metadata.clickshop_cache) — the
 * hosting panel does that.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: stores } = await query.graph({ entity: 'store', fields: ['id', 'metadata'] })
  const raw = (stores?.[0]?.metadata as Record<string, unknown> | null | undefined)?.clickshop_cache
  res.setHeader('Cache-Control', 'no-store')
  res.json({ cache: raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null })
}
