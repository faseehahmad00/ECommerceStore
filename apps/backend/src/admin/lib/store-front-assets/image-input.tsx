import { Button, Text, clx, toast } from "@medusajs/ui"
import { useRef, useState } from "react"
import { errorText, uploadPicture } from "../social/api"

const TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml", "image/gif", "image/x-icon", "image/vnd.microsoft.icon"]
const MAX_MB = 5

export const ImageInput = ({
  label,
  value,
  background,
  onChange,
}: {
  label: string
  value: string
  background?: "dark"
  onChange: (url: string) => void
}) => {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const upload = async (file?: File) => {
    if (!file) {
      return
    }
    if (!TYPES.includes(file.type)) {
      toast.error("Choose a PNG, JPG, WebP, SVG, GIF or ICO picture")
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      toast.error(`Choose a picture smaller than ${MAX_MB} MB`)
      return
    }
    setBusy(true)
    try {
      onChange(await uploadPicture(file))
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="flex items-center gap-x-4"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        void upload(event.dataTransfer.files[0])
      }}
    >
      <div
        className={clx(
          "shadow-borders-base flex h-20 w-40 shrink-0 items-center justify-center overflow-hidden rounded-md p-2",
          background === "dark" ? "bg-black" : "bg-white"
        )}
      >
        {value ? (
          <img src={value} alt={`Current: ${label}`} className="max-h-full max-w-full object-contain" />
        ) : (
          <Text size="xsmall" className="text-ui-fg-muted">No picture</Text>
        )}
      </div>
      <div className="flex gap-x-2">
        <input
          ref={input}
          type="file"
          accept={TYPES.join(",")}
          aria-label={`Upload: ${label}`}
          className="hidden"
          onChange={(event) => {
            void upload(event.target.files?.[0])
            event.target.value = ""
          }}
        />
        <Button type="button" size="small" variant="secondary" isLoading={busy} onClick={() => input.current?.click()}>
          {value ? "Replace" : "Upload"}
        </Button>
        {value ? (
          <Button type="button" size="small" variant="transparent" onClick={() => onChange("")}>Remove</Button>
        ) : null}
      </div>
    </div>
  )
}
