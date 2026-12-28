export type Field = {
  /** Where the value sits in the settings, such as "business.name". */
  path: string
  label: string
  hint?: string
  placeholder?: string
} & (
  | { kind: "text" | "textarea" | "colour" | "toggle" | "number" | "timezone" }
  | { kind: "image"; background?: "dark" }
  /** One line each. */
  | { kind: "lines" }
  | { kind: "rows"; add: string; columns: { key: string; label: string; kind: "text" | "textarea" | "image" }[] }
)

export type Section = { id: string; title: string; text: string; fields: Field[]; urdu?: boolean }

/** The page is drawn from this list. A new setting needs a line here and in the settings module. */
export const SECTIONS: Section[] = [
  {
    id: "business",
    title: "Business",
    text: "Who you are. The name shows in the header, emails and search results.",
    fields: [
      { path: "business.name", label: "Store name", kind: "text" },
      { path: "business.short_name", label: "Short name", kind: "text", hint: "For the phone home screen. Leave empty to use the store name." },
      { path: "business.legal_name", label: "Legal name", kind: "text", hint: "Shown in the footer, when it differs from the store name." },
      { path: "business.tagline", label: "Tagline", kind: "text" },
      { path: "business.description", label: "Short description", kind: "textarea", hint: "One or two sentences for the footer and search engines." },
      { path: "business.founded_year", label: "Founded in", kind: "text", placeholder: "2020" },
      { path: "locale.timezone", label: "Time zone", kind: "timezone", hint: "Used for order times, emails and Insights." },
    ],
  },
  {
    id: "logos",
    title: "Logos",
    text: "PNG, SVG, JPG or WebP. Until you upload a logo, the store shows its name instead.",
    fields: [
      { path: "logos.header", label: "Logo", kind: "image", hint: "For light backgrounds: the header and emails. A wide logo works best." },
      { path: "logos.on_dark", label: "Logo for dark backgrounds", kind: "image", background: "dark", hint: "Used on social media images." },
      { path: "logos.icon", label: "Icon", kind: "image", hint: "Square, at least 512 × 512 pixels. Used on phones and in the admin." },
      { path: "logos.favicon", label: "Browser tab icon", kind: "image", hint: "Leave empty to use the icon." },
      { path: "logos.hero", label: "Home page logo", kind: "image", hint: "Shown in the home page banner when there is no banner image." },
      { path: "logos.email", label: "Email logo", kind: "image", hint: "PNG or JPG, because many mail apps don't show SVG. Leave empty to use the logo." },
      { path: "logos.share_image", label: "Sharing image", kind: "image", hint: "1200 × 630 pixels. Shown when a link to the store is shared." },
    ],
  },
  {
    id: "theme",
    title: "Colours",
    text: "Buttons, links and highlights use the main colour. Pick one that white text is easy to read on.",
    fields: [
      { path: "theme.primary", label: "Main colour", kind: "colour" },
      { path: "theme.hero_background", label: "Home page banner background", kind: "colour" },
    ],
  },
  {
    id: "contact",
    title: "Contact",
    text: "Shown in the footer, on the contact page and in emails. Anything you leave empty is not shown.",
    fields: [
      { path: "contact.email", label: "Email", kind: "text", placeholder: "hello@example.com" },
      { path: "contact.order_email", label: "Send new orders to", kind: "text", hint: "Only for you, never shown. Leave empty to use the email above." },
      { path: "contact.phones", label: "Phone numbers", kind: "lines", hint: "One per line, with the country code." },
      { path: "contact.whatsapp", label: "WhatsApp numbers", kind: "lines", hint: "One per line, with the country code. The first one gets the chat button." },
      { path: "contact.address_line", label: "Street address", kind: "text" },
      { path: "contact.city", label: "City", kind: "text" },
      { path: "contact.region", label: "State or region", kind: "text" },
      { path: "contact.postal_code", label: "Postal code", kind: "text" },
      { path: "contact.country", label: "Country", kind: "text" },
      { path: "contact.hours", label: "Opening hours", kind: "textarea", placeholder: "Monday to Saturday, 10:00 to 18:00" },
      { path: "contact.map_url", label: "Map link", kind: "text", placeholder: "https://maps.app.goo.gl/…" },
      { path: "contact.map_embed_url", label: "Map to show on the contact page", kind: "text", hint: "In Google Maps: Share, Embed a map, then copy only the link inside src=\"…\"." },
    ],
  },
  {
    id: "social",
    title: "Social media",
    text: "Full links to your pages. They show as icons in the footer.",
    fields: ["Facebook", "Instagram", "TikTok", "YouTube", "X", "LinkedIn", "Pinterest"].map((label) => ({
      path: `social.${label.toLowerCase()}`,
      label,
      kind: "text" as const,
      placeholder: "https://",
    })),
  },
  {
    id: "header",
    title: "Header",
    text: "Categories are added to the menu by themselves. Edit them under Products, Categories.",
    fields: [
      { path: "header.announcement", label: "Announcement bar", kind: "text", hint: "A line above the header, such as a delivery offer. Leave empty to show the tagline." },
      {
        path: "header.links",
        label: "Extra menu links",
        kind: "rows",
        add: "Add link",
        columns: [
          { key: "label", label: "Text", kind: "text" },
          { key: "href", label: "Link, such as /about", kind: "text" },
        ],
      },
    ],
  },
  {
    id: "home",
    title: "Home page",
    text: "The banner at the top, the line of highlights and an optional block near the bottom.",
    fields: [
      { path: "home.hero_image", label: "Banner image", kind: "image", hint: "At least 1200 pixels wide." },
      { path: "home.eyebrow", label: "Small line above the title", kind: "text" },
      { path: "home.title", label: "Title", kind: "text", hint: "Leave empty to use the store name." },
      { path: "home.text", label: "Text", kind: "textarea", hint: "Leave empty to use the tagline." },
      { path: "home.button_label", label: "Button text", kind: "text" },
      { path: "home.button_href", label: "Button link", kind: "text", placeholder: "/store" },
      { path: "home.highlights", label: "Highlights", kind: "lines", hint: "One per line, up to four are shown." },
      { path: "home.band_title", label: "Block title", kind: "text", hint: "Leave empty to hide the block." },
      { path: "home.band_text", label: "Block text", kind: "textarea" },
      { path: "home.show_brands", label: "Show brands", kind: "toggle", hint: "Brands come from the \"brand\" metadata of products." },
      {
        path: "category_images",
        label: "Category pictures",
        kind: "rows",
        add: "Add picture",
        columns: [
          { key: "handle", label: "Category handle", kind: "text" },
          { key: "image", label: "Picture", kind: "image" },
        ],
      },
    ],
  },
  {
    id: "pages",
    title: "Pages",
    text: "Write in Markdown: ## for a heading, - for a list, **bold**. Check the legal pages with someone who knows the rules in your country.",
    fields: [
      { path: "pages.about_title", label: "About page title", kind: "text" },
      { path: "pages.about_image", label: "About page picture", kind: "image" },
      { path: "pages.about_md", label: "About us", kind: "textarea" },
      { path: "pages.shipping_md", label: "Delivery", kind: "textarea" },
      { path: "pages.returns_md", label: "Returns and refunds", kind: "textarea" },
      { path: "pages.terms_md", label: "Terms", kind: "textarea" },
      { path: "pages.privacy_md", label: "Privacy", kind: "textarea" },
      {
        path: "pages.faqs",
        label: "Questions and answers",
        kind: "rows",
        add: "Add question",
        columns: [
          { key: "question", label: "Question", kind: "text" },
          { key: "answer", label: "Answer", kind: "textarea" },
        ],
      },
    ],
  },
  {
    id: "checkout",
    title: "Payment",
    text: "Payment methods that need no payment company. Card payments are added with a Medusa payment provider.",
    fields: [
      { path: "checkout.cash_on_delivery", label: "Cash on delivery", kind: "toggle" },
      { path: "checkout.bank_transfer", label: "Bank transfer", kind: "toggle", hint: "The details below are shown at checkout and in the order email." },
      { path: "checkout.bank_name", label: "Bank", kind: "text" },
      { path: "checkout.account_title", label: "Account name", kind: "text" },
      { path: "checkout.account_number", label: "Account number", kind: "text" },
      { path: "checkout.iban", label: "IBAN", kind: "text" },
      { path: "checkout.bank_instructions", label: "Instructions", kind: "textarea", placeholder: "Send us the receipt by email." },
      { path: "checkout.bank_discount_percent", label: "Discount for bank transfer (%)", kind: "number", hint: "0 for no discount." },
    ],
  },
  {
    id: "seo",
    title: "Search engines and footer",
    text: "How the home page shows in search results, and the last line of the footer.",
    fields: [
      { path: "seo.title", label: "Search result title", kind: "text", hint: "Leave empty to use the store name and tagline." },
      { path: "seo.description", label: "Search result text", kind: "textarea", hint: "About 150 characters." },
      { path: "footer.note", label: "Footer note", kind: "text" },
      { path: "footer.credit_label", label: "Credit text", kind: "text", hint: "Such as \"Built by …\". Leave empty to hide it." },
      { path: "footer.credit_url", label: "Credit link", kind: "text", placeholder: "https://" },
    ],
  },
  {
    id: "urdu",
    title: "Urdu",
    text: "Adds a second language, with pages from right to left. Texts you leave empty show the main text.",
    urdu: true,
    fields: [
      { path: "locale.urdu_enabled", label: "Offer the store in Urdu", kind: "toggle" },
      { path: "urdu.tagline", label: "Tagline", kind: "text" },
      { path: "urdu.announcement", label: "Announcement bar", kind: "text" },
      { path: "urdu.home_title", label: "Home page title", kind: "text" },
      { path: "urdu.home_text", label: "Home page text", kind: "textarea" },
      { path: "urdu.about_md", label: "About us", kind: "textarea" },
      { path: "urdu.shipping_md", label: "Delivery", kind: "textarea" },
      { path: "urdu.returns_md", label: "Returns and refunds", kind: "textarea" },
      { path: "urdu.terms_md", label: "Terms", kind: "textarea" },
      { path: "urdu.privacy_md", label: "Privacy", kind: "textarea" },
    ],
  },
]

/** Pages in Urdu are written there, so their boxes run from right to left. */
export const isUrduText = (path: string) => path.startsWith("urdu.")

export const readPath = (settings: Record<string, unknown>, path: string): unknown =>
  path.split(".").reduce<unknown>(
    (value, key) => (value as Record<string, unknown> | undefined)?.[key],
    settings
  )

export function writePath<T extends Record<string, unknown>>(settings: T, path: string, value: unknown): T {
  const [first, ...rest] = path.split(".")
  return {
    ...settings,
    [first]: rest.length
      ? writePath((settings[first] ?? {}) as Record<string, unknown>, rest.join("."), value)
      : value,
  }
}
