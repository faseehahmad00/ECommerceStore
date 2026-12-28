import { Checkbox, Label, Text } from "@medusajs/ui"
import { useState } from "react"
import { SIZES, type SizeId } from "./sizes"

const REMEMBER = "store-social-sizes"

/** The chosen sizes, remembered in this browser. */
export function useSizes() {
  const [sizes, setSizes] = useState<SizeId[]>(() => {
    const saved = (localStorage.getItem(REMEMBER) ?? "").split(",")
    const known = SIZES.map(({ id }) => id).filter((id) => saved.includes(id))
    return known.length ? known : ["post"]
  })
  const choose = (next: SizeId[]) => {
    setSizes(next)
    localStorage.setItem(REMEMBER, next.join(","))
  }
  return [sizes, choose] as const
}

export const SizePicker = ({
  sizes,
  onChange,
}: {
  sizes: SizeId[]
  onChange: (sizes: SizeId[]) => void
}) => (
  <section className="flex flex-col gap-y-3">
    <Text weight="plus" size="small">Sizes</Text>
    <div className="flex flex-wrap gap-x-6 gap-y-2">
      {SIZES.map(({ id, label, about }) => (
        <div key={id} className="flex items-center gap-x-2">
          <Checkbox
            id={`size-${id}`}
            checked={sizes.includes(id)}
            onCheckedChange={(checked) =>
              onChange(
                SIZES.map((size) => size.id).filter((item) =>
                  item === id ? checked === true : sizes.includes(item)
                )
              )
            }
          />
          <Label htmlFor={`size-${id}`} size="small">
            {label} <span className="text-ui-fg-subtle">{about}</span>
          </Label>
        </div>
      ))}
    </div>
  </section>
)

/** Which of the chosen sizes the preview shows. */
export const PreviewSize = ({
  sizes,
  size,
  onChange,
}: {
  sizes: SizeId[]
  size: SizeId
  onChange: (size: SizeId) => void
}) =>
  sizes.length > 1 ? (
    <div className="flex gap-1" role="radiogroup" aria-label="Preview size">
      {SIZES.filter(({ id }) => sizes.includes(id)).map(({ id, label }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={size === id}
          onClick={() => onChange(id)}
          className={`txt-compact-small-plus rounded-md px-3 py-1 ${size === id ? "bg-ui-bg-base-pressed" : "text-ui-fg-subtle hover:bg-ui-bg-base-hover"}`}
        >
          {label}
        </button>
      ))}
    </div>
  ) : null
