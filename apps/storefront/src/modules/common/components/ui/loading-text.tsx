"use client"

import { useStoreLang } from "@lib/i18n/context"
import { cartTexts } from "@lib/i18n/texts/cart"

/** The Button's "Loading..." in the store's language (a client island, so `ui/index.tsx` stays server-safe). */
export default function LoadingText() {
  return <>{cartTexts(useStoreLang()).loading}</>
}
