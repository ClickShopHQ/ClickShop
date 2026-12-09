"use client"

import { CLICKSHOP_PROVIDER, isClickShopPayments } from "@lib/constants"
import { initiatePaymentSessionResult } from "@lib/data/cart"
import { useStoreLang } from "@lib/i18n/context"
import { checkoutTexts } from "@lib/i18n/texts/checkout"
import { HttpTypes } from "@medusajs/types"
import { Button, Text } from "@modules/common/components/ui"
import { useParams } from "next/navigation"
import { useState } from "react"
import ErrorMessage from "../error-message"

type Props = {
  cart: HttpTypes.StoreCart
  notReady: boolean
  "data-testid"?: string
}

/** Only an absolute https URL is followed (the backend checks this too). */
const safeRedirect = (v: unknown): string | null => {
  if (typeof v !== "string") return null
  try {
    const u = new URL(v)
    return u.protocol === "https:" && !u.username && !u.password
      ? u.toString()
      : null
  } catch {
    return null
  }
}

/*
 * ClickShop payments: the buyer pays on a hosted payment page. On click we start a FRESH payment session — so the
 * page is made for the cart total as it is now — and go to its `redirect_url`. The buyer comes back to
 * /api/payment-return?provider=clickshop, which completes the order; the backend asks the payments service whether
 * it was really paid. The button locks until we leave, so a double click cannot open two pages.
 */
const ClickShopPaymentButton = ({
  cart,
  notReady,
  "data-testid": dataTestId,
}: Props) => {
  const lang = useStoreLang()
  const t = checkoutTexts(lang)
  const { countryCode } = useParams()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const go = async () => {
    if (submitting) return
    setSubmitting(true)
    setError(null)
    try {
      // A result, not a throw: production hides a server action's error message, so "unavailable" could
      // never be told apart from any other failure.
      const r = await initiatePaymentSessionResult(cart, {
        provider_id: CLICKSHOP_PROVIDER,
        data: {
          cart_id: cart.id,
          country_code: String(countryCode || ""),
          lang,
        },
      })
      if (!r.ok) throw new Error(r.reason)
      const session = r.cart?.payment_collection?.payment_sessions?.find((s) =>
        isClickShopPayments(s.provider_id)
      )
      const link = safeRedirect(session?.data?.redirect_url)
      if (!link) throw new Error("no payment page")
      window.location.assign(link)
    } catch (e) {
      const msg = e instanceof Error ? e.message : ""
      setError(
        /unavailable/i.test(msg)
          ? t.paymentsUnavailable
          : t.couldNotProcessPayment
      )
      setSubmitting(false)
    }
  }

  return (
    <>
      <Text className="txt-medium text-ui-fg-subtle mb-2">
        {t.securePaymentHint}
      </Text>
      <Button
        disabled={notReady}
        isLoading={submitting}
        onClick={go}
        size="large"
        data-testid={dataTestId || "clickshop-payment-button"}
      >
        {t.securePaymentContinue}
      </Button>
      <ErrorMessage
        error={error}
        data-testid="clickshop-payment-error-message"
      />
    </>
  )
}

export default ClickShopPaymentButton
