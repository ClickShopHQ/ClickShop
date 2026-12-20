import type { NextRequest, NextResponse } from "next/server"

/**
 * Extension point (see README.md): a request the store's own pages must not handle (no country prefix, no
 * redirects) — for example extra pages a hosting provider adds. Return a response (or a promise of one) to stop
 * there, or null to let the store's middleware run as usual. Called first, for every path the matcher lets through
 * (files included). Nothing in the plain store.
 */
export function proMiddleware(_request: NextRequest): NextResponse | null | Promise<NextResponse | null> {
  return null
}
