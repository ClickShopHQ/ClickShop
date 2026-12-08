import { convertToLocale } from "@lib/util/money"
import { getStoreLang } from "@lib/i18n/lang"
import { formatShopDate } from "@lib/i18n/format"
import { accountTexts } from "@lib/i18n/texts/account"

import type { StoreLang } from "@lib/i18n/types"

/** One order from the store's previous shop (Shopify import), kept in customer.metadata.shopify_orders. */
export type EarlierOrder = {
  number: string
  date: string
  total: number
  currency: string
  status: string
  items: { title: string; qty: number }[]
}

const asOrders = (value: unknown): EarlierOrder[] =>
  Array.isArray(value)
    ? value.filter(
        (o): o is EarlierOrder => !!o && typeof o === "object" && "number" in o
      )
    : []

const formatTotal = (total: unknown, currency: unknown) => {
  const amount = Number(total)
  if (!Number.isFinite(amount)) return ""
  try {
    return convertToLocale({ amount, currency_code: String(currency || "") })
  } catch {
    return `${amount} ${currency || ""}`.trim()
  }
}

const formatDate = (value: string, lang: StoreLang) => formatShopDate(value, lang)

/** Read-only list of orders placed in the previous shop. Renders nothing when there are none. */
const EarlierOrders = ({ metadata }: { metadata?: Record<string, unknown> | null }) => {
  const orders = asOrders(metadata?.shopify_orders)
  if (!orders.length) return null
  const lang = getStoreLang()
  const t = accountTexts(lang)

  return (
    <div className="w-full" data-testid="earlier-orders">
      <div className="mb-6 flex flex-col gap-y-2">
        <h2 className="text-xl-semi">{t.earlierOrders}</h2>
        <p className="text-base-regular text-ui-fg-subtle">
          {t.earlierOrdersIntro}
        </p>
      </div>
      <ul className="flex flex-col gap-y-6">
        {orders.map((o, i) => (
          <li
            key={`${o.number}-${i}`}
            className="border-b border-gray-200 pb-6 last:pb-0 last:border-none"
            data-testid="earlier-order"
          >
            <div className="uppercase text-large-semi mb-1">
              #{String(o.number).replace(/^#/, "")}
            </div>
            <div className="flex flex-wrap items-center divide-x rtl:divide-x-reverse divide-gray-200 text-small-regular text-ui-fg-base">
              {o.date && <span className="pe-2">{formatDate(o.date, lang)}</span>}
              <span className="px-2">{formatTotal(o.total, o.currency)}</span>
              {o.status && <span className="ps-2 capitalize">{o.status}</span>}
            </div>
            {Array.isArray(o.items) && o.items.length > 0 && (
              <ul className="mt-3 flex flex-col gap-y-1 text-small-regular text-ui-fg-base">
                {o.items.map((item, j) => (
                  <li key={j} dir="auto">
                    <span className="font-semibold">{item.title}</span>
                    <span className="ms-2">x</span> {item.qty}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default EarlierOrders
