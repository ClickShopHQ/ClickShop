import { getHitPrices } from "@lib/data/hit-prices"
import { NextRequest, NextResponse } from "next/server"

/**
 * GET /api/hit-prices?country=il&product_id=a&product_id=b (≤100) → { prices: { [id]: HitPriceInfo } }
 * — card prices for the /store search hits when the search index has no prices in the region's currency
 * (it carries EUR/USD only). ONE call per page of results, like /api/reviews/summary.
 */
export async function GET(req: NextRequest) {
  const ids = req.nextUrl.searchParams.getAll("product_id").filter(Boolean).slice(0, 100)
  const country = String(req.nextUrl.searchParams.get("country") || "").toLowerCase()
  const headers = { "cache-control": "public, max-age=60" }
  const prices = await getHitPrices(ids, country).catch(() => ({}))
  return NextResponse.json({ prices }, { headers })
}
