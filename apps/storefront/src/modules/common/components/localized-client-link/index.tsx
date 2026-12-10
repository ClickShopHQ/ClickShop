"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import React from "react"

// Pages that belong to ONE shopper (cart, checkout, account, orders) are not fetched in full ahead of the click: the
// shopper may still be changing them (an add to cart in flight while the pointer moves to the cart icon), and a copy
// fetched on hover could miss that change.
const PERSONAL = /^\/(cart|checkout|account|order)(\/|$|\?)/

/**
 * Use this component to create a Next.js `<Link />` that persists the current country code in the url,
 * without having to explicitly pass it as a prop.
 *
 * Speed: a page rendered per request (a category, the catalogue, search) is fetched in full when the pointer rests
 * on the link or a finger touches it (`unstable_dynamicOnHover`), so the click usually finds it ready. Statically
 * rendered pages (home, products) are prefetched by Next anyway. Pass `prefetch` to override per link.
 */
const LocalizedClientLink = ({
  children,
  href,
  ...props
}: {
  children?: React.ReactNode
  href: string
  className?: string
  onClick?: () => void
  passHref?: true
  [x: string]: unknown
}) => {
  const { countryCode } = useParams()
  // App-router-only prop; `next/link`'s type is the pages-router one, which does not list it.
  const hover = { unstable_dynamicOnHover: !PERSONAL.test(href) } as object

  return (
    <Link href={`/${countryCode}${href}`} {...hover} {...props}>
      {children}
    </Link>
  )
}

export default LocalizedClientLink
