"use client"

import { HttpTypes } from "@medusajs/types"
import React from "react"

export type ProPaymentButtonProps = {
  providerId?: string
  cart: HttpTypes.StoreCart
  notReady: boolean
  "data-testid"?: string
}

/** The pay button for an extra provider, or null when `providerId` is not one of them. */
export const proPaymentButton = (_props: ProPaymentButtonProps): React.ReactNode | null => null
