import { sdk } from "@lib/config"
import { submitAdyenPayment } from "@lib/data/adyen"
import { placeOrder } from "@lib/data/cart"
import { getAuthHeaders, getCartId, setCartId } from "@lib/data/cookies"
import { HttpTypes } from "@medusajs/types"
import { unstable_rethrow } from "next/navigation"
import { NextRequest, NextResponse } from "next/server"
import { getRequestOrigin } from "@lib/util/site"
import { proPaymentReturn } from "@pro/payment-return"

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  // The public origin (STORE_BASE_URL) — nextUrl.origin is the loopback listener behind LiteSpeed.
  const origin = getRequestOrigin(req)

  const cartId = searchParams.get("cart_id")
  const countryCode = searchParams.get("country_code")
  const paymentIntent = searchParams.get("payment_intent")
  const paymentIntentClientSecret = searchParams.get(
    "payment_intent_client_secret"
  )
  const redirectStatus = searchParams.get("redirect_status")

  // Without a country code the middleware resolves the customer's region and
  // prefixes it; either way every redirect below stays on this origin.
  const prefix = countryCode ? `/${countryCode}` : ""
  const rejected = () =>
    NextResponse.redirect(`${origin}${prefix}/cart?error=payment_failed`)

  // An extra provider from the `src/pro` slot (none in the plain store).
  const pro = await proPaymentReturn(req, { origin, prefix })
  if (pro) {
    return pro
  }

  // ClickShop payments: the payments service sends the buyer back here from its hosted page. The URL proves
  // nothing: completing the cart makes the backend ask the service whether this session was really paid, in full.
  // The cart is the one this browser holds (its cart cookie); the URL never sets it. Refresh / back are safe — a
  // completed cart returns its order. If the buyer never gets here, the service completes the order itself.
  if (searchParams.get("provider") === "clickshop") {
    const result = searchParams.get("result")
    const backToPayment = (why: string) =>
      NextResponse.redirect(
        `${origin}${prefix}/checkout?${new URLSearchParams({ step: "payment", payment_error: why })}`
      )
    if (result === "cancel") {
      return backToPayment("clickshop_cancelled")
    }
    if (result !== "success") {
      return backToPayment("clickshop_failed")
    }
    const clickshopCart = await getCartId()
    if (clickshopCart) {
      try {
        // Redirects to the order confirmation when the backend confirms the payment.
        await placeOrder(clickshopCart)
      } catch (error) {
        unstable_rethrow(error)
      }
    }
    return backToPayment("clickshop_not_confirmed")
  }

  // Adyen returns the shopper here after a redirect, for example to their bank's
  // authentication page, with the result to submit to the payment session.
  const redirectResult = searchParams.get("redirectResult")

  if (cartId && redirectResult) {
    await setCartId(cartId)

    try {
      // Redirects to the order confirmation once the payment is authorized.
      await submitAdyenPayment({ details: { redirectResult } }, cartId)
    } catch (error) {
      unstable_rethrow(error)
    }

    return rejected()
  }

  if (!cartId || !paymentIntent || !paymentIntentClientSecret) {
    return rejected()
  }

  const cart = await sdk.client
    .fetch<HttpTypes.StoreCartResponse>(`/store/carts/${cartId}`, {
      method: "GET",
      query: { fields: "payment_collection.payment_sessions.data" },
      headers: { ...(await getAuthHeaders()) },
      cache: "no-store",
    })
    .then(({ cart }) => cart)
    .catch(() => null)

  const paymentSession = cart?.payment_collection?.payment_sessions?.find(
    (session) => session.data?.id === paymentIntent
  )

  if (
    !paymentSession ||
    paymentSession.data?.client_secret !== paymentIntentClientSecret
  ) {
    return rejected()
  }

  await setCartId(cartId)

  // The customer backed out or the bank declined. Stripe puts the PaymentIntent
  // back into `requires_payment_method`, so the Payment Element can mount
  // against it again — return to the payment step and let them retry.
  if (redirectStatus === "failed") {
    const params = new URLSearchParams({ step: "payment" })

    // Forward Stripe's own return parameters so the checkout step can tell how
    // the off-site authorization ended.
    for (const key of [
      "payment_intent",
      "payment_intent_client_secret",
      "redirect_status",
    ]) {
      const value = searchParams.get(key)

      if (value) {
        params.set(key, value)
      }
    }

    return NextResponse.redirect(`${origin}${prefix}/checkout?${params}`)
  }

  try {
    await placeOrder(cartId)
  } catch (error) {
    unstable_rethrow(error)

    return NextResponse.redirect(`${origin}${prefix}/cart?error=order_failed`)
  }

  // Only reached when the cart did not convert into an order.
  return NextResponse.redirect(`${origin}${prefix}/cart?error=order_failed`)
}
