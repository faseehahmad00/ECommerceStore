import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import {
  describePromotion,
  type PromotionForPost,
  type RuleNames,
} from "../../../../../lib/promotion-post"
import { loadStoreProfile } from "../../../../../lib/store-profile"

/** Which records the ids in a rule belong to. */
const NAMED: { match: RegExp; entity: string; label: string }[] = [
  { match: /customer\.groups?\.id$/, entity: "customer_group", label: "name" },
  { match: /region\.id$/, entity: "region", label: "name" },
  { match: /sales_channel_id$/, entity: "sales_channel", label: "name" },
  { match: /product\.id$/, entity: "product", label: "title" },
  { match: /categories\.id$/, entity: "product_category", label: "name" },
  { match: /collection_id$/, entity: "product_collection", label: "title" },
  { match: /type_id$/, entity: "product_type", label: "value" },
  { match: /tags\.id$/, entity: "product_tag", label: "value" },
]

/** What an image about this discount has to say: offer, last day and conditions. */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await loadStoreProfile(req.scope)
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "promotion",
    fields: [
      "id",
      "code",
      "is_automatic",
      "type",
      "status",
      "limit",
      "used",
      "metadata",
      "rules.*",
      "rules.values.value",
      "application_method.*",
      "application_method.target_rules.*",
      "application_method.target_rules.values.value",
      "application_method.buy_rules.*",
      "application_method.buy_rules.values.value",
      "campaign.*",
      "campaign.budget.*",
    ],
    filters: { id: req.params.id },
  })
  const promotion = data[0] as unknown as PromotionForPost | undefined
  if (!promotion) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Discount not found")
  }

  const names: RuleNames = new Map()
  const rules = [
    ...(promotion.rules ?? []),
    ...(promotion.application_method?.target_rules ?? []),
    ...(promotion.application_method?.buy_rules ?? []),
  ]
  for (const rule of rules) {
    const attribute = rule?.attribute ?? ""
    const ids = (rule?.values ?? []).map((item) => item?.value ?? "").filter(Boolean)
    if (/country_code$/.test(attribute)) {
      for (const id of ids) {
        const code = id.toUpperCase()
        names.set(id, {
          en: new Intl.DisplayNames("en", { type: "region" }).of(code) ?? code,
          ur: new Intl.DisplayNames("ur", { type: "region" }).of(code) ?? code,
        })
      }
      continue
    }
    const source = NAMED.find(({ match }) => match.test(attribute))
    if (!source || !ids.length) {
      continue
    }
    const { data: records } = await query.graph({
      entity: source.entity,
      fields: ["id", source.label, ...(["product", "product_category", "product_collection"].includes(source.entity) ? ["metadata"] : [])],
      filters: { id: ids },
    })
    for (const record of records as Record<string, unknown>[]) {
      const en = String(record[source.label] ?? "")
      const meta = (record.metadata ?? {}) as Record<string, unknown>
      names.set(String(record.id), {
        en,
        ur: meta.translation_ur_reviewed && meta.title_ur ? String(meta.title_ur) : String(meta.name_ur || en),
      })
    }
  }

  res.json({ promotion: describePromotion(promotion, names) })
}
