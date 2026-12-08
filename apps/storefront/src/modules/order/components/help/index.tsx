"use client"

import { useStoreLang } from "@lib/i18n/context"
import { orderTexts } from "@lib/i18n/texts/order"
import { Heading } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import React from "react"

const Help = () => {
  const t = orderTexts(useStoreLang())
  return (
    <div className="mt-6">
      <Heading className="text-base-semi">{t.needHelp}</Heading>
      <div className="text-base-regular my-2">
        <ul className="gap-y-2 flex flex-col">
          <li>
            <LocalizedClientLink href="/contact">{t.contactUs}</LocalizedClientLink>
          </li>
          <li>
            <LocalizedClientLink href="/contact">
              {t.returns}
            </LocalizedClientLink>
          </li>
        </ul>
      </div>
    </div>
  )
}

export default Help
