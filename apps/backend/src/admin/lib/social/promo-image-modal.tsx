import { Alert, Button, FocusModal, Heading, Text, toast } from "@medusajs/ui"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import type { PromotionPost } from "../../../lib/promotion-post"
import { downloadBlob, errorText, getPromotionPost, listTemplates, type SocialTemplate } from "./api"
import type { Language } from "./fill-template"
import { Captions } from "./captions"
import { LANGUAGES, makeCaption, makeImage } from "./make-image"
import { promoProblem, promoValues } from "./promo-values"
import { PreviewSize, SizePicker, useSizes } from "./size-picker"
import { imageFile, type SizeId } from "./sizes"
import { Preview, TemplateGallery } from "./template-gallery"
import { zipFiles } from "./zip"

const REMEMBER = "store-social-promo-template"

/** Choose a promo design and download it with this discount's own details. */
export const PromoImageModal = ({
  promotionId,
  onClose,
}: {
  promotionId: string
  onClose: () => void
}) => {
  const [facts, setFacts] = useState<PromotionPost | null>(null)
  const [templates, setTemplates] = useState<SocialTemplate[] | null>(null)
  const [templateId, setTemplateId] = useState<string | null>(null)
  const [busy, setBusy] = useState<Language | null>(null)
  const [sizes, setSizes] = useSizes()
  const [previewSize, setPreviewSize] = useState<SizeId>("post")
  const shownSize = sizes.includes(previewSize) ? previewSize : sizes[0] ?? "post"

  const problem = (template: SocialTemplate, promotion = facts) =>
    promotion ? promoProblem(template, promotion) : null

  useEffect(() => {
    Promise.all([getPromotionPost(promotionId), listTemplates("promo", true)]).then(
      ([promotion, items]) => {
        const usable = items.filter((item) => !problem(item, promotion))
        const last = localStorage.getItem(REMEMBER)
        setFacts(promotion)
        setTemplates(items)
        setTemplateId((usable.find((item) => item.id === last) ?? usable[0])?.id ?? null)
      },
      (error) => toast.error(errorText(error))
    )
  }, [promotionId])

  const template = templates?.find((item) => item.id === templateId) ?? null

  const download = async (language: Language) => {
    if (!template || !facts) {
      return
    }
    setBusy(language)
    try {
      const design = template.name.toLowerCase().replace(/\([^)]*\)/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
      const name = `${facts.code.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${design || "promo"}`
      const files: { name: string; blob: Blob }[] = []
      for (const size of sizes) {
        files.push({
          name: imageFile(name, language, size),
          blob: await makeImage(template, promoValues(facts, language), language, size),
        })
      }
      if (files.length === 1) {
        downloadBlob(files[0].blob, files[0].name)
      } else {
        downloadBlob(await zipFiles(files), `${name}-${language}.zip`)
      }
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setBusy(null)
    }
  }

  return (
    <FocusModal open onOpenChange={(open) => !open && onClose()}>
      <FocusModal.Content>
        <FocusModal.Header>
          <div className="flex items-center justify-end gap-x-2">
            {LANGUAGES.map(({ id, label }) => (
              <Button
                key={id}
                size="small"
                isLoading={busy === id}
                disabled={!template || !sizes.length || busy !== null}
                onClick={() => void download(id)}
              >
                Download {label}
              </Button>
            ))}
          </div>
        </FocusModal.Header>
        <FocusModal.Body className="overflow-y-auto">
          <div className="mx-auto grid w-full max-w-6xl gap-8 p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <div className="flex flex-col gap-y-6">
              <div>
                <FocusModal.Title asChild>
                  <Heading>{facts ? `${facts.code}, ${facts.offer} off` : "Promo image"}</Heading>
                </FocusModal.Title>
                <FocusModal.Description asChild>
                  <Text size="small" className="text-ui-fg-subtle">
                    The code, discount, end date and conditions come from this discount.
                  </Text>
                </FocusModal.Description>
              </div>
              {facts?.warnings.map((warning) => (
                <Alert key={warning} variant="warning">{warning}</Alert>
              ))}
              {facts?.conditions.en.length ? (
                <div>
                  <Text size="small" weight="plus">Conditions on the image</Text>
                  <ul className="txt-small text-ui-fg-subtle list-disc pl-5">
                    {facts.conditions.en.map((line) => <li key={line}>{line}</li>)}
                  </ul>
                </div>
              ) : null}
              <SizePicker sizes={sizes} onChange={setSizes} />
              {templates && !templates.length ? (
                <Text size="small" className="text-ui-fg-subtle">
                  No promo template is switched on. <Link className="text-ui-fg-interactive" to="/social-templates">Open Templates</Link>
                </Text>
              ) : null}
              {facts ? (
                <TemplateGallery
                  templates={templates ?? []}
                  selected={templateId}
                  onSelect={(id) => {
                    setTemplateId(id)
                    localStorage.setItem(REMEMBER, id)
                  }}
                  renderKey={promotionId}
                  render={(item) => makeImage(item, promoValues(facts, "en"), "en")}
                  unavailable={problem}
                />
              ) : (
                <Text size="small" className="text-ui-fg-subtle">Loading…</Text>
              )}
            </div>
            <div className="flex flex-col gap-y-4">
              <PreviewSize sizes={sizes} size={shownSize} onChange={setPreviewSize} />
              <div className="flex flex-col gap-4 sm:flex-row">
                {LANGUAGES.map(({ id, label }) => (
                  <Preview
                    key={id}
                    label={label}
                    size={shownSize}
                    renderKey={`${templateId}:${shownSize}`}
                    render={
                      template && facts
                        ? () => makeImage(template, promoValues(facts, id), id, shownSize)
                        : null
                    }
                  />
                ))}
              </div>
              {template && facts ? (
                <Captions
                  languages={["en", "ur"]}
                  caption={(language, site) =>
                    makeCaption(template, promoValues(facts, language), language, site)
                  }
                />
              ) : null}
            </div>
          </div>
        </FocusModal.Body>
      </FocusModal.Content>
    </FocusModal>
  )
}
