import { ModuleProvider, Modules } from '@medusajs/framework/utils'
import ResizedLocalFileService from './service'

export default ModuleProvider(Modules.FILE, {
  services: [ResizedLocalFileService],
})
