import { withStore } from "../../../lib/store-context"
import {
  Button,
  Container,
  Heading,
  Input,
  Label,
  Select,
  Switch,
  Text,
  Textarea,
  clx,
  toast,
  usePrompt,
} from "@medusajs/ui"
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import type { SocialTemplateType } from "../../../../modules/social-media/builtin/types"
import {
  deleteTemplate,
  errorText,
  getTemplate,
  resetTemplate,
  saveTemplate,
  type SocialTemplate,
} from "../../../lib/social/api"
import { FONTS } from "../../../lib/social/assets"
import { CAPTION_FIELDS, FACEBOOK_FIELD, FIELDS, imageFields, knownFields, type Field } from "../../../lib/social/fields"
import { checkTemplate } from "../../../lib/social/fill-template"
import { SITES } from "../../../lib/social/make-image"
import { SAMPLES, sampleCaption, samplePicture } from "../../../lib/social/sample-image"
import { SIZES, type SizeId } from "../../../lib/social/sizes"
import { Preview } from "../../../lib/social/template-gallery"
import { TemplateHistory } from "../../../lib/social/template-history"
import { TemplateImagesPanel } from "../../../lib/social/template-images"

type Code = "html_en" | "html_ur" | "css" | "caption_en" | "caption_ur"

const TABS: { id: Code; label: string }[] = [
  { id: "html_en", label: "English HTML" },
  { id: "html_ur", label: "Urdu HTML" },
  { id: "css", label: "Styles (CSS)" },
  { id: "caption_en", label: "English caption" },
  { id: "caption_ur", label: "Urdu caption" },
]

const editable = ({ name, type, html_en, html_ur, css, caption_en, caption_ur, images, is_active }: SocialTemplate) => ({
  name,
  type,
  html_en,
  html_ur,
  css,
  caption_en,
  caption_ur,
  images,
  is_active,
})

/** The caption as it comes out, for both sites. */
const CaptionPreview = ({
  template,
  language,
  sample,
}: {
  template: SocialTemplate
  language: "en" | "ur"
  sample: string
}) => {
  const [texts, setTexts] = useState<string[]>([])
  const code = language === "ur" ? template.caption_ur : template.caption_en
  useEffect(() => {
    let stale = false
    Promise.all(SITES.map(({ id }) => sampleCaption(template, language, sample, id))).then(
      (next) => !stale && setTexts(next),
      (error) => toast.error(errorText(error))
    )
    return () => {
      stale = true
    }
  }, [code, template.type, language, sample])
  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      {SITES.map(({ id, label }, index) => (
        <div key={id} className="min-w-0 flex-1">
          <Text size="small" weight="plus">{label} caption</Text>
          <p
            lang={language}
            dir={language === "ur" ? "rtl" : "ltr"}
            className="bg-ui-bg-subtle txt-small mt-1 whitespace-pre-wrap break-words rounded-lg p-3"
          >
            {texts[index]}
          </p>
        </div>
      ))}
    </div>
  )
}

const TemplateEditorPage = () => {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const confirm = usePrompt()
  const [saved, setSaved] = useState<SocialTemplate | null>(null)
  const [draft, setDraft] = useState<SocialTemplate | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [tab, setTab] = useState<Code>("html_en")
  const [sample, setSample] = useState("simple")
  const [busy, setBusy] = useState<string | null>(null)
  const [size, setSize] = useState<SizeId>("post")
  const [history, setHistory] = useState(false)
  const editor = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    setDraft(null)
    getTemplate(id).then(
      (template) => {
        setSaved(template)
        setDraft(template)
      },
      (error) => setFailed(errorText(error))
    )
  }, [id])

  const changed = useMemo(
    () => Boolean(saved && draft) && JSON.stringify(editable(saved!)) !== JSON.stringify(editable(draft!)),
    [saved, draft]
  )

  useEffect(() => {
    if (!changed) {
      return
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [changed])

  if (!draft || !saved) {
    return (
      <Container className="px-6 py-4">
        <Text size="small" className="text-ui-fg-subtle">{failed ?? "Loading…"}</Text>
      </Container>
    )
  }

  const set = (part: Partial<SocialTemplate>) => setDraft({ ...draft, ...part })

  const run = async (name: string, action: () => Promise<void>) => {
    setBusy(name)
    try {
      await action()
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setBusy(null)
    }
  }

  const save = () =>
    run("save", async () => {
      const template = await saveTemplate(id, editable(draft))
      setSaved(template)
      setDraft(template)
      toast.success("Template saved")
    })

  const copy = () =>
    run("copy", async () => {
      const template = await saveTemplate(null, {
        ...editable(draft),
        name: `${draft.name} copy`,
        is_active: false,
      })
      toast.success("Copy made. It's switched off until you turn it on.")
      setSaved(null)
      navigate(`/social-templates/${template.id}`)
    })

  const reset = async () => {
    const yes = await confirm({
      title: "Go back to the original design?",
      description: "Your changes stay in History, so you can bring them back.",
      confirmText: "Go back to original",
      cancelText: "Keep my changes",
    })
    if (yes) {
      await run("reset", async () => {
        const template = await resetTemplate(id)
        setSaved(template)
        setDraft(template)
        toast.success("Back to the original design")
      })
    }
  }

  const remove = async () => {
    const yes = await confirm({
      title: `Delete ${saved.name}?`,
      description: "It can't be brought back. To keep it but stop offering it, switch it off instead.",
      confirmText: "Delete template",
      cancelText: "Cancel",
    })
    if (yes) {
      await run("delete", async () => {
        await deleteTemplate(id)
        toast.success("Template deleted")
        navigate("/social-templates")
      })
    }
  }

  const insert = (text: string) => {
    const area = editor.current
    const code = draft[tab]
    const from = area?.selectionStart ?? code.length
    const to = area?.selectionEnd ?? from
    set({ [tab]: code.slice(0, from) + text + code.slice(to) })
    requestAnimationFrame(() => {
      area?.focus()
      area?.setSelectionRange(from + text.length, from + text.length)
    })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "s") {
      event.preventDefault()
      if (changed) {
        void save()
      }
    }
  }

  const isCaption = tab === "caption_en" || tab === "caption_ur"
  const captionFields = [...FIELDS[draft.type], ...CAPTION_FIELDS[draft.type], FACEBOOK_FIELD]
  const problems = TABS.filter(({ id: code }) => code !== "css").flatMap(({ id: code, label }) =>
    checkTemplate(
      draft[code],
      code.startsWith("caption")
        ? captionFields.map((field) => field.name)
        : knownFields(draft.type, draft.images)
    ).map((text) => `${label}: ${text}`)
  )

  const fieldButtons = (fields: Field[]) => (
    <div className="flex flex-wrap gap-2">
      {fields.map(({ name, about, insert: text }) => (
        <button
          key={name}
          type="button"
          title={about}
          onClick={() => insert(text ?? `{{${name}}}`)}
          className="bg-ui-bg-component shadow-borders-base hover:bg-ui-bg-component-hover txt-compact-xsmall rounded px-2 py-1"
        >
          <span className="font-mono">{name}</span>
          <span className="text-ui-fg-subtle ml-2">{about}</span>
        </button>
      ))}
    </div>
  )

  return (
    <div className="flex flex-col gap-y-3">
      <Container className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div>
          <Link
            to="/social-templates"
            className="txt-small text-ui-fg-interactive"
            onClick={(event) => {
              if (changed && !window.confirm("Leave without saving your changes?")) {
                event.preventDefault()
              }
            }}
          >
            All templates
          </Link>
          <Heading level="h1">{saved.name}</Heading>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="small" variant="transparent" disabled={busy !== null} onClick={() => void remove()}>Delete</Button>
          {saved.builtin_key ? (
            <Button size="small" variant="secondary" disabled={busy !== null} onClick={() => void reset()}>
              Reset to original
            </Button>
          ) : null}
          <Button size="small" variant="secondary" disabled={busy !== null} onClick={() => setHistory(true)}>
            History
          </Button>
          <Button size="small" variant="secondary" isLoading={busy === "copy"} disabled={busy !== null} onClick={() => void copy()}>
            Make a copy
          </Button>
          <Button size="small" isLoading={busy === "save"} disabled={!changed || !draft.name.trim() || busy !== null} onClick={() => void save()}>
            Save
          </Button>
        </div>
      </Container>

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Container className="flex flex-col gap-y-5 px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-[1fr_160px_auto]">
            <div className="flex flex-col gap-y-1">
              <Label size="small" htmlFor="template-name">Name</Label>
              <Input id="template-name" value={draft.name} maxLength={120} onChange={(event) => set({ name: event.target.value })} />
            </div>
            <div className="flex flex-col gap-y-1">
              <Label size="small" htmlFor="template-type">Used for</Label>
              <Select
                value={draft.type}
                onValueChange={(type) => {
                  set({ type: type as SocialTemplateType })
                  setSample("simple")
                }}
              >
                <Select.Trigger id="template-type"><Select.Value /></Select.Trigger>
                <Select.Content>
                  <Select.Item value="product">Product</Select.Item>
                  <Select.Item value="multi">Several products</Select.Item>
                  <Select.Item value="promo">Promo</Select.Item>
                </Select.Content>
              </Select>
            </div>
            <div className="flex flex-col gap-y-2">
              <Label size="small" htmlFor="template-active">In use</Label>
              <Switch id="template-active" checked={draft.is_active} onCheckedChange={(is_active) => set({ is_active })} />
            </div>
          </div>

          <TemplateImagesPanel
            template={draft}
            onChange={(change) =>
              setDraft((current) => {
                if (!current) {
                  return current
                }
                const images = change(current.images ?? {})
                return { ...current, images: Object.keys(images).length ? images : null }
              })
            }
          />

          <div className="flex flex-col gap-y-2">
            <div className="flex gap-2" role="tablist" aria-label="Template code">
              {TABS.map(({ id: code, label }) => (
                <button
                  key={code}
                  type="button"
                  role="tab"
                  id={`tab-${code}`}
                  aria-selected={tab === code}
                  aria-controls="template-code"
                  onClick={() => setTab(code)}
                  className={clx("txt-compact-small-plus rounded-md px-3 py-1.5", tab === code ? "bg-ui-bg-base-pressed" : "text-ui-fg-subtle hover:bg-ui-bg-base-hover")}
                >
                  {label}
                </button>
              ))}
            </div>
            <Textarea
              key={tab}
              ref={editor}
              id="template-code"
              aria-labelledby={`tab-${tab}`}
              dir={tab === "caption_ur" ? "rtl" : "ltr"}
              spellCheck={false}
              wrap="off"
              value={draft[tab]}
              onChange={(event) => set({ [tab]: event.target.value })}
              onKeyDown={onKeyDown}
              className="h-[560px] resize-y whitespace-pre font-mono text-xs leading-5"
            />
            {problems.map((problem) => (
              <Text key={problem} size="small" className="text-ui-fg-error">{problem}</Text>
            ))}
          </div>

          {tab === "css" ? (
            <Text size="small" className="text-ui-fg-subtle">
              Fonts you can use: {Object.keys(FONTS).join(", ")}. A post is 1080 by 1350 pixels. Square and story images
              show the same design with more space around it, unless the styles have rules that start with{" "}
              <code>section[data-size=square]</code> or <code>section[data-size=story]</code>.
            </Text>
          ) : isCaption ? (
            <div className="flex flex-col gap-y-2">
              <Text size="small" weight="plus">Fields</Text>
              <Text size="small" className="text-ui-fg-subtle">
                Click one to add it where your cursor is. A caption is plain text.
              </Text>
              {fieldButtons(captionFields.filter(({ name }) => !name.startsWith("photo") && !name.startsWith("calendar")))}
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-y-2">
                <Text size="small" weight="plus">Fields</Text>
                <Text size="small" className="text-ui-fg-subtle">Click one to add it where your cursor is.</Text>
                {fieldButtons(FIELDS[draft.type])}
              </div>
              <div className="flex flex-col gap-y-2">
                <Text size="small" weight="plus">Pictures</Text>
                {fieldButtons(imageFields(draft.images))}
              </div>
              <div className="txt-small text-ui-fg-subtle">
                <Text size="small" weight="plus" className="text-ui-fg-base">Text that must fit</Text>
                <ul className="list-disc pl-5">
                  <li><code>data-shrink=&quot;44&quot;</code> makes text smaller, down to 44 pixels, until it fits its box.</li>
                  <li><code>data-fit</code> with <code>data-sample=&quot;SAVE5&quot;</code> around a field keeps longer text as wide as the sample.</li>
                </ul>
              </div>
            </>
          )}
        </Container>

        <Container className="flex flex-col gap-y-4 px-6 py-5 xl:sticky xl:top-3">
          <div className="flex items-center justify-between gap-x-3">
            <Heading level="h2">Preview</Heading>
            <div className="flex w-96 gap-x-2">
              <Select size="small" value={size} onValueChange={(value) => setSize(value as SizeId)}>
                <Select.Trigger aria-label="Preview size"><Select.Value /></Select.Trigger>
                <Select.Content>
                  {SIZES.map(({ id: value, label }) => (
                    <Select.Item key={value} value={value}>{label}</Select.Item>
                  ))}
                </Select.Content>
              </Select>
              <Select size="small" value={sample} onValueChange={setSample}>
                <Select.Trigger aria-label="Preview with"><Select.Value /></Select.Trigger>
                <Select.Content>
                  {SAMPLES[draft.type].map(({ id: value, label }) => (
                    <Select.Item key={value} value={value}>{label}</Select.Item>
                  ))}
                </Select.Content>
              </Select>
            </div>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row">
            {(["en", "ur"] as const).map((language) => (
              <Preview
                key={language}
                label={language === "en" ? "English" : "Urdu"}
                delay={400}
                renderKey={[draft.type, sample, size, draft.css, JSON.stringify(draft.images), language === "en" ? draft.html_en : draft.html_ur].join("\u0000")}
                render={() => samplePicture(draft, language, sample, size)}
                size={size}
              />
            ))}
          </div>
          {isCaption ? (
            <CaptionPreview key={tab} template={draft} language={tab === "caption_ur" ? "ur" : "en"} sample={sample} />
          ) : null}
        </Container>
      </div>
      {history ? (
        <TemplateHistory
          template={saved}
          onClose={() => setHistory(false)}
          onRestored={(template) => {
            setSaved(template)
            setDraft(template)
            setHistory(false)
          }}
        />
      ) : null}
    </div>
  )
}

const Page = withStore(TemplateEditorPage)

export default Page
