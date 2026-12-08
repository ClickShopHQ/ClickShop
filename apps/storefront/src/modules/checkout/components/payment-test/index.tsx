import { useStoreLang } from "@lib/i18n/context"
import { checkoutTexts } from "@lib/i18n/texts/checkout"
import { Badge } from "@modules/common/components/ui"

const PaymentTest = ({ className }: { className?: string }) => {
  const t = checkoutTexts(useStoreLang())
  return (
    <Badge color="orange" className={className}>
      <span className="font-semibold">{t.attention}</span>
      {t.testingOnly}
    </Badge>
  )
}

export default PaymentTest
