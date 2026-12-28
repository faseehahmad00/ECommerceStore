import { storeSettings, whatsappHref } from "@lib/store-config"
import { Fragment } from "react"

/** The shop's WhatsApp numbers as links, separated by slashes. */
export default function WhatsAppNumbersOr() {
  return (
    <span>
      {storeSettings().contact.whatsapp.map((phone, index) => (
        <Fragment key={phone}>
          {index > 0 ? " / " : null}
          <a
            href={whatsappHref(undefined, phone) ?? undefined}
            dir="ltr"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-brand-700 underline-offset-2 hover:text-brand-600 hover:underline"
          >
            {phone}
          </a>
        </Fragment>
      ))}
    </span>
  )
}
