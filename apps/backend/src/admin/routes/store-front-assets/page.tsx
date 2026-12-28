import { defineRouteConfig } from "@medusajs/admin-sdk"
import { BuildingStorefront } from "@medusajs/icons"
import { Button, Container, Heading, Text, clx, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import type { StorefrontSettings } from "../../../modules/storefront-settings/config"
import { FieldInput } from "../../lib/store-front-assets/field-input"
import { SECTIONS, readPath, writePath } from "../../lib/store-front-assets/sections"
import { api, errorText } from "../../lib/social/api"
import { setStoreContext, type StoreContext } from "../../lib/store-context"

const URL = "/admin/store-front-assets"

const StoreFrontAssetsPage = () => {
  const [draft, setDraft] = useState<StorefrontSettings | null>(null)
  const [saved, setSaved] = useState("")
  const [storefront, setStorefront] = useState("")
  const [sectionId, setSectionId] = useState(SECTIONS[0].id)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)

  const take = (body: StoreContext) => {
    setStoreContext(body)
    setDraft(body.settings)
    setSaved(JSON.stringify(body.settings))
    setStorefront(body.storefront_url)
  }

  const load = () => {
    setFailed(null)
    api<StoreContext>(URL)
      .then(take)
      .catch((error) => setFailed(errorText(error)))
  }
  useEffect(load, [])

  const dirty = draft !== null && JSON.stringify(draft) !== saved
  useEffect(() => {
    if (!dirty) {
      return
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const save = async () => {
    setSaving(true)
    try {
      take(await api<StoreContext>(URL, { settings: draft }))
      toast.success("Saved. The storefront shows it within a few seconds.")
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setSaving(false)
    }
  }

  const section = SECTIONS.find(({ id }) => id === sectionId) ?? SECTIONS[0]

  return (
    <Container className="divide-y p-0">
      <div className="bg-ui-bg-base sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-t-lg px-6 py-4">
        <div>
          <Heading level="h1">Store Front Assets</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Name, logos, pictures and texts of your store.
          </Text>
        </div>
        <div className="flex items-center gap-x-2">
          {dirty ? <Text size="small" className="text-ui-fg-subtle">Unsaved changes</Text> : null}
          {storefront ? (
            <Button size="small" variant="secondary" asChild>
              <a href={storefront} target="_blank" rel="noreferrer">Open store</a>
            </Button>
          ) : null}
          <Button size="small" disabled={!dirty} isLoading={saving} onClick={() => void save()}>Save</Button>
        </div>
      </div>

      {draft ? (
        <div className="flex flex-col md:flex-row">
          <nav aria-label="Sections" className="flex shrink-0 gap-1 overflow-x-auto p-3 md:w-56 md:flex-col">
            {SECTIONS.map(({ id, title }) => (
              <button
                key={id}
                type="button"
                aria-current={id === section.id ? "true" : undefined}
                onClick={() => setSectionId(id)}
                className={clx(
                  "txt-compact-small-plus whitespace-nowrap rounded-md px-3 py-2 text-left",
                  id === section.id ? "bg-ui-bg-base-pressed" : "text-ui-fg-subtle hover:bg-ui-bg-base-hover"
                )}
              >
                {title}
              </button>
            ))}
          </nav>
          <section aria-label={section.title} className="flex min-w-0 flex-1 flex-col gap-y-6 px-6 py-5 md:border-l">
            <div>
              <Heading level="h2">{section.title}</Heading>
              <Text size="small" className="text-ui-fg-subtle">{section.text}</Text>
            </div>
            <div className="flex max-w-2xl flex-col gap-y-6">
              {section.fields.map((field) => (
                <FieldInput
                  key={field.path}
                  field={field}
                  value={readPath(draft, field.path)}
                  onChange={(value) => setDraft((current) => current && writePath(current, field.path, value))}
                />
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="flex items-center gap-x-3 px-6 py-8">
          <Text size="small" className="text-ui-fg-subtle">{failed ?? "Loading…"}</Text>
          {failed ? <Button size="small" variant="secondary" onClick={load}>Try again</Button> : null}
        </div>
      )}
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Store Front Assets",
  icon: BuildingStorefront,
  rank: 1,
})

export default StoreFrontAssetsPage
