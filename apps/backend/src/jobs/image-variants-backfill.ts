import type { MedusaContainer } from '@medusajs/framework/types'
import { backfillVariants, uploadDir } from '../lib/image-resize'

/**
 * Makes the WebP copies (src/lib/image-variants.ts) of every uploaded image that is missing one: images uploaded
 * before the copies existed, and any whose copies were lost (a restart between the upload and its copies). Cheap when
 * there is nothing to do (one folder listing); one picture at a time when there is.
 */
export default async function imageVariantsBackfill(container: MedusaContainer) {
  const logger = container.resolve('logger')
  const r = await backfillVariants(uploadDir(), logger)
  if (r.images) logger.info(`image variants: ${r.images} image(s) needed copies, ${r.written} file(s) written`)
}

export const config = {
  name: 'image-variants-backfill',
  schedule: '*/30 * * * *',
}
