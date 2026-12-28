import { Badge, Button, Input, Label, Text, toast } from "@medusajs/ui"
import { useRef, useState, type ChangeEvent } from "react"
import type { TemplateImage, TemplateImages } from "../../../modules/social-media/types"
import { errorText, listTemplates, saveTemplate, uploadPicture, type SocialTemplate } from "./api"
import { storeImages } from "./assets"
import { imageLabel } from "./fields"
import { imageName, imagesIn } from "./fill-template"

const codeOf = (template: Pick<SocialTemplate, "html_en" | "html_ur" | "css">) =>
  template.html_en + template.html_ur + template.css

const NumberField = ({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) => {
  // Typing "150" passes through "1", which is too small to use yet.
  const [text, setText] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-y-1">
      <Label size="xsmall" htmlFor={id}>{label}</Label>
      <Input
        id={id}
        size="small"
        type="number"
        min={min}
        max={max}
        className="w-24"
        value={text ?? value}
        onChange={(event) => {
          setText(event.target.value)
          const next = Number(event.target.value)
          if (event.target.value && next >= min && next <= max) {
            onChange(next)
          }
        }}
        onBlur={() => setText(null)}
      />
    </div>
  )
}

/** The pictures and logos of a template, changed without touching its code. */
export const TemplateImagesPanel = ({
  template,
  onChange,
}: {
  template: SocialTemplate
  onChange: (change: (images: TemplateImages) => TemplateImages) => void
}) => {
  const [busy, setBusy] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  // The picture a chosen file replaces, or null to add a new one.
  const target = useRef<string | null>(null)

  const images = template.images ?? {}
  const used = imagesIn(codeOf(template))
  const names = [...new Set([...used, ...Object.keys(images)])]

  const set = (name: string, part: TemplateImage) =>
    onChange((current) => ({ ...current, [name]: { ...current[name], ...part } }))
  const clear = (name: string) =>
    onChange(({ [name]: _, ...rest }) => rest)

  const pick = (name: string | null) => {
    target.current = name
    picker.current?.click()
  }

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) {
      return
    }
    const name = target.current ?? imageName(file.name, [...names, ...Object.keys(storeImages())])
    setBusy(target.current ?? "add")
    try {
      const src = await uploadPicture(file)
      set(name, target.current ? { src } : { src, x: 60, y: 60, width: 240 })
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setBusy(null)
    }
  }

  const useEverywhere = async (name: string) => {
    setBusy(name)
    try {
      const others = (await listTemplates()).filter(
        (item) => item.id !== template.id && imagesIn(codeOf(item)).includes(name)
      )
      for (const item of others) {
        await saveTemplate(item.id, {
          images: { ...item.images, [name]: { ...item.images?.[name], src: images[name].src } },
        })
      }
      toast.success(
        `${others.length} other ${others.length === 1 ? "template uses" : "templates use"} this picture now. Save this one too.`
      )
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="flex flex-col gap-y-3" aria-label="Images and logos">
      <div className="flex items-center justify-between gap-x-3">
        <div>
          <Text size="small" weight="plus">Images and logos</Text>
          <Text size="small" className="text-ui-fg-subtle">
            Swap a picture or add your own. No code needed. A new picture is fitted into the old one&apos;s space.
          </Text>
        </div>
        <Button size="small" variant="secondary" className="shrink-0 whitespace-nowrap" isLoading={busy === "add"} disabled={busy !== null} onClick={() => pick(null)}>
          Add image
        </Button>
        <input
          ref={picker}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          aria-label="Choose a picture"
          onChange={(event) => void onFile(event)}
        />
      </div>
      <ul className="divide-ui-border-base border-ui-border-base divide-y rounded-lg border">
        {names.map((name) => {
          const image = images[name] ?? {}
          const src = image.src ?? storeImages()[name]
          const inCode = used.includes(name)
          const own = !storeImages()[name]
          return (
            <li key={name} className="flex flex-wrap items-end gap-3 p-3" data-picture={name}>
              <span
                className="flex h-16 w-20 shrink-0 items-center justify-center rounded p-1"
                // Mid grey, so both dark and white logos can be seen.
                style={{ background: "#8b9098" }}
              >
                {src ? <img src={src} alt="" className="max-h-full max-w-full object-contain" /> : null}
              </span>
              <div className="min-w-32 flex-1 self-center">
                <Text size="small" weight="plus">{imageLabel(name)}</Text>
                {image.src && !own ? <Badge size="2xsmall" color="blue">Changed</Badge> : null}
                {!src ? <Text size="small" className="text-ui-fg-error">No picture yet</Text> : null}
              </div>
              {inCode ? (
                <NumberField id={`${name}-size`} label="Size (%)" min={10} max={400} value={image.size ?? 100} onChange={(size) => set(name, { size })} />
              ) : (
                <>
                  <NumberField id={`${name}-x`} label="From side" min={-2000} max={2000} value={image.x ?? 60} onChange={(x) => set(name, { x })} />
                  <NumberField id={`${name}-y`} label="From top" min={-2000} max={2000} value={image.y ?? 60} onChange={(y) => set(name, { y })} />
                  <NumberField id={`${name}-width`} label="Width" min={1} max={4000} value={image.width ?? 240} onChange={(width) => set(name, { width })} />
                </>
              )}
              <div className="flex flex-wrap gap-2">
                <Button size="small" variant="secondary" isLoading={busy === name} disabled={busy !== null} onClick={() => pick(name)}>
                  Replace
                </Button>
                {image.src && inCode && !own ? (
                  <Button size="small" variant="secondary" disabled={busy !== null} onClick={() => void useEverywhere(name)}>
                    Use in all templates
                  </Button>
                ) : null}
                {images[name] ? (
                  <Button size="small" variant="transparent" disabled={busy !== null} onClick={() => clear(name)}>
                    {own ? "Remove" : "Use original"}
                  </Button>
                ) : null}
              </div>
            </li>
          )
        })}
        {!names.length ? (
          <li className="p-3"><Text size="small" className="text-ui-fg-subtle">This template has no pictures yet.</Text></li>
        ) : null}
      </ul>
      {names.some((name) => !used.includes(name)) ? (
        <Text size="small" className="text-ui-fg-subtle">
          Added pictures sit on top of the design. Distances are in pixels, on an image of 1080 by 1350. &quot;From side&quot;
          counts from the left in English and from the right in Urdu. To place one with code instead, click it under Pictures.
        </Text>
      ) : null}
    </section>
  )
}
