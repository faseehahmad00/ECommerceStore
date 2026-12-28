import { withStore } from "../../lib/store-context"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Swatch } from "@medusajs/icons"
import { Badge, Button, Container, Heading, Switch, Text, toast } from "@medusajs/ui"
import { useCallback, useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import type { SocialTemplateType } from "../../../modules/social-media/builtin/types"
import { errorText, listTemplates, saveTemplate, type SocialTemplate } from "../../lib/social/api"
import { starter } from "../../lib/social/fields"
import { samplePicture } from "../../lib/social/sample-image"
import { useImage } from "../../lib/social/template-gallery"

const GROUPS: { type: SocialTemplateType; title: string; about: string; add: string }[] = [
  { type: "product", title: "Product templates", about: "Used for images of a single product.", add: "New product template" },
  { type: "multi", title: "Multi-product templates", about: "Used for one image with several products.", add: "New multi-product template" },
  { type: "promo", title: "Promo templates", about: "Used for images of a discount code.", add: "New promo template" },
]

const Card = ({
  template,
  delay,
  onToggle,
}: {
  template: SocialTemplate
  delay: number
  onToggle: (active: boolean) => void
}) => {
  const { url, error } = useImage(() => samplePicture(template, "en"), template.id, delay)
  return (
    <div className="flex flex-col gap-y-2">
      <Link
        to={`/social-templates/${template.id}`}
        aria-label={`Edit ${template.name}`}
        className="bg-ui-bg-subtle shadow-borders-base hover:shadow-borders-interactive-with-active block aspect-[4/5] overflow-hidden rounded-lg"
      >
        {url ? <img src={url} alt="" className="h-full w-full" /> : null}
        {error ? <Text size="small" className="text-ui-fg-error p-3">{error}</Text> : null}
      </Link>
      <div className="flex items-center justify-between gap-x-2">
        <Text size="small" weight="plus" className="min-w-0 truncate">{template.name}</Text>
        <Switch
          size="small"
          checked={template.is_active}
          aria-label={`Use ${template.name}`}
          onCheckedChange={onToggle}
        />
      </div>
    </div>
  )
}

const SocialTemplatesPage = () => {
  const [templates, setTemplates] = useState<SocialTemplate[] | null>(null)
  const [adding, setAdding] = useState<SocialTemplateType | null>(null)
  const navigate = useNavigate()

  const load = useCallback(
    () => listTemplates().then(setTemplates, (error) => toast.error(errorText(error))),
    []
  )
  useEffect(() => {
    void load()
  }, [load])

  const toggle = async (template: SocialTemplate, is_active: boolean) => {
    const set = (value: boolean) =>
      setTemplates((current) =>
        (current ?? []).map((item) => (item.id === template.id ? { ...item, is_active: value } : item))
      )
    set(is_active)
    try {
      await saveTemplate(template.id, { is_active })
    } catch (error) {
      set(!is_active)
      toast.error(errorText(error))
    }
  }

  const add = async (type: SocialTemplateType) => {
    setAdding(type)
    try {
      // Off until it is ready, so an unfinished design is never offered.
      const template = await saveTemplate(null, {
        ...starter(type),
        name: GROUPS.find((group) => group.type === type)!.add,
        type,
        is_active: false,
      })
      navigate(`/social-templates/${template.id}`)
    } catch (error) {
      toast.error(errorText(error))
      setAdding(null)
    }
  }

  return (
    <div className="flex flex-col gap-y-3">
      <Container className="px-6 py-4">
        <Heading level="h1">Templates</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          The designs for social media images. Each one is HTML with fields for the product or discount, in English
          and Urdu. Switched-off templates stay here but aren&apos;t offered when you make an image.
        </Text>
      </Container>
      {GROUPS.map(({ type, title, about, add: label }) => {
        const items = (templates ?? []).filter((template) => template.type === type)
        return (
          <Container key={type} className="divide-y p-0">
            <div className="flex items-center justify-between gap-x-4 px-6 py-4">
              <div>
                <Heading level="h2">
                  {title} <Badge size="2xsmall">{items.length}</Badge>
                </Heading>
                <Text size="small" className="text-ui-fg-subtle">{about}</Text>
              </div>
              <Button size="small" variant="secondary" isLoading={adding === type} onClick={() => void add(type)}>
                {label}
              </Button>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-5 px-6 py-5">
              {templates === null ? <Text size="small" className="text-ui-fg-subtle">Loading…</Text> : null}
              {items.map((template, index) => (
                <Card
                  key={template.id}
                  template={template}
                  delay={index * 60}
                  onToggle={(active) => void toggle(template, active)}
                />
              ))}
            </div>
          </Container>
        )
      })}
    </div>
  )
}

export const config = defineRouteConfig({ label: "Templates", icon: Swatch })

const Page = withStore(SocialTemplatesPage)

export default Page
