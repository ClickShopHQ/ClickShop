import { storeName } from "@lib/runtime-env"
import { storeSettings } from "@lib/store-settings"
import { Suspense } from "react"

import { getMenus } from "@lib/content"
import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import { listRegions } from "@lib/data/regions"
import { StoreRegion } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CartButton from "@modules/layout/components/cart-button"
import Search from "@modules/layout/components/search"
import SideMenu from "@modules/layout/components/side-menu"
import MenuLink from "@modules/content/components/menu-link"

export default async function Nav() {
  const [regions, locales, currentLocale] = await Promise.all([
    listRegions().then((regions: StoreRegion[]) => regions),
    listLocales(),
    getLocale(),
  ])
  // src/content/menus.json "main" (e.g. imported from Shopify); without it the nav is the template's own.
  const mainMenu = getMenus().main

  return (
    <div className="sticky top-0 inset-x-0 z-50 group">
      <header className="relative h-16 mx-auto border-b duration-200 bg-white border-ui-border-base">
        <nav className="content-container txt-xsmall-plus text-ui-fg-subtle flex items-center justify-between w-full h-full text-small-regular">
          <div className="flex-1 basis-0 h-full flex items-center">
            <div className="h-full">
              <SideMenu
                regions={regions}
                locales={locales}
                currentLocale={currentLocale}
                menuItems={mainMenu}
              />
            </div>
            {mainMenu && (
              <ul
                className="hidden small:flex items-center gap-x-6 h-full ms-6 whitespace-nowrap"
                data-testid="nav-main-menu"
              >
                {mainMenu.map((item, i) => (
                  <li key={`${item.url}-${i}`} className="relative h-full flex items-center group/item">
                    <MenuLink url={item.url} className="hover:text-ui-fg-base">
                      {item.title}
                    </MenuLink>
                    {!!item.items?.length && (
                      <ul className="hidden group-hover/item:flex group-focus-within/item:flex flex-col gap-y-2 absolute top-full start-0 min-w-[12rem] bg-white border border-ui-border-base rounded-rounded p-4 shadow-md z-10">
                        {item.items.map((child, j) => (
                          <li key={`${child.url}-${j}`}>
                            <MenuLink url={child.url} className="hover:text-ui-fg-base">
                              {child.title}
                            </MenuLink>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center h-full">
            <LocalizedClientLink
              href="/"
              className="txt-compact-xlarge-plus hover:text-ui-fg-base uppercase"
              data-testid="nav-store-link"
            >
              <StoreBrand />
            </LocalizedClientLink>
          </div>

          <div className="flex items-center gap-x-6 h-full flex-1 basis-0 justify-end">
            <Search />
            <div className="hidden small:flex items-center gap-x-6 h-full">
              <LocalizedClientLink
                className="hover:text-ui-fg-base"
                href="/account"
                data-testid="nav-account-link"
              >
                Account
              </LocalizedClientLink>
            </div>
            <Suspense
              fallback={
                <LocalizedClientLink
                  className="hover:text-ui-fg-base flex gap-2"
                  href="/cart"
                  data-testid="nav-cart-link"
                >
                  Cart (0)
                </LocalizedClientLink>
              }
            >
              <CartButton />
            </Suspense>
          </div>
        </nav>
      </header>
    </div>
  )
}

/** The store's logo when one is set (a runtime setting), else its name. */
function StoreBrand() {
  const logo = storeSettings().logo
  const name = storeName()
  if (!logo) return <>{name}</>
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={logo} alt={name} className="h-9 w-auto max-w-[180px] object-contain" data-testid="nav-store-logo" />
}
