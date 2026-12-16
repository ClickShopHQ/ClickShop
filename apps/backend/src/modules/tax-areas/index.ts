import { ModuleProvider, Modules } from '@medusajs/framework/utils'
import AreaTaxProvider from './service'

/** Tax provider `tp_areas_default`: Medusa's system rates + city / postal-code AREAS (src/lib/tax-areas.ts). */
export default ModuleProvider(Modules.TAX, {
  services: [AreaTaxProvider],
})
