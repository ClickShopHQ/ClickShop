import path from 'node:path'
import { LocalFileService } from '@medusajs/medusa/file-local'
import type { FileTypes } from '@medusajs/framework/types'
import { deleteVariants, queueVariants } from '../../lib/image-resize'

type Options = { upload_dir?: string; private_upload_dir?: string; backend_url?: string }

/**
 * Medusa's local file provider, plus smaller WebP copies of every public image upload (400 / 800 / 1600 px, see
 * src/lib/image-variants.ts) so the storefront can send a phone a 400 px picture instead of the 4 MB original.
 *
 * The upload answers as soon as the original is on disk; the copies are made right after, one picture at a time
 * (src/lib/image-resize.ts). Until they exist, `/static/<key>.w800.webp` redirects to the original
 * (src/api/middlewares.ts), so a page never shows a broken picture. Deleting the original deletes its copies.
 */
class ResizedLocalFileService extends LocalFileService {
  static identifier = 'localfs'
  protected logger_: { info?: (m: string) => void; warn: (m: string) => void } | undefined
  protected publicDir_: string

  constructor(container: Record<string, unknown>, options: Options) {
    super(container as any, options as any)
    try {
      this.logger_ = (container as any).logger
    } catch {
      this.logger_ = undefined
    }
    this.publicDir_ = options?.upload_dir || path.join(process.cwd(), 'static')
  }

  async upload(file: FileTypes.ProviderUploadFileDTO): Promise<FileTypes.ProviderFileResultDTO> {
    const res = await super.upload(file)
    if (file.access === 'public') void queueVariants(this.publicDir_, res.key, this.logger_)
    return res
  }

  async delete(files: FileTypes.ProviderDeleteFileDTO | FileTypes.ProviderDeleteFileDTO[]): Promise<void> {
    await super.delete(files as any)
    const list = Array.isArray(files) ? files : [files]
    await Promise.all(list.map((f) => deleteVariants(this.publicDir_, f.fileKey)))
  }
}

export default ResizedLocalFileService
