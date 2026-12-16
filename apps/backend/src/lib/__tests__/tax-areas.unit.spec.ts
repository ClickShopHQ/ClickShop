import { addressInArea, findArea, normalizeCity, parseAreaRule, parseRange, postalInRange, type TaxArea } from '../tax-areas'
import AreaTaxProvider from '../../modules/tax-areas/service'

const EILAT_META = { tax_area: { name: 'אילת', cities: ['אילת', 'Eilat', 'Elat'], postal_ranges: [{ from: '88000', to: '88999' }] } }
const eilat: TaxArea = {
  id: 'txreg_eilat',
  country_code: 'il',
  province_code: 'area-eilat',
  rule: parseAreaRule(EILAT_META)!,
  rates: [{ id: 'txr_eilat', rate: 0, name: 'Eilat', code: 'VAT', is_default: true }],
}

describe('tax areas — rules', () => {
  it('normalises city names', () => {
    expect(normalizeCity(' Tel-Aviv ')).toBe('tel aviv')
    expect(normalizeCity('תל־אביב')).toBe('תל אביב')
    expect(normalizeCity('אֵילַת')).toBe('אילת')
    expect(normalizeCity('Be\'er Sheva')).toBe('beer sheva')
    expect(normalizeCity(null)).toBe('')
  })

  it('parses ranges', () => {
    expect(parseRange('88000-88999')).toEqual({ from: '88000', to: '88999' })
    expect(parseRange(' 88000 – 88999 ')).toEqual({ from: '88000', to: '88999' })
    expect(parseRange('88000')).toEqual({ from: '88000', to: '88000' })
    expect(parseRange({ from: '1000', to: '1999' })).toEqual({ from: '1000', to: '1999' })
    expect(parseRange('8800-88999')).toBeNull() // different lengths
    expect(parseRange('88999-88000')).toBeNull() // backwards
    expect(parseRange('abc')).toBeNull()
  })

  it('matches 5- and 7-digit postal codes by their first digits', () => {
    const r = { from: '88000', to: '88999' }
    expect(postalInRange('88000', r)).toBe(true)
    expect(postalInRange('8810101', r)).toBe(true)
    expect(postalInRange('88 101', r)).toBe(true)
    expect(postalInRange('6100000', r)).toBe(false)
    expect(postalInRange('8899', r)).toBe(false) // shorter than the range
    expect(postalInRange('', r)).toBe(false)
  })

  it('reads only a real area rule from metadata', () => {
    expect(parseAreaRule(null)).toBeNull()
    expect(parseAreaRule({})).toBeNull()
    expect(parseAreaRule({ tax_area: { name: 'x', cities: [], postal_ranges: [] } })).toBeNull()
    expect(parseAreaRule({ tax_area: { cities: [' a ', 'a', ''], postal_ranges: ['bad', '100-199'] } })).toEqual({
      name: '',
      cities: ['a'],
      postal_ranges: [{ from: '100', to: '199' }],
    })
  })

  it('an address is in the area by city OR postal code', () => {
    expect(addressInArea({ city: 'eilat', postal_code: '' }, eilat.rule)).toBe(true)
    expect(addressInArea({ city: 'אילת' }, eilat.rule)).toBe(true)
    expect(addressInArea({ city: 'Somewhere', postal_code: '8810101' }, eilat.rule)).toBe(true)
    expect(addressInArea({ city: 'Tel Aviv', postal_code: '6100000' }, eilat.rule)).toBe(false)
    expect(addressInArea({}, eilat.rule)).toBe(false)
  })

  it('finds the area only in its own country, first listed wins', () => {
    const second = { ...eilat, id: 'txreg_2', rates: [{ id: 'txr_2', rate: 5, name: 'x', code: null }] }
    expect(findArea({ country_code: 'IL', city: 'Eilat' }, [eilat, second])?.id).toBe('txreg_eilat')
    expect(findArea({ country_code: 'nl', city: 'Eilat' }, [eilat])).toBeNull()
    expect(findArea({ country_code: '', city: 'Eilat' }, [eilat])).toBeNull()
  })
})

describe('tax areas — provider', () => {
  const IL_RATE = { id: 'txr_il', rate: 18, name: 'VAT', code: 'VAT' }
  const NL_RATE = { id: 'txr_nl', rate: 21, name: 'BTW', code: 'BTW' }
  const rows = [
    { id: 'txreg_eilat', country_code: 'il', province_code: 'area-eilat', parent_id: 'txreg_il', metadata: EILAT_META, tax_rates: [{ id: 'txr_eilat', rate: 0, name: 'Eilat', code: 'VAT', is_default: true }] },
    { id: 'txreg_prov', country_code: 'il', province_code: 'il-tz', parent_id: 'txreg_il', metadata: null, tax_rates: [{ id: 'x', rate: 3, name: 'x', code: 'x', is_default: true }] },
  ]
  const calls: any[] = []
  const provider = new AreaTaxProvider({
    taxRegionService: {
      list: async (f: any) => {
        calls.push(f)
        return rows.filter((r) => r.country_code === f.country_code)
      },
    },
  })
  const lines = (rate: any) => ({
    items: [{ line_item: { id: 'li_1' }, rates: [rate] }] as any,
    shipping: [{ shipping_line: { id: 'sm_1' }, rates: [rate] }] as any,
  })
  const run = async (address: any, rate = IL_RATE) => {
    const l = lines(rate)
    return provider.getTaxLines(l.items, l.shipping, { address } as any)
  }

  it('Tel Aviv keeps the country rate (18%) on items and shipping', async () => {
    const out = await run({ country_code: 'il', city: 'Tel Aviv', postal_code: '6100000' })
    expect(out.map((x) => x.rate)).toEqual([18, 18])
    expect(out[0]).toMatchObject({ line_item_id: 'li_1', rate_id: 'txr_il', provider_id: 'areas' })
    expect(out[1]).toMatchObject({ shipping_line_id: 'sm_1' })
  })

  it('Eilat by city gets 0%', async () => {
    const out = await run({ country_code: 'il', city: 'Eilat', postal_code: '' })
    expect(out.map((x) => [x.rate, x.rate_id])).toEqual([
      [0, 'txr_eilat'],
      [0, 'txr_eilat'],
    ])
  })

  it('Eilat by postal code gets 0%', async () => {
    const out = await run({ country_code: 'il', city: 'Some street', postal_code: '8810101' })
    expect(out.map((x) => x.rate)).toEqual([0, 0])
  })

  it('a province region without an area rule is ignored', async () => {
    const out = await run({ country_code: 'il', city: 'Tzfat' })
    expect(out.map((x) => x.rate)).toEqual([18, 18])
  })

  it('the Netherlands gets its own rate and is never matched to Israel\'s areas', async () => {
    const out = await run({ country_code: 'nl', city: 'Eilat', postal_code: '88000' }, NL_RATE)
    expect(out.map((x) => x.rate)).toEqual([21, 21])
  })

  it('no city and no postal code → no area read at all', async () => {
    const before = calls.length
    const out = await run({ country_code: 'il' })
    expect(out.map((x) => x.rate)).toEqual([18, 18])
    expect(calls.length).toBe(before)
  })

  it('a failed read falls back to the country rate', async () => {
    const broken = new AreaTaxProvider({ taxRegionService: { list: async () => { throw new Error('db down') } }, logger: { warn: () => {} } })
    const l = lines(IL_RATE)
    const out = await broken.getTaxLines(l.items, l.shipping, { address: { country_code: 'il', city: 'Eilat' } } as any)
    expect(out.map((x) => x.rate)).toEqual([18, 18])
  })
})
