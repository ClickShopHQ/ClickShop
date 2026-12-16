"use client"

import React from "react"

import AccountInfo from "../account-info"
import { useStoreLang } from "@lib/i18n/context"
import { accountTexts } from "@lib/i18n/texts/account"
import { HttpTypes } from "@medusajs/types"

type MyInformationProps = {
  customer: HttpTypes.StoreCustomer
}

// ClickShop: the email is shown, not edited. It is the shopper's login, and the store API cannot change it — the old
// form did nothing and still said "updated successfully".
const ProfileEmail: React.FC<MyInformationProps> = ({ customer }) => {
  const t = accountTexts(useStoreLang())

  return (
    <div className="w-full">
      <AccountInfo
        label={t.email}
        currentInfo={`${customer.email}`}
        editable={false}
        hint={t.emailIsLogin}
        clearState={() => {}}
        data-testid="account-email-editor"
      />
    </div>
  )
}

export default ProfileEmail
