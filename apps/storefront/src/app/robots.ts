import { getSiteOrigin } from "@lib/util/site"
import { noIndex } from "@lib/runtime-env"
import type { MetadataRoute } from "next"

export default async function robots(): Promise<MetadataRoute.Robots> {
  const origin = await getSiteOrigin()

  // Temporary domain (STORE_NOINDEX=1): keep every crawler out, and advertise no sitemap.
  if (noIndex()) {
    return { rules: { userAgent: "*", disallow: "/" } }
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/*/cart",
        "/*/checkout",
        "/*/account",
        "/*/order/",
        "/buy/",
      ],
    },
    sitemap: `${origin}/sitemap.xml`,
  }
}

// Per-store runtime env (STORE_BASE_URL / STORE_NOINDEX): never prerender at build time.
export const dynamic = "force-dynamic"
