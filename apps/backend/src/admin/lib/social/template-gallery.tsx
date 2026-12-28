import { Text, clx } from "@medusajs/ui"
import { useEffect, useRef, useState } from "react"
import type { SocialTemplate } from "./api"
import { sizeOf, type SizeId } from "./sizes"

/** The picture a render gives, kept up to date and cleaned up. */
export function useImage(render: (() => Promise<Blob>) | null, key: string, delay = 0) {
  const [state, setState] = useState<{ url: string | null; error: string | null; busy: boolean }>({
    url: null,
    error: null,
    busy: false,
  })
  const latest = useRef(render)
  latest.current = render
  const url = useRef<string | null>(null)

  useEffect(() => {
    if (!latest.current) {
      setState({ url: null, error: null, busy: false })
      return
    }
    let stale = false
    setState((current) => ({ ...current, busy: true }))
    const timer = setTimeout(() => {
      latest.current?.().then(
        (blob) => {
          if (stale) {
            return
          }
          const next = URL.createObjectURL(blob)
          if (url.current) {
            URL.revokeObjectURL(url.current)
          }
          url.current = next
          setState({ url: next, error: null, busy: false })
        },
        (error: unknown) => {
          if (!stale) {
            setState((current) => ({
              ...current,
              error: error instanceof Error ? error.message : "Could not make the image",
              busy: false,
            }))
          }
        }
      )
    }, delay)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [key, delay, render === null])

  useEffect(
    () => () => {
      if (url.current) {
        URL.revokeObjectURL(url.current)
        url.current = null
      }
    },
    []
  )
  return state
}

export const Preview = ({
  render,
  renderKey,
  label,
  delay,
  size = "post",
}: {
  render: (() => Promise<Blob>) | null
  renderKey: string
  label: string
  delay?: number
  size?: SizeId
}) => {
  const { url, error, busy } = useImage(render, renderKey, delay)
  const { width, height } = sizeOf(size)
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-y-2">
      <div className="bg-ui-bg-subtle border-ui-border-base relative w-full overflow-hidden rounded-lg border" style={{ aspectRatio: `${width} / ${height}` }}>
        {url && !error ? (
          <img
            src={url}
            alt={`${label} preview`}
            className={clx("h-full w-full", { "opacity-60": busy })}
          />
        ) : (
          <Text
            size="small"
            className={clx("p-4", error ? "text-ui-fg-error" : "text-ui-fg-subtle")}
          >
            {error ?? "Making the preview…"}
          </Text>
        )}
      </div>
      <Text size="small" className="text-ui-fg-subtle text-center">
        {label}
      </Text>
    </div>
  )
}

/** One picture per template to choose from. */
export const TemplateGallery = ({
  templates,
  selected,
  onSelect,
  render,
  renderKey,
  unavailable,
}: {
  templates: SocialTemplate[]
  selected: string | null
  onSelect: (id: string) => void
  render: (template: SocialTemplate) => Promise<Blob>
  renderKey: string
  /** Why a template can't be used here, or null. */
  unavailable?: (template: SocialTemplate) => string | null
}) => (
  <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-3" role="radiogroup" aria-label="Template">
    {templates.map((template, index) => (
      <Thumb
        key={template.id}
        template={template}
        checked={template.id === selected}
        onSelect={() => onSelect(template.id)}
        render={() => render(template)}
        renderKey={renderKey}
        delay={index * 60}
        problem={unavailable?.(template) ?? null}
      />
    ))}
  </div>
)

const Thumb = ({
  template,
  checked,
  onSelect,
  render,
  renderKey,
  delay,
  problem,
}: {
  template: SocialTemplate
  checked: boolean
  onSelect: () => void
  render: () => Promise<Blob>
  renderKey: string
  delay: number
  problem: string | null
}) => {
  const { url, error } = useImage(problem ? null : render, `${template.id}:${renderKey}`, delay)
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={Boolean(problem)}
      onClick={onSelect}
      className={clx(
        "flex flex-col gap-y-1 rounded-lg p-1 text-left outline-none focus-visible:shadow-borders-focus",
        checked ? "shadow-borders-interactive-with-active" : "shadow-borders-base",
        { "cursor-not-allowed opacity-60": problem }
      )}
    >
      <span className="bg-ui-bg-subtle block aspect-[4/5] w-full overflow-hidden rounded">
        {url ? <img src={url} alt="" className="h-full w-full" /> : null}
      </span>
      <Text size="xsmall" weight={checked ? "plus" : "regular"} className="px-1 pb-1">
        {template.name}
        {problem ?? error ? (
          <span className="text-ui-fg-subtle block">{problem ?? "Doesn't work"}</span>
        ) : null}
      </Text>
    </button>
  )
}
