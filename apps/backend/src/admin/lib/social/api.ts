import type { PromotionPost } from "../../../lib/promotion-post"
import type { SocialTemplateType } from "../../../modules/social-media/builtin/types"
import type { SocialProductWords, TemplateContent, TemplateImages } from "../../../modules/social-media/types"

export type SocialTemplate = {
  id: string
  builtin_key: string | null
  name: string
  type: SocialTemplateType
  html_en: string
  html_ur: string
  css: string
  caption_en: string
  caption_ur: string
  images: TemplateImages | null
  is_active: boolean
  rank: number
}

export type SocialProduct = {
  id: string
  title: string
  title_ur: string | null
  handle: string
  brand: string | null
  thumbnail: string | null
  photo: string | null
  posted_at: string | null
  /** Corrected words saved for its images. */
  words: SocialProductWords | null
  sizes: { id: string; title: string; price: number | null }[]
}

export async function api<T>(path: string, body?: unknown, method?: string): Promise<T> {
  const response = await fetch(path, {
    credentials: "include",
    method: method ?? (body === undefined ? "GET" : "POST"),
    ...(body === undefined
      ? {}
      : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data?.message || "Something went wrong. Try again.")
  }
  return data as T
}

const BASE = "/admin/social-media"

export const listTemplates = (type?: SocialTemplateType, active = false) =>
  api<{ templates: SocialTemplate[] }>(
    `${BASE}/templates?${new URLSearchParams({ ...(type ? { type } : {}), ...(active ? { active: "true" } : {}) })}`
  ).then((body) => body.templates)

export const getTemplate = (id: string) =>
  api<{ template: SocialTemplate }>(`${BASE}/templates/${id}`).then((body) => body.template)

export const saveTemplate = (id: string | null, template: Partial<SocialTemplate>) =>
  api<{ template: SocialTemplate }>(`${BASE}/templates${id ? `/${id}` : ""}`, template).then(
    (body) => body.template
  )

export const resetTemplate = (id: string) =>
  api<{ template: SocialTemplate }>(`${BASE}/templates/${id}/reset`, {}).then((body) => body.template)

export type TemplateVersion = {
  id: string
  content: TemplateContent
  replaced_at: string
  replaced_by: string | null
}

export const listVersions = (id: string) =>
  api<{ versions: TemplateVersion[] }>(`${BASE}/templates/${id}/versions`).then((body) => body.versions)

export const deleteTemplate = (id: string) => api(`${BASE}/templates/${id}`, undefined, "DELETE")

export const listProducts = (params: Record<string, string>) =>
  api<{ products: SocialProduct[]; count: number }>(`${BASE}/products?${new URLSearchParams(params)}`)

export async function uploadPicture(file: File): Promise<string> {
  const body = new FormData()
  body.append("files", file)
  const response = await fetch("/admin/uploads", { method: "POST", credentials: "include", body })
  const data = await response.json().catch(() => ({}))
  if (!response.ok || !data.files?.[0]?.url) {
    throw new Error(data?.message || "Could not upload the picture")
  }
  return data.files[0].url
}

export const setPosted = (product_ids: string[], posted: boolean) =>
  api<{ changed: number }>(`${BASE}/products/posted`, { product_ids, posted })

export const saveWords = (id: string, words: SocialProductWords | null) =>
  api(`${BASE}/products/${id}/words`, { words })

export const getPromotionPost = (id: string) =>
  api<{ promotion: PromotionPost }>(`${BASE}/promotions/${id}`).then((body) => body.promotion)

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Try again."

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
