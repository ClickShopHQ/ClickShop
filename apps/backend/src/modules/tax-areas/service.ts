import type { ITaxProvider, TaxTypes } from '@medusajs/framework/types'
import { areaRates, findArea, parseAreaRule, type TaxArea } from '../../lib/tax-areas'

type Deps = { taxRegionService?: { list: (filters: any, config?: any) => Promise<any[]> }; logger?: { warn: (m: string) => void } }

/**
 * Medusa's system tax provider, plus AREAS: a part of a country with its own rate, recognised by the shipping
 * address's city and/or postal code (e.g. Israel → Eilat 0%). An area is a province tax region under the country with
 * `metadata.tax_area` (rules in src/lib/tax-areas.ts). A country region uses this provider (`provider_id
 * "tp_areas_default"`); with no area, or an address in none, it answers exactly what `tp_system` answers.
 *
 * The tax module hands a provider the rates it found for the address's country (+ province, which a checkout without
 * provinces never sends); this one reads the country's areas itself from the tax module's own region service and,
 * when the address is in one, gives every line the area's rate instead.
 */
export default class AreaTaxProvider implements ITaxProvider {
  static identifier = 'areas'
  protected regions_: Deps['taxRegionService']
  protected logger_: Deps['logger']

  constructor(deps: Deps) {
    this.regions_ = deps.taxRegionService
    this.logger_ = deps.logger
  }

  getIdentifier(): string {
    return AreaTaxProvider.identifier
  }

  /** The country's areas, oldest first. A read failure → none (the country's rates apply; never a failed checkout). */
  protected async areasFor(country: string): Promise<TaxArea[]> {
    if (!country || !this.regions_) return []
    try {
      const rows = await this.regions_.list(
        { country_code: country.toLowerCase(), parent_id: { $ne: null } },
        { relations: ['tax_rates'], order: { created_at: 'ASC' } }
      )
      const out: TaxArea[] = []
      for (const r of rows || []) {
        const rule = parseAreaRule(r?.metadata)
        if (!rule) continue
        const rates = (r.tax_rates || []).map((t: any) => ({
          id: String(t.id),
          rate: t.rate === null || t.rate === undefined ? null : Number(t.rate),
          name: String(t.name ?? ''),
          code: t.code ?? null,
          is_default: t.is_default !== false,
        }))
        out.push({ id: String(r.id), country_code: String(r.country_code), province_code: r.province_code ?? null, rule, rates })
      }
      return out
    } catch (e: any) {
      this.logger_?.warn?.(`tax areas: could not read the areas of ${country}: ${e?.message || e}`)
      return []
    }
  }

  async getTaxLines(
    itemLines: TaxTypes.ItemTaxCalculationLine[],
    shippingLines: TaxTypes.ShippingTaxCalculationLine[],
    context: TaxTypes.TaxCalculationContext
  ): Promise<(TaxTypes.ItemTaxLineDTO | TaxTypes.ShippingTaxLineDTO)[]> {
    const addr = context?.address || ({} as TaxTypes.TaxCalculationContext['address'])
    const area = addr?.city || addr?.postal_code ? findArea(addr, await this.areasFor(addr.country_code)) : null
    const override = area ? areaRates(area) : null
    const ratesOf = (rates: TaxTypes.TaxRateDTO[] | any[]) => (override ?? rates) as Array<{ id: string; rate?: number | null; name: string; code?: string | null }>
    const provider_id = this.getIdentifier()

    const items: TaxTypes.ItemTaxLineDTO[] = itemLines.flatMap((l) =>
      ratesOf(l.rates).map((r) => ({
        rate_id: r.id,
        rate: r.rate || 0,
        name: r.name,
        code: r.code ?? null,
        line_item_id: l.line_item.id,
        provider_id,
      }))
    )
    const shipping: TaxTypes.ShippingTaxLineDTO[] = shippingLines.flatMap((l) =>
      ratesOf(l.rates).map((r) => ({
        rate_id: r.id,
        rate: r.rate || 0,
        name: r.name,
        code: r.code ?? null,
        shipping_line_id: l.shipping_line.id,
        provider_id,
      }))
    )
    return [...items, ...shipping]
  }
}
