import { Badge, Button, Checkbox, FocusModal, Heading, Input, Label, Select, Text, clx, toast } from "@medusajs/ui"
import { useEffect, useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import type { SocialProductWords } from "../../../modules/social-media/types"
import {
  downloadBlob,
  errorText,
  listTemplates,
  saveWords,
  setPosted,
  type SocialProduct,
  type SocialTemplate,
} from "./api"
import { Captions } from "./captions"
import type { Language } from "./fill-template"
import { groupProducts } from "./group"
import {
  LANGUAGES,
  SITES,
  defaultHeading,
  makeCaption,
  makeImage,
  postProblem,
  productPhoto,
  productPost,
} from "./make-image"
import { multiValues, productValues, type ProductPost } from "./product-text"
import { PreviewSize, SizePicker, useSizes } from "./size-picker"
import { imageFile, type SizeId } from "./sizes"
import { Preview, TemplateGallery } from "./template-gallery"
import { fmtMoney, storeToday } from "../store-context"
import { zipFiles } from "./zip"

const ALL_SIZES = "all"
const MOST = [2, 3, 4, 6]
const remember = (mode: Mode) => `store-social-${mode}-template`
const NO_PHOTO = { src: "", className: "" }

/** One image per product, or several products in one image. */
type Mode = "product" | "multi"
type Result = { products: string[]; images: number; skipped: string[] }

/** Choose a template, check the image, download it: for one product or many. */
export const ProductImageModal = ({
  products,
  onClose,
  onChange,
}: {
  products: SocialProduct[]
  onClose: () => void
  onChange: () => void
}) => {
  const [mode, setMode] = useState<Mode>("product")
  const [most, setMost] = useState(4)
  const [headings, setHeadings] = useState<Partial<Record<Language, string>>>({})
  const [templates, setTemplates] = useState<SocialTemplate[] | null>(null)
  const [chosen, setChosen] = useState<Partial<Record<Mode, string>>>({})
  const [languages, setLanguages] = useState<Language[]>(["en", "ur"])
  const [sizes, setSizes] = useSizes()
  const [previewSize, setPreviewSize] = useState<SizeId>("post")
  const [index, setIndex] = useState(0)
  const [pack, setPack] = useState(ALL_SIZES)
  const [edits, setEdits] = useState<Partial<Record<Language, ProductPost>>>({})
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [marking, setMarking] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(products[0].words)
  const cancelled = useRef(false)
  const photos = useRef(new Map<string, ReturnType<typeof productPhoto>>())

  const single = products.length === 1
  // What each image shows: one product, or a group of them.
  const groups = useMemo(
    () => (mode === "multi" ? groupProducts(products, most) : products.map((product) => [product])),
    [mode, most, products]
  )
  const at = Math.min(index, groups.length - 1)
  const group = groups[at]
  const product = products[0]
  const offered = (templates ?? []).filter((item) => item.type === mode)
  const template = offered.find((item) => item.id === chosen[mode]) ?? offered[0] ?? null
  const shownSize = sizes.includes(previewSize) ? previewSize : sizes[0] ?? "post"

  useEffect(() => {
    listTemplates(undefined, true).then(setTemplates, (error) => toast.error(errorText(error)))
    setChosen({
      product: localStorage.getItem(remember("product")) ?? undefined,
      multi: localStorage.getItem(remember("multi")) ?? undefined,
    })
    return () => {
      cancelled.current = true
    }
  }, [])

  const photoOf = (item: SocialProduct) => {
    let photo = photos.current.get(item.id)
    if (!photo) {
      photo = productPhoto(item)
      photos.current.set(item.id, photo)
    }
    return photo
  }

  const post = (item: SocialProduct, language: Language): ProductPost =>
    single
      ? edits[language] ??
        productPost({ ...item, words: saved }, language, pack === ALL_SIZES ? null : pack)
      : productPost(item, language)
  const change = (language: Language, part: Partial<ProductPost>) =>
    setEdits((current) => ({ ...current, [language]: { ...post(product, language), ...part } }))

  const headingOf = (items: SocialProduct[], language: Language) =>
    headings[language]?.trim() || defaultHeading(items, language)

  /** Why these products can't be shown in this language, or null. */
  const problemOf = (items: SocialProduct[], language: Language) => {
    for (const item of items) {
      const problem = postProblem(post(item, language), language)
      if (problem) {
        return items.length > 1 ? `${item.title}: ${problem}` : problem
      }
    }
    return null
  }

  const valuesOf = (
    items: SocialProduct[],
    language: Language,
    pictures: Awaited<ReturnType<typeof productPhoto>>[]
  ) =>
    mode === "multi"
      ? multiValues(
          headingOf(items, language),
          items.map((item, i) => ({ post: post(item, language), photo: pictures[i] ?? NO_PHOTO })),
          language
        )
      : productValues(post(items[0], language), pictures[0] ?? NO_PHOTO, language)

  const makeGroup = async (
    design: SocialTemplate,
    items: SocialProduct[],
    language: Language,
    size: SizeId
  ) => {
    const problem = problemOf(items, language)
    if (problem) {
      throw new Error(problem)
    }
    const pictures = await Promise.all(
      items.map((item) =>
        photoOf(item).catch((error: unknown) => {
          throw new Error(items.length > 1 ? `${item.title}: ${errorText(error)}` : errorText(error))
        })
      )
    )
    return makeImage(design, valuesOf(items, language, pictures), language, size)
  }

  const captionOf = (items: SocialProduct[], language: Language, site: (typeof SITES)[number]["id"]) =>
    !template || problemOf(items, language)
      ? null
      : makeCaption(template, valuesOf(items, language, []), language, site)

  const contentKey = JSON.stringify([mode, group.map((item) => item.id), pack, edits, saved, headings])

  const download = async () => {
    if (!template) {
      return
    }
    cancelled.current = false
    setResult(null)
    setProgress({ done: 0, total: groups.length })
    const files: { name: string; blob: Blob }[] = []
    const captions: string[] = []
    const made = new Set<string>()
    const skipped: string[] = []
    const today = storeToday()
    try {
      for (const [i, items] of groups.entries()) {
        const name = mode === "multi" ? `products-${i + 1}` : items[0].handle
        const title = mode === "multi" ? `Image ${i + 1}` : items[0].title
        let complete = true
        for (const language of languages) {
          const label = LANGUAGES.find(({ id }) => id === language)!.label
          try {
            // A set is kept only when every size of it could be made.
            const set: typeof files = []
            for (const size of sizes) {
              if (cancelled.current) {
                return
              }
              set.push({
                name: imageFile(name, language, size),
                blob: await makeGroup(template, items, language, size),
              })
            }
            files.push(...set)
            for (const site of SITES) {
              captions.push(
                `===== ${name}-${language}, ${site.label} =====\n\n${captionOf(items, language, site.id)}\n`
              )
            }
          } catch (error) {
            complete = false
            skipped.push(`${title} (${label}): ${errorText(error)}`)
          }
        }
        // Only a product with every chosen language can be marked as posted.
        if (complete) {
          items.forEach((item) => made.add(item.id))
        }
        if (!single) {
          items.forEach((item) => photos.current.delete(item.id))
        }
        setProgress({ done: i + 1, total: groups.length })
      }
      if (cancelled.current) {
        return
      }
      const images = files.length
      if (images === 1) {
        downloadBlob(files[0].blob, files[0].name)
      } else if (images) {
        files.push({
          name: "captions.txt",
          // The mark at the start makes Windows read the Urdu correctly.
          blob: new Blob(["\ufeff", captions.join("\n")], { type: "text/plain" }),
        })
        downloadBlob(
          await zipFiles(files),
          single ? `${product.handle}.zip` : `social-images-${today}.zip`
        )
      }
      setResult({ products: [...made], images, skipped })
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setProgress(null)
    }
  }

  const markPosted = async () => {
    if (!result) {
      return
    }
    setMarking(true)
    try {
      await setPosted(result.products, true)
      toast.success(
        result.products.length === 1
          ? "Marked as posted"
          : `${result.products.length} products marked as posted`
      )
      onChange()
      onClose()
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setMarking(false)
    }
  }

  const keepWords = async (words: SocialProductWords | null) => {
    setSaving(true)
    try {
      await saveWords(product.id, words)
      setSaved(words)
      setEdits({})
      toast.success(words ? "Words saved for this product" : "Back to the store's own words")
      onChange()
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setSaving(false)
    }
  }
  const saveEdits = () => {
    const only = ({ title, brand, pack: text }: ProductPost) => ({ title, brand, pack: text })
    const next = { ...saved }
    for (const { id } of LANGUAGES) {
      const words = edits[id]
      if (words) {
        // One size's pack isn't the product's pack.
        next[id] =
          pack === ALL_SIZES
            ? only(words)
            : { ...only(words), pack: productPost({ ...product, words: saved }, id).pack }
      }
    }
    return keepWords(next)
  }

  const chooseMode = (next: Mode) => {
    setMode(next)
    setIndex(0)
    setResult(null)
  }

  /** The language whose heading was left alone when the other one was changed. */
  const typed = LANGUAGES.filter(({ id }) => languages.includes(id) && headings[id]?.trim())
  const unmatched =
    typed.length === 1 ? LANGUAGES.find(({ id }) => languages.includes(id) && id !== typed[0].id) : undefined

  const imageCount = groups.length * languages.length * sizes.length

  return (
    <FocusModal open onOpenChange={(open) => !open && onClose()}>
      <FocusModal.Content>
        <FocusModal.Header>
          <div className="flex items-center justify-end gap-x-2">
            {progress ? (
              <Button size="small" variant="secondary" onClick={() => { cancelled.current = true }}>
                Cancel
              </Button>
            ) : null}
            <Button
              size="small"
              onClick={() => void download()}
              isLoading={Boolean(progress)}
              disabled={!template || !imageCount}
            >
              {imageCount > 1 ? `Download ${imageCount} images` : "Download image"}
            </Button>
          </div>
        </FocusModal.Header>
        <FocusModal.Body className="overflow-y-auto">
          <div className="mx-auto grid w-full max-w-6xl gap-8 p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <div className="flex flex-col gap-y-6">
              <div>
                <FocusModal.Title asChild>
                  <Heading>{single ? product.title : `${products.length} products`}</Heading>
                </FocusModal.Title>
                <FocusModal.Description asChild>
                  <Text size="small" className="text-ui-fg-subtle">
                    Choose a template, language and size, then download.
                  </Text>
                </FocusModal.Description>
              </div>

              {result ? (
                <div className="bg-ui-bg-subtle flex flex-col gap-y-3 rounded-lg p-4" role="status">
                  <Text size="small" weight="plus">
                    {result.images === 1 ? "1 image downloaded" : `${result.images} images downloaded${result.images ? ", with captions.txt" : ""}`}
                  </Text>
                  {result.skipped.length ? (
                    <div>
                      <Text size="small" className="text-ui-fg-error">
                        {result.skipped.length} not made:
                      </Text>
                      <ul className="text-ui-fg-subtle txt-small max-h-40 list-disc overflow-y-auto pl-5">
                        {result.skipped.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {result.products.length ? (
                    <div>
                      <Button size="small" variant="secondary" isLoading={marking} onClick={() => void markPosted()}>
                        Mark as posted
                      </Button>
                      {result.skipped.length ? (
                        <Text size="xsmall" className="text-ui-fg-subtle mt-1">
                          Only the {result.products.length === 1 ? "product" : `${result.products.length} products`} with every image made.
                        </Text>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {progress ? (
                <Text size="small" role="status">
                  {progress.done} of {progress.total} done. Keep this page open.
                </Text>
              ) : null}

              {!single ? (
                <section className="flex flex-col gap-y-3">
                  <Text weight="plus" size="small">Make</Text>
                  <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Make">
                    {([
                      ["product", "One image per product"],
                      ["multi", "Several products in one image"],
                    ] as const).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={mode === id}
                        disabled={Boolean(progress)}
                        onClick={() => chooseMode(id)}
                        className={clx(
                          "txt-compact-small-plus rounded-md px-3 py-2",
                          mode === id ? "shadow-borders-interactive-with-active" : "shadow-borders-base"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {mode === "multi" ? (
                    <div className="flex flex-col gap-y-2">
                      <div className="grid grid-cols-[130px_1fr] items-center gap-x-3 gap-y-2">
                        <Label size="small" htmlFor="most">Most per image</Label>
                        <Select
                          size="small"
                          value={String(most)}
                          onValueChange={(value) => {
                            setMost(Number(value))
                            setIndex(0)
                          }}
                        >
                          <Select.Trigger id="most"><Select.Value /></Select.Trigger>
                          <Select.Content>
                            {MOST.map((count) => (
                              <Select.Item key={count} value={String(count)}>{count} products</Select.Item>
                            ))}
                          </Select.Content>
                        </Select>
                        {LANGUAGES.filter(({ id }) => languages.includes(id)).map(({ id, label }) => (
                          <div key={id} className="contents">
                            <Label size="small" htmlFor={`heading-${id}`}>{label} heading</Label>
                            <Input
                              id={`heading-${id}`}
                              size="small"
                              lang={id}
                              dir={id === "ur" ? "rtl" : "ltr"}
                              maxLength={60}
                              value={headings[id] ?? ""}
                              placeholder={defaultHeading(group, id)}
                              onChange={(event) =>
                                setHeadings((current) => ({ ...current, [id]: event.target.value }))
                              }
                            />
                          </div>
                        ))}
                      </div>
                      {unmatched ? (
                        <Text size="small" className="text-ui-fg-error">
                          The {unmatched.label} heading still says &ldquo;{defaultHeading(group, unmatched.id)}&rdquo;. Type one that matches.
                        </Text>
                      ) : null}
                    </div>
                  ) : null}
                </section>
              ) : null}

              <section className="flex flex-col gap-y-3">
                <Text weight="plus" size="small">Template</Text>
                {templates && !offered.length ? (
                  <Text size="small" className="text-ui-fg-subtle">
                    No template of this kind is switched on. <Link className="text-ui-fg-interactive" to="/social-templates">Open Templates</Link>
                  </Text>
                ) : null}
                <TemplateGallery
                  templates={offered}
                  selected={template?.id ?? null}
                  onSelect={(id) => {
                    setChosen((current) => ({ ...current, [mode]: id }))
                    localStorage.setItem(remember(mode), id)
                  }}
                  renderKey={contentKey}
                  render={(item) => makeGroup(item, group, "en", "post")}
                />
              </section>

              <section className="flex flex-col gap-y-3">
                <Text weight="plus" size="small">Language</Text>
                <div className="flex gap-x-6">
                  {LANGUAGES.map(({ id, label }) => (
                    <div key={id} className="flex items-center gap-x-2">
                      <Checkbox
                        id={`language-${id}`}
                        checked={languages.includes(id)}
                        onCheckedChange={(checked) =>
                          setLanguages((current) =>
                            LANGUAGES.map((item) => item.id).filter((item) =>
                              item === id ? checked === true : current.includes(item)
                            )
                          )
                        }
                      />
                      <Label htmlFor={`language-${id}`} size="small">{label}</Label>
                    </div>
                  ))}
                </div>
              </section>

              <SizePicker sizes={sizes} onChange={setSizes} />

              {single && product.sizes.length > 1 ? (
                <section className="flex flex-col gap-y-2">
                  <Label size="small" weight="plus" htmlFor="social-pack">Pack</Label>
                  <Select
                    value={pack}
                    onValueChange={(value) => {
                      setPack(value)
                      setEdits({})
                    }}
                  >
                    <Select.Trigger id="social-pack">
                      <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                      <Select.Item value={ALL_SIZES}>All packs, with the lowest price</Select.Item>
                      {product.sizes.map((item) => (
                        <Select.Item key={item.id} value={item.id}>
                          {item.title}
                          {item.price === null ? "" : `, ${fmtMoney(item.price)}`}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select>
                </section>
              ) : null}

              {single
                ? LANGUAGES.filter(({ id }) => languages.includes(id)).map(({ id, label }) => {
                    const words = post(product, id)
                    return (
                      <section key={id} className="flex flex-col gap-y-2">
                        <Text weight="plus" size="small">{label} words on the image</Text>
                        {(["title", "brand", "pack"] as const).map((field) => (
                          <div key={field} className="grid grid-cols-[90px_1fr] items-center gap-x-3">
                            <Label size="small" htmlFor={`${id}-${field}`}>
                              {{ title: "Name", brand: "Brand", pack: "Pack" }[field]}
                            </Label>
                            <Input
                              id={`${id}-${field}`}
                              size="small"
                              dir={id === "ur" ? "rtl" : "ltr"}
                              lang={id}
                              value={words[field]}
                              onChange={(event) => change(id, { [field]: event.target.value })}
                            />
                          </div>
                        ))}
                      </section>
                    )
                  })
                : null}
              {single && (Object.keys(edits).length || saved) ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="small"
                    variant="secondary"
                    disabled={!Object.keys(edits).length}
                    isLoading={saving}
                    onClick={() => void saveEdits()}
                  >
                    Save words
                  </Button>
                  {saved ? (
                    <Button size="small" variant="transparent" disabled={saving} onClick={() => void keepWords(null)}>
                      Use the store&apos;s words
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-y-4">
              {groups.length > 1 ? (
                <div className="flex items-center justify-between gap-x-3">
                  <Text size="small" className="min-w-0 truncate">
                    <Badge size="2xsmall" className="mr-2">{at + 1} of {groups.length}</Badge>
                    {mode === "multi" ? `${group.length} products` : group[0].title}
                  </Text>
                  <div className="flex shrink-0 gap-x-2">
                    <Button size="small" variant="secondary" disabled={at === 0} onClick={() => setIndex(at - 1)}>
                      Previous
                    </Button>
                    <Button size="small" variant="secondary" disabled={at >= groups.length - 1} onClick={() => setIndex(at + 1)}>
                      Next
                    </Button>
                  </div>
                </div>
              ) : null}
              <PreviewSize sizes={sizes} size={shownSize} onChange={setPreviewSize} />
              <div className="flex flex-col gap-4 sm:flex-row">
                {LANGUAGES.filter(({ id }) => languages.includes(id)).map(({ id, label }) => (
                  <Preview
                    key={id}
                    label={label}
                    delay={250}
                    size={shownSize}
                    renderKey={`${template?.id}:${shownSize}:${contentKey}`}
                    render={
                      template
                        ? () =>
                            makeGroup(template, group, id, shownSize).catch((error: unknown) => {
                              throw new Error(`Can't make this image. ${errorText(error)}`)
                            })
                        : null
                    }
                  />
                ))}
              </div>
              {template ? (
                <Captions languages={languages} caption={(language, site) => captionOf(group, language, site)} />
              ) : null}
            </div>
          </div>
        </FocusModal.Body>
      </FocusModal.Content>
    </FocusModal>
  )
}
