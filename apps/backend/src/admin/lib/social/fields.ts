import type { PromotionPost } from "../../../lib/promotion-post"
import { CAPTIONS } from "../../../modules/social-media/builtin/captions"
import type { SocialTemplateType } from "../../../modules/social-media/builtin/types"
import multiClassic from "../../../modules/social-media/builtin/multi/classic"
import type { TemplateImages } from "../../../modules/social-media/types"
import { IMAGE_NAMES } from "./assets"

export type Field = { name: string; about: string; insert?: string }

export const FIELDS: Record<SocialTemplateType, Field[]> = {
  product: [
    { name: "title", about: "Product name" },
    { name: "brand", about: "Brand" },
    { name: "pack", about: "Sizes, such as 60 / 120 ml" },
    { name: "price", about: "Price, with its currency" },
    { name: "amount", about: "Price, without the currency" },
    { name: "currency", about: "Currency of the price" },
    { name: "price_from", about: "Kept when sizes differ in price", insert: "{{#price_from}}From {{/price_from}}" },
    { name: "photo", about: "Product photo", insert: '<img src="{{photo}}" alt="">' },
    { name: "photo_class", about: "\"wide\" for a wide photo, \"scene\" for one with its own background" },
  ],
  multi: [
    { name: "heading", about: "Heading of the image" },
    {
      name: "products",
      about: "Repeated for each product",
      insert: '{{#products}}<div><img src="{{photo}}" alt="">{{title}} {{price}}</div>{{/products}}',
    },
    { name: "many", about: "Kept for five or more products", insert: "{{#many}}{{/many}}" },
  ],
  promo: [
    { name: "offer", about: "Discount, such as 5% or $10" },
    { name: "code", about: "Discount code" },
    {
      name: "no_code",
      about: "Kept when the discount works without a code. {{code}} then says so",
      insert: "{{^no_code}}Use code{{/no_code}}{{#no_code}}Online orders{{/no_code}}",
    },
    {
      name: "bank_transfer",
      about: "Kept when the discount is only for bank transfer, so cash on delivery isn't offered",
      insert: "{{^bank_transfer}}Cash on delivery{{/bank_transfer}}",
    },
    { name: "valid_line", about: "Valid till 31 January 2027" },
    { name: "valid_line_short", about: "Valid till 31 Jan 2027" },
    { name: "terms", about: "Conditions, such as one-time use. Kept when there are any", insert: "{{#terms}}{{terms}}{{/terms}}" },
    { name: "end_date", about: "31 January 2027. Kept when there is an end date", insert: "{{#end_date}}{{end_date}}{{/end_date}}" },
    { name: "end_date_short", about: "31 Jan 2027" },
    { name: "end_day", about: "31" },
    { name: "end_day_ordinal", about: "31st" },
    { name: "end_month", about: "January" },
    { name: "end_year", about: "2027" },
    { name: "calendar_days", about: "Days of the month, last day marked", insert: "{{{calendar_days}}}" },
    { name: "calendar_row_height", about: "77, or 66 for a month of six weeks" },
  ],
}

const IMAGE_LABELS: Record<string, string> = {
  mark: "Logo mark",
  "mark-dark": "Logo mark for dark backgrounds",
  lockup: "Logo with name",
  "lockup-dark": "Logo with name for dark backgrounds",
}

export const imageLabel = (name: string) => IMAGE_LABELS[name] ?? name

// Inside {{#products}} a template uses the fields of a product.
FIELDS.multi.push(...FIELDS.product)

/** Fields of captions only. */
/** About the store, from Store Front Assets. */
const STORE_FIELDS: Field[] = [
  { name: "store_name", about: "Name of the store" },
  { name: "site", about: "Website address, such as example.com" },
  { name: "site_url", about: "Website link" },
  { name: "tagline", about: "Tagline of the store" },
  { name: "footer_line", about: "Tagline, or the store's name without one" },
  { name: "store_address", about: "Address. Kept when there is one", insert: "{{#store_address}}{{store_address}}{{/store_address}}" },
  { name: "store_phone", about: "WhatsApp or phone number. Kept when there is one", insert: "{{#store_phone}}{{store_phone}}{{/store_phone}}" },
  { name: "cod", about: "Kept when the store takes cash on delivery", insert: "{{#cod}}Cash on delivery{{/cod}}" },
]
for (const fields of Object.values(FIELDS)) {
  fields.push(...STORE_FIELDS)
}

export const CAPTION_FIELDS: Record<SocialTemplateType, Field[]> = {
  product: [],
  multi: [],
  promo: [{ name: "offer_text", about: "Discount in words, such as 5 فیصد in Urdu" }],
}
export const FACEBOOK_FIELD: Field = {
  name: "facebook",
  about: "Kept in the Facebook caption only",
  insert: "{{#facebook}}{{/facebook}}{{^facebook}}{{/facebook}}",
}

/** Pictures the code can name: the store's own and the ones this template added. */
export const imageFields = (images: TemplateImages | null): Field[] =>
  [...new Set([...IMAGE_NAMES, ...Object.keys(images ?? {})])].map((name) => ({
    name: `image.${name}`,
    about: imageLabel(name),
    insert: `<img src="{{image.${name}}}" alt="">`,
  }))

export const knownFields = (type: SocialTemplateType, images: TemplateImages | null) =>
  [...FIELDS[type], ...imageFields(images)].map((field) => field.name)

export const SAMPLE_PROMOS: { id: string; label: string; facts: Omit<PromotionPost, "warnings"> }[] = [
  {
    id: "simple",
    label: "Simple discount",
    facts: { code: "SAVE5", no_code: null, offer: "5%", end_date: "2027-01-31", conditions: { en: [], ur: [] } },
  },
  {
    id: "conditions",
    label: "Long code with conditions",
    facts: {
      code: "WELCOME2027",
      no_code: null,
      offer: "$1,250",
      end_date: "2027-08-29",
      conditions: {
        en: ["One-time use only", "Minimum order $5,000"],
        ur: ["صرف ایک بار قابل استعمال", "کم از کم آرڈر $5,000"],
      },
    },
  },
  {
    id: "no-end",
    label: "No end date",
    facts: { code: "SAVE10", no_code: null, offer: "10%", end_date: null, conditions: { en: [], ur: [] } },
  },
  {
    id: "no-code",
    label: "Bank transfer, no code",
    facts: {
      code: "BANKTRANSFER",
      no_code: "BANK TRANSFER",
      offer: "5%",
      end_date: "2027-01-31",
      conditions: { en: ["Only when you pay by bank transfer"], ur: ["صرف بینک ٹرانسفر سے ادائیگی پر"] },
    },
  },
]

export const LONG_PRODUCT = {
  en: { title: "Hand Finished Reversible Winter Travel Blanket", brand: "Northern Lights Company", pack: "Small / Medium / Large", price: 12500, priceFrom: true },
  ur: { title: "ہاتھ سے تیار کردہ دو رخی موسم سرما کا سفری کمبل", brand: "ناردرن لائٹس کمپنی", pack: "چھوٹا / درمیانہ / بڑا", price: 12500, priceFrom: true },
}

const STARTER_DESIGN: Record<SocialTemplateType, { css: string; html_en: string; html_ur: string }> = {
  product: {
    css: `section{width:1080px;height:1350px;background:#fff;color:#1a1612;font-family:Source Sans;padding:70px;display:flex;flex-direction:column;align-items:center;gap:30px;text-align:center}
.logo{width:420px}
.photo{height:560px;width:100%;object-fit:contain}
.title{font-size:90px;font-weight:800;line-height:1.05}
.brand{font-size:44px}
.price{font-size:80px;font-weight:800;color:#d5282b}
.site{font-size:64px;font-weight:800}
.ur{font-family:Mehr Large,Source Sans}
.ur .title{font-size:70px;line-height:1.9;font-weight:400}
.n{font-family:Source Sans}`,
    html_en: `<section class="en" lang="en" dir="ltr">
  <img class="logo" src="{{image.lockup}}" alt="">
  <img class="photo" src="{{photo}}" alt="">
  <div class="title" data-shrink="44">{{title}}</div>
  <div class="brand">{{brand}} {{pack}}</div>
  <div class="price">{{#price_from}}From {{/price_from}}{{price}}</div>
  <div class="site">{{site}}</div>
</section>`,
    html_ur: `<section class="ur" lang="ur" dir="rtl">
  <img class="logo" src="{{image.lockup}}" alt="">
  <img class="photo" src="{{photo}}" alt="">
  <div class="title" data-shrink="44">{{title}}</div>
  <div class="brand">{{brand}} {{pack}}</div>
  <div class="price"><span class="n" dir="ltr">{{price}}</span>{{#price_from}} سے{{/price_from}}</div>
  <div class="site n" dir="ltr">{{site}}</div>
</section>`,
  },
  promo: {
    css: `section{width:1080px;height:1350px;background:#0f2740;color:#fff;font-family:Source Sans;padding:80px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center}
.logo{width:480px}
.offer{font-size:320px;font-weight:800;line-height:1;color:#f2b632}
.code{font-size:110px;font-weight:800;background:#fff;color:#0f2740;border-radius:24px;padding:0 50px 12px}
.valid{font-size:52px;font-weight:700}
.terms{font-size:34px}
.site{font-size:80px;font-weight:800}
.ur{font-family:Mehr Nastaliq,Source Sans}
.n,.ur .offer,.ur .code,.ur .site{font-family:Source Sans}`,
    html_en: `<section class="en" lang="en" dir="ltr">
  <img class="logo" src="{{image.lockup-dark}}" alt="">
  <div class="offer" data-fit><span data-sample="5%">{{offer}}</span></div>
  <div class="valid">Flat off {{^no_code}}with code{{/no_code}}</div>
  <div class="code" data-fit><span data-sample="SAVE5">{{code}}</span></div>
  <div class="valid">{{valid_line}}</div>
  {{#terms}}<div class="terms">{{terms}}</div>{{/terms}}
  <div class="site">{{site}}</div>
</section>`,
    html_ur: `<section class="ur" lang="ur" dir="rtl">
  <img class="logo" src="{{image.lockup-dark}}" alt="">
  <div class="offer" dir="ltr" data-fit><span data-sample="5%">{{offer}}</span></div>
  <div class="valid">فلیٹ رعایت{{^no_code}} کا کوڈ{{/no_code}}</div>
  <div class="code" dir="ltr" data-fit><span data-sample="SAVE5">{{code}}</span></div>
  <div class="valid">{{valid_line}}</div>
  {{#terms}}<div class="terms">{{terms}}</div>{{/terms}}
  <div class="site" dir="ltr">{{site}}</div>
</section>`,
  },
  multi: { css: multiClassic.css, html_en: multiClassic.html_en, html_ur: multiClassic.html_ur },
}

/** What a new template starts from. */
export const starter = (type: SocialTemplateType) => ({ ...STARTER_DESIGN[type], ...CAPTIONS[type] })
