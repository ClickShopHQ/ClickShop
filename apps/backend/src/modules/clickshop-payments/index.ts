import { ModuleProvider, Modules } from '@medusajs/framework/utils'
import ClickShopPaymentsProviderService from './service'

export default ModuleProvider(Modules.PAYMENT, {
  services: [ClickShopPaymentsProviderService],
})
