import { Button, Text, Textarea, clx, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import type { Language } from "./fill-template"
import { LANGUAGES, SITES, type Site } from "./make-image"

/** Captions to copy next to the images. Edits here are for this post only. */
export const Captions = ({
  languages,
  caption,
}: {
  languages: Language[]
  /** The caption, or null when it can't be written, such as without an Urdu name. */
  caption: (language: Language, site: Site) => string | null
}) => {
  const [site, setSite] = useState<Site>("instagram")
  return (
    <section className="flex flex-col gap-y-3" aria-label="Captions">
      <div className="flex items-center justify-between gap-x-3">
        <Text size="small" weight="plus">Captions</Text>
        <div className="flex gap-1" role="radiogroup" aria-label="Caption for">
          {SITES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={site === id}
              onClick={() => setSite(id)}
              className={clx(
                "txt-compact-small-plus rounded-md px-3 py-1",
                site === id ? "bg-ui-bg-base-pressed" : "text-ui-fg-subtle hover:bg-ui-bg-base-hover"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-4 sm:flex-row">
        {LANGUAGES.filter(({ id }) => languages.includes(id)).map(({ id, label }) => (
          <Caption key={id} language={id} label={label} text={caption(id, site)} />
        ))}
      </div>
      {site === "facebook" ? (
        <Text size="small" className="text-ui-fg-subtle">
          The Facebook caption has no link, because the page may only post a few links a month.
        </Text>
      ) : null}
    </section>
  )
}

const Caption = ({ language, label, text }: { language: Language; label: string; text: string | null }) => {
  const [value, setValue] = useState(text ?? "")
  useEffect(() => setValue(text ?? ""), [text])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(`${label} caption copied`)
    } catch {
      toast.error("Couldn't copy. Select the text and copy it yourself.")
    }
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-y-2">
      <Textarea
        aria-label={`${label} caption`}
        lang={language}
        dir={language === "ur" ? "rtl" : "ltr"}
        rows={8}
        value={value}
        placeholder={text === null ? "No caption for this product in this language" : undefined}
        onChange={(event) => setValue(event.target.value)}
      />
      <Button size="small" variant="secondary" disabled={!value} onClick={() => void copy()}>
        Copy {label} caption
      </Button>
    </div>
  )
}
