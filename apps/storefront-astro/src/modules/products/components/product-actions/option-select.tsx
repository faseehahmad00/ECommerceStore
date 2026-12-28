import { HttpTypes } from "@medusajs/types"
import { useLocale, useT } from "@lib/i18n"
import { clx } from "@modules/common/components/ui"
import React from "react"

const URDU_OPTION_TITLES: Record<string, string> = {
  size: "سائز",
  color: "رنگ",
  colour: "رنگ",
  material: "مٹیریل",
}

function optionTitle(title: string, locale: string) {
  if (locale !== "ur") return title
  return URDU_OPTION_TITLES[title.trim().toLowerCase()] ?? title
}

type OptionSelectProps = {
  option: HttpTypes.StoreProductOption
  current: string | undefined
  updateOption: (title: string, value: string) => void
  title: string
  name: string
  disabled: boolean
  "data-testid"?: string
}

const OptionSelect: React.FC<OptionSelectProps> = ({
  option,
  current,
  updateOption,
  title,
  name,
  "data-testid": dataTestId,
  disabled,
}) => {
  const t = useT()
  const locale = useLocale()
  const filteredOptions = (option.values ?? []).map((v) => v.value)

  return (
    <fieldset className="flex flex-col gap-y-3" disabled={disabled}>
      <legend className="text-sm mb-3">{t("product.selectOption", { option: optionTitle(title, locale) })}</legend>
      <div
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
        data-testid={dataTestId}
      >
        {filteredOptions.map((v) => {
          const id = `${name}-${v}`.replace(/[^A-Za-z0-9_-]/g, "-")
          return (
            <div key={v}>
              <input
                type="radio"
                id={id}
                name={name}
                value={v}
                checked={v === current}
                onChange={() => updateOption(option.id, v)}
                className="peer sr-only"
              />
              <label
                htmlFor={id}
                className={clx(
                  "flex min-h-11 items-center justify-center cursor-pointer border-ui-border-base bg-ui-bg-subtle border text-sm font-medium text-grey-90 rounded-rounded px-2 py-2 text-center peer-focus-visible:ring-2 peer-focus-visible:ring-offset-1 peer-disabled:cursor-not-allowed",
                  {
                    "border-brand-700 bg-brand-50 ring-1 ring-brand-700": v === current,
                    "hover:shadow-elevation-card-rest transition-shadow ease-in-out duration-150":
                      v !== current,
                  }
                )}
                data-testid="option-button"
              >
                <bdi dir="ltr">{v}</bdi>
              </label>
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}

export default OptionSelect
