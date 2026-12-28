/**
 * Argument encoding for server-function calls. Plain JSON values pass as-is;
 * FormData arguments (form actions) are sent as multipart parts so files and
 * repeated keys survive the trip.
 */
const FORM_MARKER = "__store_formdata__"
const UNDEFINED_MARKER = "__store_undefined__"
const DATE_MARKER = "__store_date__"

export function encodeArgs(module: string, fn: string, args: unknown[]): FormData {
  const form = new FormData()
  const forms: FormData[] = []

  const replace = (value: unknown): unknown => {
    if (value === undefined) return { [UNDEFINED_MARKER]: true }
    if (value instanceof Date) return { [DATE_MARKER]: value.toISOString() }
    if (typeof FormData !== "undefined" && value instanceof FormData) {
      forms.push(value)
      return { [FORM_MARKER]: forms.length - 1 }
    }
    if (Array.isArray(value)) return value.map(replace)
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, replace(v)])
      )
    }
    return value
  }

  const encoded = args.map(replace)
  form.append("__rpc", JSON.stringify({ m: module, f: fn, a: encoded }))
  forms.forEach((fd, index) => {
    for (const [key, value] of fd.entries()) {
      form.append(`fd${index}:${key}`, value)
    }
  })
  return form
}

export async function decodeArgs(
  form: FormData
): Promise<{ module: string; fn: string; args: unknown[] }> {
  const raw = form.get("__rpc")
  if (typeof raw !== "string") throw new Error("Malformed RPC request")
  const { m, f, a } = JSON.parse(raw) as { m: string; f: string; a: unknown[] }

  const forms = new Map<number, FormData>()
  for (const [key, value] of form.entries()) {
    const match = /^fd(\d+):(.*)$/s.exec(key)
    if (!match) continue
    const index = Number(match[1])
    if (!forms.has(index)) forms.set(index, new FormData())
    forms.get(index)!.append(match[2], value)
  }

  const revive = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(revive)
    if (value && typeof value === "object") {
      const obj = value as Record<string, unknown>
      if (UNDEFINED_MARKER in obj) return undefined
      if (DATE_MARKER in obj) return new Date(String(obj[DATE_MARKER]))
      if (FORM_MARKER in obj) return forms.get(Number(obj[FORM_MARKER])) ?? new FormData()
      return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, revive(v)]))
    }
    return value
  }

  return { module: m, fn: f, args: (a ?? []).map(revive) }
}
