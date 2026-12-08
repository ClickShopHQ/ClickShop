import { acceptTransferRequest } from "@lib/data/orders"
import { Heading, Text } from "@modules/common/components/ui"
import TransferImage from "@modules/order/components/transfer-image"
import { getStoreLang } from "@lib/i18n/lang"
import { accountTexts } from "@lib/i18n/texts/account"

export default async function TransferPage({
  params,
}: {
  params: Promise<{ id: string; token: string }>
}) {
  const { id, token } = await params
  const t = accountTexts(getStoreLang())

  const { success, error } = await acceptTransferRequest(id, token)

  return (
    <div className="flex flex-col gap-y-4 items-start w-2/5 mx-auto mt-10 mb-20">
      <TransferImage />
      <div className="flex flex-col gap-y-6">
        {success && (
          <>
            <Heading level="h1" className="text-xl text-zinc-900">
              {t.transferAccepted}
            </Heading>
            <Text className="text-zinc-600">
              {t.transferAcceptedText(id)}
            </Text>
          </>
        )}
        {!success && (
          <>
            <Text className="text-zinc-600">
              {t.transferAcceptError}
            </Text>
            {error && (
              <Text className="text-red-500">{t.errorMessage(error)}</Text>
            )}
          </>
        )}
      </div>
    </div>
  )
}
