import type { Metadata } from "next"

/** Extra fields merged into the root layout's metadata (e.g. site-verification `<meta>` tags). None in the plain store. */
export async function proMetadata(): Promise<Metadata> {
  return {}
}
