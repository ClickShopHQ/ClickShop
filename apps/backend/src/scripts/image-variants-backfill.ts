import type { ExecArgs } from '@medusajs/framework/types'
import { backfillVariants, uploadDir } from '../lib/image-resize'

/**
 * One-off: make the WebP copies of every uploaded image now, instead of waiting for the half-hourly job.
 *   npx medusa exec ./src/scripts/image-variants-backfill.ts
 */
export default async function run({ container }: ExecArgs) {
  const logger = container.resolve('logger')
  const dir = uploadDir()
  const r = await backfillVariants(dir, logger)
  logger.info(`image variants: ${dir}: ${r.images} image(s) needed copies, ${r.written} file(s) written`)
}
