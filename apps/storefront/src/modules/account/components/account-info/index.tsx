import { Disclosure } from "@headlessui/react"
import { Badge, Button, clx } from "@modules/common/components/ui"
import { useEffect } from "react"

import useToggleState from "@lib/hooks/use-toggle-state"
import { useFormStatus } from "react-dom"
import { useStoreLang } from "@lib/i18n/context"
import { accountTexts } from "@lib/i18n/texts/account"

type AccountInfoProps = {
  label: string
  currentInfo: string | React.ReactNode
  isSuccess?: boolean
  isError?: boolean
  errorMessage?: string
  clearState: () => void
  children?: React.ReactNode
  /** false = shown only, no Edit button (ClickShop: the profile email) */
  editable?: boolean
  /** a small line under the value */
  hint?: string
  'data-testid'?: string
}

const AccountInfo = ({
  label,
  currentInfo,
  isSuccess,
  isError,
  clearState,
  errorMessage,
  children,
  editable = true,
  hint,
  'data-testid': dataTestid
}: AccountInfoProps) => {
  const { state, close, toggle } = useToggleState()
  const t = accountTexts(useStoreLang())

  const { pending } = useFormStatus()

  const handleToggle = () => {
    clearState()
    setTimeout(() => toggle(), 100)
  }

  useEffect(() => {
    if (isSuccess) {
      close()
    }
  }, [isSuccess, close])

  return (
    <div className="text-small-regular" data-testid={dataTestid}>
      <div className="flex items-end justify-between">
        <div className="flex flex-col">
          <span className="uppercase text-ui-fg-base">{label}</span>
          <div className="flex items-center flex-1 basis-0 justify-end gap-x-4">
            {typeof currentInfo === "string" ? (
              <span className="font-semibold" data-testid="current-info">{currentInfo}</span>
            ) : (
              currentInfo
            )}
          </div>
          {hint && <span className="mt-1 text-ui-fg-subtle" data-testid="account-info-hint">{hint}</span>}
        </div>
        {editable && <div>
          <Button
            variant="secondary"
            className="w-[100px] min-h-[25px] py-1"
            onClick={handleToggle}
            type={state ? "reset" : "button"}
            data-testid="edit-button"
            data-active={state}
          >
            {state ? t.cancel : t.edit}
          </Button>
        </div>}
      </div>

      {/* Success state */}
      <Disclosure>
        <Disclosure.Panel
          static
          className={clx(
            "transition-[max-height,opacity] duration-300 ease-in-out overflow-hidden",
            {
              "max-h-[1000px] opacity-100": isSuccess,
              "max-h-0 opacity-0": !isSuccess,
            }
          )}
          data-testid="success-message"
        >
          <Badge className="p-2 my-4" color="green">
            <span>{t.updatedSuccessfully(label)}</span>
          </Badge>
        </Disclosure.Panel>
      </Disclosure>

      {/* Error state  */}
      <Disclosure>
        <Disclosure.Panel
          static
          className={clx(
            "transition-[max-height,opacity] duration-300 ease-in-out overflow-hidden",
            {
              "max-h-[1000px] opacity-100": isError,
              "max-h-0 opacity-0": !isError,
            }
          )}
          data-testid="error-message"
        >
          <Badge className="p-2 my-4" color="red">
            <span>{errorMessage ?? t.genericError}</span>
          </Badge>
        </Disclosure.Panel>
      </Disclosure>

      {editable && (
        <>
      {/* ClickShop: a CLOSED editor is invisible, unclickable and clipped. It used to be only opacity-0 with
          overflow-visible — its fields stayed on the page, drawn over the NEXT section (opacity makes a layer on
          top) and took the clicks: editing the billing address typed into the hidden phone form, and "Save"
          saved the phone instead (Trello bug). `inert` also keeps it out of Tab and Enter. */}
      <Disclosure>
        <Disclosure.Panel
          static
          inert={!state}
          className={clx(
            "transition-[max-height,opacity] duration-300 ease-in-out",
            {
              "max-h-[1000px] opacity-100 overflow-visible": state,
              "max-h-0 opacity-0 overflow-hidden invisible pointer-events-none": !state,
            }
          )}
        >
          <div className="flex flex-col gap-y-2 py-4">
            <div>{children}</div>
            <div className="flex items-center justify-end mt-2">
              <Button
                isLoading={pending}
                className="w-full small:max-w-[140px]"
                type="submit"
                data-testid="save-button"
              >
                {t.saveChanges}
              </Button>
            </div>
          </div>
        </Disclosure.Panel>
      </Disclosure>
        </>
      )}
    </div>
  )
}

export default AccountInfo
