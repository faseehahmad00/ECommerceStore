"use client"

import { sdk } from "@lib/config"
import { useT } from "@lib/i18n"
import type { MessageKey } from "@lib/i18n"
import { type FormEvent, useState } from "react"

type FormState = { name: string; contact: string; message: string; website: string }
type Field = "name" | "contact" | "message"

const initial: FormState = { name: "", contact: "", message: "", website: "" }

const isValidContact = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || /^[\d\s+()-]{7,}$/.test(value)

const inputClass =
  "rounded-lg border border-grey-20 bg-grey-5 px-3.5 py-2.5 text-sm text-grey-90 transition focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100 aria-[invalid=true]:border-rose-500"

const FIELDS: { name: Field; label: MessageKey; error: MessageKey }[] = [
  { name: "name", label: "contact.name", error: "contact.errName" },
  { name: "contact", label: "contact.contact", error: "contact.errContact" },
  { name: "message", label: "contact.message", error: "contact.errMessage" },
]

/** Sends the message to the shop's own email address through the backend. */
export default function ContactForm() {
  const t = useT()
  const [form, setForm] = useState<FormState>(initial)
  const [invalid, setInvalid] = useState<Field[]>([])
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle")

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const problems = FIELDS.map((field) => field.name).filter((name) => {
      const value = form[name].trim()
      return !value || (name === "contact" && !isValidContact(value))
    })
    setInvalid(problems)
    if (problems.length) return
    setStatus("sending")
    try {
      await sdk.client.fetch("/store/contact", { method: "POST", body: form })
      setForm(initial)
      setStatus("sent")
    } catch {
      setStatus("failed")
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
      {FIELDS.map(({ name, label, error }) => {
        const props = {
          name,
          value: form[name],
          "aria-invalid": invalid.includes(name),
          className: inputClass,
          onChange: (event: { target: { value: string } }) =>
            setForm({ ...form, [name]: event.target.value }),
        }
        return (
          <label key={name} className="flex flex-col gap-1.5 text-sm font-semibold text-grey-90">
            {t(label)}
            {name === "message" ? (
              <textarea rows={5} maxLength={5000} {...props} />
            ) : (
              <input
                type="text"
                maxLength={200}
                autoComplete={name === "name" ? "name" : "email"}
                {...props}
              />
            )}
            {invalid.includes(name) && (
              <span className="text-sm font-medium text-rose-600">{t(error)}</span>
            )}
          </label>
        )
      })}
      {/* Hidden from people; programs that fill in every field give themselves away. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
        value={form.website}
        onChange={(event) => setForm({ ...form, website: event.target.value })}
      />
      <button type="submit" disabled={status === "sending"} className="contrast-btn mt-1 min-h-11 w-fit">
        {status === "sending" ? t("contact.sending") : t("contact.send")}
      </button>
      <p role="status" className="text-sm font-medium">
        {status === "sent" && <span className="text-brand-700">{t("contact.sent")}</span>}
        {status === "failed" && <span className="text-rose-600">{t("contact.failed")}</span>}
      </p>
    </form>
  )
}
