import { NextRequest, NextResponse } from "next/server"

/**
 * Handles a buyer coming back to `/api/payment-return` from an extra provider's payment page. Returns null when
 * the request is not for one of them, and the route goes on with its own providers (Stripe, Adyen).
 *
 * On failure, redirect to `/<country>/checkout?step=payment&payment_error=<provider>_<reason>`, where reason is
 * `failed`, `cancelled` or `not_confirmed`: the checkout shows the matching message.
 */
export const proPaymentReturn = async (
  _req: NextRequest,
  _ctx: { origin: string; prefix: string }
): Promise<NextResponse | null> => null
