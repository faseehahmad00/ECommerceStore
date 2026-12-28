import { storeTimezone } from "../store-context"
import { Button, Drawer, Text, clx, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { errorText, listVersions, saveTemplate, type SocialTemplate, type TemplateVersion } from "./api"
import type { Language } from "./fill-template"
import { LANGUAGES } from "./make-image"
import { samplePicture } from "./sample-image"
import { Preview } from "./template-gallery"

const when = (date: string) =>
  new Date(date).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: storeTimezone(),
  })

/** Earlier versions of a template, to look at and bring back. */
export const TemplateHistory = ({
  template,
  onClose,
  onRestored,
}: {
  template: SocialTemplate
  onClose: () => void
  onRestored: (template: SocialTemplate) => void
}) => {
  const [versions, setVersions] = useState<TemplateVersion[] | null>(null)
  const [selected, setSelected] = useState<TemplateVersion | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    listVersions(template.id).then(
      (items) => {
        setVersions(items)
        setSelected(items[0] ?? null)
      },
      (error) => {
        setVersions([])
        toast.error(errorText(error))
      }
    )
  }, [template.id])

  const restore = async () => {
    if (!selected) {
      return
    }
    setBusy(true)
    try {
      onRestored(await saveTemplate(template.id, selected.content))
      toast.success("Earlier version is back. The one it replaced is in History.")
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Drawer open onOpenChange={(open) => !open && onClose()}>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>History of {template.name}</Drawer.Title>
          <Drawer.Description>
            Every saved change keeps the version before it, up to 50. Changes you haven&apos;t saved are lost when you
            bring one back.
          </Drawer.Description>
        </Drawer.Header>
        <Drawer.Body className="flex flex-col gap-y-4 overflow-y-auto">
          {versions === null ? <Text size="small" className="text-ui-fg-subtle">Loading…</Text> : null}
          {versions && !versions.length ? (
            <Text size="small" className="text-ui-fg-subtle">This template hasn&apos;t been changed yet.</Text>
          ) : null}
          {selected ? (
            <div className="flex gap-4">
              {LANGUAGES.map(({ id, label }: { id: Language; label: string }) => (
                <Preview
                  key={id}
                  label={label}
                  renderKey={selected.id}
                  render={() => samplePicture(selected.content, id)}
                />
              ))}
            </div>
          ) : null}
          <ul className="flex flex-col gap-y-1">
            {versions?.map((version) => (
              <li key={version.id}>
                <button
                  type="button"
                  aria-pressed={selected?.id === version.id}
                  onClick={() => setSelected(version)}
                  className={clx(
                    "w-full rounded-md px-3 py-2 text-left",
                    selected?.id === version.id ? "bg-ui-bg-base-pressed" : "hover:bg-ui-bg-base-hover"
                  )}
                >
                  <Text size="small" weight="plus">Before the change on {when(version.replaced_at)}</Text>
                  <Text size="small" className="text-ui-fg-subtle">
                    {version.content.name}
                    {version.replaced_by ? `, changed by ${version.replaced_by}` : ""}
                  </Text>
                </button>
              </li>
            ))}
          </ul>
        </Drawer.Body>
        <Drawer.Footer>
          <Button size="small" variant="secondary" onClick={onClose}>Close</Button>
          <Button size="small" disabled={!selected} isLoading={busy} onClick={() => void restore()}>
            Bring this version back
          </Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer>
  )
}
