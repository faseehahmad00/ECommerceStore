import type { SocialTemplateType } from "./types"

const LINK_EN = `{{#facebook}}Order online: website link is on our Page.{{/facebook}}{{^facebook}}Order now on {{site_url}}{{/facebook}}`
const LINK_UR = `{{#facebook}}آن لائن آرڈر کے لیے ویب سائٹ کا لنک ہمارے پیج پر موجود ہے۔{{/facebook}}{{^facebook}}آن لائن آرڈر کریں: {{site_url}}{{/facebook}}`
const COD_EN = "{{#cod}}\nCash on delivery available.{{/cod}}"
const COD_UR = "{{#cod}}\nکیش آن ڈیلیوری دستیاب ہے۔{{/cod}}"

const ORDER_EN = LINK_EN + COD_EN
const ORDER_UR = LINK_UR + COD_UR
/** A bank transfer discount can't be paid in cash. */
const PROMO_ORDER_EN = `${LINK_EN}{{^bank_transfer}}${COD_EN}{{/bank_transfer}}`
const PROMO_ORDER_UR = `${LINK_UR}{{^bank_transfer}}${COD_UR}{{/bank_transfer}}`

/** The text posted with an image. */
export const CAPTIONS: Record<SocialTemplateType, { caption_en: string; caption_ur: string }> = {
  product: {
    caption_en: `{{title}}{{#brand}} by {{brand}}{{/brand}}
{{#pack}}Pack: {{pack}}
{{/pack}}Price: {{#price_from}}from {{/price_from}}{{price}}

${ORDER_EN}`,
    caption_ur: `{{title}}{{#brand}} - {{brand}}{{/brand}}
{{#pack}}پیک: {{pack}}
{{/pack}}قیمت: {{price}}{{#price_from}} سے{{/price_from}}

${ORDER_UR}`,
  },
  multi: {
    caption_en: `{{heading}}

{{#products}}• {{title}}{{#brand}} by {{brand}}{{/brand}}: {{#price_from}}from {{/price_from}}{{price}}
{{/products}}
${ORDER_EN}`,
    caption_ur: `{{heading}}

{{#products}}• {{title}}{{#brand}} - {{brand}}{{/brand}}: {{price}}{{#price_from}} سے{{/price_from}}
{{/products}}
${ORDER_UR}`,
  },
  promo: {
    caption_en: `Flat {{offer_text}} off {{^no_code}}with code {{code}} {{/no_code}}on online orders{{#end_date}} until {{end_date}}{{/end_date}}.{{#terms}}
{{terms}}{{/terms}}

${PROMO_ORDER_EN}`,
    caption_ur: `{{#end_date}}{{end_date}} تک {{/end_date}}آن لائن آرڈرز پر {{^no_code}}کوڈ {{code}} کے ساتھ {{/no_code}}{{offer_text}} رعایت۔{{#terms}}
{{terms}}{{/terms}}

${PROMO_ORDER_UR}`,
  },
}
