import { Button, Input, Label, Switch, Text, Textarea } from "@medusajs/ui"
import { ImageInput } from "./image-input"
import { isUrduText, type Field } from "./sections"

type Row = Record<string, string>

// Not in the TypeScript library this app is compiled with.
const { supportedValuesOf } = Intl as typeof Intl & { supportedValuesOf?: (key: "timeZone") => string[] }
const TIME_ZONES = [...new Set(["UTC", ...(supportedValuesOf?.("timeZone") ?? [])])]

export const FieldInput = ({
  field,
  value,
  onChange,
}: {
  field: Field
  value: unknown
  onChange: (value: unknown) => void
}) => {
  const id = `field-${field.path.replace(/\W/g, "-")}`
  const text = typeof value === "string" ? value : String(value ?? "")
  const writing = isUrduText(field.path) ? { dir: "rtl", lang: "ur" } : {}

  if (field.kind === "toggle") {
    return (
      <div className="flex items-start gap-x-3">
        <Switch id={id} checked={value === true} onCheckedChange={onChange} />
        <div>
          <Label htmlFor={id} size="small" weight="plus">{field.label}</Label>
          {field.hint ? <Text size="small" className="text-ui-fg-subtle">{field.hint}</Text> : null}
        </div>
      </div>
    )
  }

  const input = () => {
    switch (field.kind) {
      case "textarea":
        return (
          <Textarea id={id} rows={field.path.endsWith("_md") ? 10 : 3} value={text} placeholder={field.placeholder} {...writing} onChange={(event) => onChange(event.target.value)} />
        )
      case "lines":
        return (
          <Textarea id={id} rows={4} value={(Array.isArray(value) ? value : []).join("\n")} onChange={(event) => onChange(event.target.value.split("\n"))} />
        )
      case "image":
        return <ImageInput label={field.label} value={text} background={field.background} onChange={onChange} />
      case "colour":
        return (
          <div className="flex items-center gap-x-2">
            <input type="color" aria-label={`Pick: ${field.label}`} value={/^#[0-9a-f]{6}$/i.test(text) ? text : "#000000"} className="h-8 w-12 cursor-pointer rounded border-0 bg-transparent p-0" onChange={(event) => onChange(event.target.value)} />
            <Input id={id} value={text} className="w-32" onChange={(event) => onChange(event.target.value)} />
          </div>
        )
      case "number":
        return (
          <Input id={id} type="number" min={0} max={90} value={text} className="w-32" onChange={(event) => onChange(event.target.value === "" ? 0 : Number(event.target.value))} />
        )
      case "timezone":
        return (
          <>
            <Input id={id} list={`${id}-zones`} value={text} onChange={(event) => onChange(event.target.value)} />
            <datalist id={`${id}-zones`}>
              {TIME_ZONES.map((zone) => <option key={zone} value={zone} />)}
            </datalist>
          </>
        )
      case "rows":
        return <Rows field={field} rows={(Array.isArray(value) ? value : []) as Row[]} onChange={onChange} />
      default:
        return (
          <Input id={id} value={text} placeholder={field.placeholder} {...writing} onChange={(event) => onChange(event.target.value)} />
        )
    }
  }

  return (
    <div className="flex flex-col gap-y-1.5">
      <Label htmlFor={id} size="small" weight="plus">{field.label}</Label>
      {input()}
      {field.hint ? <Text size="small" className="text-ui-fg-subtle">{field.hint}</Text> : null}
    </div>
  )
}

const Rows = ({
  field,
  rows,
  onChange,
}: {
  field: Extract<Field, { kind: "rows" }>
  rows: Row[]
  onChange: (rows: Row[]) => void
}) => {
  const change = (index: number, key: string, value: string) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)))
  const move = (index: number, by: number) => {
    const next = [...rows]
    const [row] = next.splice(index, 1)
    next.splice(index + by, 0, row)
    onChange(next)
  }
  return (
    <div className="flex flex-col gap-y-3">
      {rows.map((row, index) => (
        <div key={index} className="bg-ui-bg-subtle shadow-borders-base flex flex-col gap-y-3 rounded-lg p-4">
          {field.columns.map(({ key, label, kind }) => {
            const name = `${label}, row ${index + 1}`
            return (
              <div key={key} className="flex flex-col gap-y-1">
                <Text size="xsmall" weight="plus">{label}</Text>
                {kind === "image" ? (
                  <ImageInput label={name} value={row[key] ?? ""} onChange={(value) => change(index, key, value)} />
                ) : kind === "textarea" ? (
                  <Textarea aria-label={name} rows={3} value={row[key] ?? ""} onChange={(event) => change(index, key, event.target.value)} />
                ) : (
                  <Input aria-label={name} value={row[key] ?? ""} onChange={(event) => change(index, key, event.target.value)} />
                )}
              </div>
            )
          })}
          <div className="flex gap-x-2">
            <Button type="button" size="small" variant="transparent" disabled={index === 0} onClick={() => move(index, -1)}>Move up</Button>
            <Button type="button" size="small" variant="transparent" disabled={index === rows.length - 1} onClick={() => move(index, 1)}>Move down</Button>
            <Button type="button" size="small" variant="transparent" onClick={() => onChange(rows.filter((_, i) => i !== index))}>Remove</Button>
          </div>
        </div>
      ))}
      <div>
        <Button
          type="button"
          size="small"
          variant="secondary"
          onClick={() => onChange([...rows, Object.fromEntries(field.columns.map(({ key }) => [key, ""]))])}
        >
          {field.add}
        </Button>
      </div>
    </div>
  )
}
