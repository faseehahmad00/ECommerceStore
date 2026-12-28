import type { SearchTypes } from "@medusajs/framework/types";
import {
  defineSearchIndex,
  graphConsume,
  graphSeed,
  search,
} from "@medusajs/framework/utils";

import { letterNumberSearchBlob } from "./helpers/letter-number";
import { ProductOptionRow, toOptionValues } from "./helpers/option-values";
import { loadPricing, priceFields, toProductPricing } from "./helpers/pricing";
import { resolveProductIds } from "./helpers/resolve-product-ids";
import { resolveSortGroup } from "./helpers/sort-group";

const PRODUCT_GRAPH_FIELDS = [
  "id",
  "title",
  "description",
  "handle",
  "thumbnail",
  "status",
  "created_at",
  "metadata",
  "sales_channels.id",
  "categories.name",
  "tags.value",
  "options.title",
  "options.values.value",
];

type ProductRow = {
  id: string;
  title?: string | null;
  description?: string | null;
  handle?: string | null;
  thumbnail?: string | null;
  status?: string | null;
  created_at?: string | Date | null;
  deleted_at?: string | Date | null;
  metadata?: Record<string, unknown> | null;
  sales_channels?: ({ id?: string | null } | null)[] | null;
  categories?: ({ name?: string | null } | null)[] | null;
  tags?: ({ value?: string | null } | null)[] | null;
  options?: ProductOptionRow[] | null;
};

const productFields = search.define({
  id: search.keyword().filterable().retrievable(),
  // Read by `/store/search` to scope the index; never returned to hits.
  status: search.keyword().filterable().retrievable(false),
  sales_channel_ids: search.keyword().array().filterable().retrievable(false),
  title: search.text().searchable({ weight: 3 }).sortable().retrievable(),
  // Reviewed Urdu title (metadata.title_ur once translation_ur_reviewed is
  // set), shown on /ur pages and matched by Urdu queries.
  title_ur: search.text().searchable({ weight: 3 }).retrievable(),
  // Compact / spaced / hyphen letter-number aliases (L112 ↔ L 112 ↔ L-112).
  title_aliases: search.text().searchable({ weight: 3 }),
  description: search.text().searchable({ weight: 1 }),
  handle: search.keyword().retrievable(),
  // Returned on hits only: never filtered, sorted or faceted on.
  thumbnail: search.keyword().retrievable(),
  created_at: search.date().sortable().retrievable(),
  // metadata.sort_group, 0 when unset: a higher number lists the product later.
  sort_group: search.integer().filterable().sortable().retrievable(),
  category: search.keyword().array().filterable().facetable().retrievable(),
  brand: search
    .keyword()
    .filterable()
    .facetable()
    .searchable({ weight: 2 })
    .retrievable(),
  // Brand name in Urdu (metadata.brand_ur), shown on /ur pages.
  brand_ur: search.text().searchable({ weight: 2 }).retrievable(),
  // Brand + tags for free-text recall.
  search_blob: search.text().searchable({ weight: 2 }),
  labels: search
    .keyword()
    .array()
    .searchable({ weight: 2 })
    .filterable()
    .facetable()
    .retrievable(),
  option_values: search
    .keyword()
    .array()
    .searchable({ weight: 2 })
    .filterable()
    .facetable()
    .retrievable(),
  in_stock: search.boolean().filterable().facetable().retrievable(),
  ...priceFields,
});

type ProductDocument = SearchTypes.InferSearchDocumentType<
  typeof productFields
>;

/** Same truthy values as the storefront's `isUrduReviewed`. */
function isUrduReviewed(metadata: Record<string, unknown> | null | undefined) {
  const value = metadata?.translation_ur_reviewed;
  return value === true || value === "true" || value === 1 || value === "1";
}

function metadataText(
  metadata: Record<string, unknown> | null | undefined,
  key: string,
) {
  const value = metadata?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** metadata.title_ur, only once a person has reviewed the Urdu text. */
function reviewedUrduTitle(metadata: Record<string, unknown> | null | undefined) {
  if (!isUrduReviewed(metadata)) {
    return null;
  }
  const value = metadata?.title_ur;
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function toDocument(
  product: ProductRow,
  pricing: Parameters<typeof toProductPricing>[0],
): ProductDocument {
  const category = (product.categories ?? [])
    .map((productCategory) => productCategory?.name?.trim())
    .filter((name): name is string => Boolean(name));
  const labels = (product.tags ?? [])
    .map((tag) => tag?.value?.trim())
    .filter((value): value is string => Boolean(value));
  const salesChannelIds = (product.sales_channels ?? [])
    .map((salesChannel) => salesChannel?.id?.trim())
    .filter((id): id is string => Boolean(id));
  const brand = metadataText(product.metadata, "brand");

  const searchBlob = [brand, ...labels]
    .filter(Boolean)
    .join(" ")

  return {
    id: product.id,
    status: product.status ?? null,
    sales_channel_ids: salesChannelIds,
    title: product.title ?? null,
    title_ur: reviewedUrduTitle(product.metadata),
    title_aliases: letterNumberSearchBlob(product.title),
    description: product.description ?? null,
    handle: product.handle ?? null,
    thumbnail: product.thumbnail ?? null,
    created_at: product.created_at ?? null,
    sort_group: resolveSortGroup(product),
    category,
    brand,
    brand_ur: metadataText(product.metadata, "brand_ur"),
    search_blob: searchBlob || null,
    labels,
    option_values: toOptionValues(product.options),
    // Published catalogue entries are treated as orderable; finer inventory
    // sync can refine this later when stock events are indexed.
    in_stock: (product.status ?? "published") === "published",
    ...toProductPricing(pricing),
  };
}

/**
 * A row that returns no document leaves
 * the index: the helpers turn it into a delete on `consume` and on the
 * catch-up pass.
 */
const source = {
  fields: PRODUCT_GRAPH_FIELDS,
  transform: async (
    rows: ProductRow[],
    context: SearchTypes.SearchIngestionContext,
  ) => {
    const pricing = await loadPricing(
      rows.map((row) => row.id),
      context,
    );

    return rows.map((row) => toDocument(row, pricing.get(row.id)));
  },
};

/**
 * Everything a document is built from, so a change to any of it re-indexes the
 * products it touches. Only `product.deleted` removes documents: a deleted
 * variant, option, tag or category means the product has to be re-read.
 *
 * TODO: price lists emit no events (create, update, delete, batch prices).
 * TODO: price lists crossing their start or end date change prices silently.
 * TODO: linkProductsToSalesChannelWorkflow emits nothing.
 * TODO: batchLinkProductsToCategoryWorkflow emits nothing.
 * TODO: upsertVariantPricesWorkflow emits nothing when called directly.
 */
const PRODUCT_EVENTS = [
  "product.created",
  "product.updated",
  "product.deleted",
  "product-variant.created",
  "product-variant.updated",
  "product-variant.deleted",
  "product-option.created",
  "product-option.updated",
  "product-option.deleted",
  "product-option-value.updated",
  "product-option-value.deleted",
  "product-tag.updated",
  "product-tag.deleted",
  "product-category.updated",
  "product-category.deleted",
  "sales-channel.deleted",
];

export default defineSearchIndex({
  name: "product",
  entity: "product",
  primary_key: "id",
  fields: productFields,
  settings: {
    typo_tolerance: {
      enabled: true,
      min_word_size_for_one_typo: 4,
    },
  },
  events: PRODUCT_EVENTS,
  consume: graphConsume<typeof productFields, ProductRow>({
    ...source,
    resolve_ids: resolveProductIds,
    is_delete: (event) => event.name === "product.deleted",
  }),
  seed: graphSeed<typeof productFields, ProductRow>(source),
});
