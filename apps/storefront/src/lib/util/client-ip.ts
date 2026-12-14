/**
 * The shopper's address from the X-Forwarded-For the web server in front of the shop gave us: its LAST entry (the one
 * the server itself added — anything before it came from the client and can be made up). Pure, tested.
 */
export function forwardedClientIp(xff: string | null | undefined): string | null {
  if (!xff) return null
  const parts = xff.split(",").map((s) => s.trim()).filter(Boolean)
  const last = parts[parts.length - 1]
  if (!last || last.length > 45) return null
  // IPv4, or IPv6 (hex + colons, maybe an embedded v4)
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(last) || (last.includes(":") && /^[0-9a-fA-F:.]{2,45}$/.test(last)) ? last : null
}
