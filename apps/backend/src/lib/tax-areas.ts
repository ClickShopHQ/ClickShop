/**
 * Tax AREAS: a part of a country with its own tax rate, found by the shipping address's CITY and/or POSTAL CODE
 * (e.g. Israel → Eilat, VAT 0%, city "Eilat" / "אילת" or postal codes 88000–88999).
 *
 * Medusa's tax module (2.22) only knows provinces, matched by `address.province` — which a checkout form for a
 * country without provinces never fills. So an area is stored as a PROVINCE tax region under its country (a made-up
 * `province_code` like `area-eilat`, its own default rate) whose `metadata.tax_area` says how to recognise an
 * address; the `areas` tax provider (src/modules/tax-areas) swaps the country's rates for the area's when the address
 * matches. Pure rules here (tested in __tests__/tax-areas.unit.spec.ts).
 */

export type PostalRange = { from: string; to: string }
export type TaxAreaRule = { name: string; cities: string[]; postal_ranges: PostalRange[] }
export type TaxAreaRate = { id: string; rate: number | null; name: string; code: string | null; is_default?: boolean }
export type TaxArea = { id: string; country_code: string; province_code: string | null; rule: TaxAreaRule; rates: TaxAreaRate[] }
export type AreaAddress = { country_code?: string | null; city?: string | null; postal_code?: string | null }

export const MAX_AREA_CITIES = 50
export const MAX_AREA_RANGES = 50

/**
 * A city name as compared: Unicode-normalised, lower case, no Hebrew points, quotes, dots or dashes, single spaces.
 * "Tel-Aviv", "tel aviv", "TEL AVIV " and "תל־אביב" / "תל אביב" each come out the same.
 */
export function normalizeCity(v: unknown): string {
  if (typeof v !== 'string') return ''
  return v
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[-־‐-―_/]+/g, ' ') // dashes, maqaf, slashes → space (maqaf before the points below)
    .replace(/[֑-ׇ]/g, '') // Hebrew cantillation + points (niqqud)
    .replace(/["'`׳״‘’“”.,()]/g, '') // quotes, geresh/gershayim, dots, commas
    .replace(/\s+/g, ' ')
    .trim()
}

/** The digits of a postal code ("88 000", "8810101") → "88000" / "8810101"; anything without digits → "". */
export const postalDigits = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\D/g, '') : '')

/**
 * Is the postal code in the range? A range compares the code's FIRST N digits, N = the range's length, so a 5-digit
 * range 88000–88999 also covers the 7-digit codes that start with them (8810101). A code shorter than the range never
 * matches.
 */
export function postalInRange(postal: unknown, r: PostalRange): boolean {
  const p = postalDigits(postal)
  const n = r.from.length
  if (!n || r.to.length !== n || p.length < n) return false
  const head = Number(p.slice(0, n))
  return head >= Number(r.from) && head <= Number(r.to)
}

/** "88000-88999", "88000 – 88999", "88000" (one code) → a range; null = not one. Both ends same length, ≤ 10 digits. */
export function parseRange(v: unknown): PostalRange | null {
  if (typeof v === 'object' && v) {
    const o = v as Record<string, unknown>
    return parseRange(`${o.from ?? ''}-${o.to ?? ''}`)
  }
  if (typeof v !== 'string') return null
  const m = v.trim().match(/^(\d{1,10})\s*(?:[-‐-―]\s*(\d{1,10}))?$/)
  if (!m) return null
  const from = m[1]
  const to = m[2] ?? m[1]
  if (from.length !== to.length || Number(from) > Number(to)) return null
  return { from, to }
}

/** The rule kept in a tax region's metadata (`metadata.tax_area`), cleaned; null = not an area. */
export function parseAreaRule(metadata: unknown): TaxAreaRule | null {
  const raw = metadata && typeof metadata === 'object' ? (metadata as Record<string, unknown>).tax_area : null
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const name = typeof o.name === 'string' ? o.name.trim().slice(0, 80) : ''
  const cities = Array.isArray(o.cities)
    ? Array.from(new Set(o.cities.map((c) => (typeof c === 'string' ? c.trim().slice(0, 80) : '')).filter(Boolean))).slice(0, MAX_AREA_CITIES)
    : []
  const postal_ranges = Array.isArray(o.postal_ranges)
    ? o.postal_ranges.map(parseRange).filter((r): r is PostalRange => !!r).slice(0, MAX_AREA_RANGES)
    : []
  if (!cities.length && !postal_ranges.length) return null
  return { name, cities, postal_ranges }
}

/** Does the address fall in the area? Its city is one of the area's cities, OR its postal code is in one of its ranges. */
export function addressInArea(addr: AreaAddress, rule: TaxAreaRule): boolean {
  const city = normalizeCity(addr.city)
  if (city && rule.cities.some((c) => normalizeCity(c) === city)) return true
  const p = postalDigits(addr.postal_code)
  return !!p && rule.postal_ranges.some((r) => postalInRange(p, r))
}

/**
 * The area an address is in, among a country's areas (same country only). Several match → the one listed first
 * (callers pass them oldest first), so the result never depends on the database's row order.
 */
export function findArea(addr: AreaAddress, areas: TaxArea[]): TaxArea | null {
  const country = String(addr.country_code || '').toLowerCase()
  if (!country) return null
  return areas.find((a) => a.country_code.toLowerCase() === country && addressInArea(addr, a.rule)) ?? null
}

/** The area's rate(s) an item gets: its default rate (an area is one rate). None → null (keep the country's). */
export function areaRates(area: TaxArea): TaxAreaRate[] | null {
  const d = area.rates.filter((r) => r.is_default !== false)
  return d.length ? [d[0]] : null
}
