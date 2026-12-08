import { matchShopifyPath } from "@lib/content-redirects"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

const EXTERNAL = /^([a-z][a-z0-9+.-]*:|\/\/|#)/i

/**
 * A link from src/content/menus.json. Absolute URLs (http…, mailto:, tel:) are used as they are; a site path
 * ("/products/x", "/pages/about", "/") gets the current country code. Old Shopify shapes are mapped to this
 * store's routes (/collections/all → /store).
 */
const MenuLink = ({
  url,
  children,
  className,
  onClick,
  "data-testid": testId,
}: {
  url: string
  children: React.ReactNode
  className?: string
  onClick?: () => void
  "data-testid"?: string
}) => {
  if (EXTERNAL.test(url)) {
    return (
      <a href={url} className={className} onClick={onClick} data-testid={testId}>
        {children}
      </a>
    )
  }
  const path = url.startsWith("/") ? url : `/${url}`
  return (
    <LocalizedClientLink
      href={matchShopifyPath(path) ?? path}
      className={className}
      onClick={onClick}
      data-testid={testId}
    >
      {children}
    </LocalizedClientLink>
  )
}

export default MenuLink
