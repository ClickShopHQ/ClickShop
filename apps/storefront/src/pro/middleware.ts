import type { NextRequest, NextResponse } from "next/server"

/**
 * Extension point (see README.md): a request the store's own pages must not handle (no country prefix, no
 * redirects) — for example extra pages a hosting provider adds. Return a response to stop there, or null to let the
 * store's middleware run as usual. Nothing in the plain store.
 */
export function proMiddleware(_request: NextRequest): NextResponse | null {
  return null
}
