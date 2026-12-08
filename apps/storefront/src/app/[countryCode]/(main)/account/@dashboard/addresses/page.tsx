import { Metadata } from "next"
import { notFound } from "next/navigation"
import { getStoreLang } from "@lib/i18n/lang"
import { accountTexts } from "@lib/i18n/texts/account"

import AddressBook from "@modules/account/components/address-book"

import { getRegion } from "@lib/data/regions"
import { retrieveCustomer } from "@lib/data/customer"

export function generateMetadata(): Metadata {
  const t = accountTexts(getStoreLang())
  return { title: t.metaAddressesTitle, description: t.metaAddressesDescription }
}

export default async function Addresses(props: {
  params: Promise<{ countryCode: string }>
}) {
  const params = await props.params
  const { countryCode } = params
  const customer = await retrieveCustomer()
  const region = await getRegion(countryCode)

  if (!customer || !region) {
    notFound()
  }
  const t = accountTexts(getStoreLang())

  return (
    <div className="w-full" data-testid="addresses-page-wrapper">
      <div className="mb-8 flex flex-col gap-y-4">
        <h1 className="text-2xl-semi">{t.shippingAddresses}</h1>
        <p className="text-base-regular">
          {t.addressesIntro}
        </p>
      </div>
      <AddressBook customer={customer} region={region} />
    </div>
  )
}
