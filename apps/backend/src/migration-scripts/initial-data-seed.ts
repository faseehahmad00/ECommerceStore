import { MedusaContainer } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"
import { storeCountry, storeCurrency, storeName } from "../lib/store-profile"

const CATEGORIES = ["Clothing", "Home", "Accessories"]

/** Change it in the admin under Settings > Locations & Shipping. */
const SAMPLE_SHIPPING_PRICE = 5

const IMAGE_HOST = "https://medusa-public-images.s3.eu-west-1.amazonaws.com"

/** Neutral samples, so a new store has something to look at. Delete them in the admin. */
const SAMPLE_PRODUCTS = [
  {
    title: "Classic T-Shirt",
    handle: "classic-t-shirt",
    description: "A soft cotton T-shirt for every day. This is a sample product.",
    category: "Clothing",
    images: ["tee-black-front.png", "tee-black-back.png"],
    price: 20,
    sizes: ["S", "M", "L"],
  },
  {
    title: "Vintage Sweatshirt",
    handle: "vintage-sweatshirt",
    description: "A warm sweatshirt with a relaxed fit. This is a sample product.",
    category: "Clothing",
    images: ["sweatshirt-vintage-front.png", "sweatshirt-vintage-back.png"],
    price: 45,
    sizes: ["S", "M", "L"],
  },
  {
    title: "Coffee Mug",
    handle: "coffee-mug",
    description: "A ceramic mug for hot drinks. This is a sample product.",
    category: "Home",
    images: ["coffee-mug.png"],
    price: 12,
    sizes: ["One size"],
  },
]

/** The country's English name, such as "Germany" for "de". */
function countryName(code: string) {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase()) ?? code
  } catch {
    return code.toUpperCase()
  }
}

/**
 * Runs once on an empty database. Sets up a store that can take an order:
 * one region for STORE_COUNTRY in STORE_CURRENCY, one flat delivery option,
 * payment on delivery, a publishable key and a few sample products.
 */
export default async function initial_data_seed({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const fulfillmentModule = container.resolve(Modules.FULFILLMENT)

  const country = storeCountry()
  const currency = storeCurrency()

  logger.info(`Setting up the store for ${countryName(country)} in ${currency.toUpperCase()}`)
  const {
    result: [salesChannel],
  } = await createSalesChannelsWorkflow(container).run({
    input: { salesChannelsData: [{ name: "Online store", description: "The storefront" }] },
  })
  const {
    result: [apiKey],
  } = await createApiKeysWorkflow(container).run({
    input: { api_keys: [{ title: "Storefront", type: "publishable", created_by: "" }] },
  })
  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: apiKey.id, add: [salesChannel.id] },
  })
  await createStoresWorkflow(container).run({
    input: {
      stores: [
        {
          name: storeName(),
          supported_currencies: [{ currency_code: currency, is_default: true }],
          default_sales_channel_id: salesChannel.id,
        },
      ],
    },
  })

  const {
    result: [region],
  } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: countryName(country),
          currency_code: currency,
          countries: [country],
          payment_providers: ["pp_system_default"],
        },
      ],
    },
  })
  await createTaxRegionsWorkflow(container).run({
    input: [{ country_code: country, provider_id: "tp_system" }],
  })

  const {
    result: [stockLocation],
  } = await createStockLocationsWorkflow(container).run({
    input: {
      locations: [
        {
          name: "Main warehouse",
          address: { city: "", country_code: country.toUpperCase(), address_1: "" },
        },
      ],
    },
  })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  })

  // Medusa's own migration scripts create the default shipping profile.
  const {
    data: [shippingProfile],
  } = await query.graph({ entity: "shipping_profile", fields: ["id"] })

  const fulfillmentSet = await fulfillmentModule.createFulfillmentSets({
    name: "Delivery",
    type: "shipping",
    service_zones: [
      { name: countryName(country), geo_zones: [{ country_code: country, type: "country" }] },
    ],
  })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
  })
  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Standard delivery",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: fulfillmentSet.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        type: { label: "Standard", description: "Standard delivery", code: "standard" },
        prices: [
          { currency_code: currency, amount: SAMPLE_SHIPPING_PRICE },
          { region_id: region.id, amount: SAMPLE_SHIPPING_PRICE },
        ],
        rules: [
          { attribute: "enabled_in_store", value: "true", operator: "eq" },
          { attribute: "is_return", value: "false", operator: "eq" },
        ],
      },
    ],
  })
  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: { id: stockLocation.id, add: [salesChannel.id] },
  })

  if (process.env.STORE_SAMPLE_PRODUCTS === "false") {
    logger.info("Store ready, without sample products")
    return
  }

  const { result: categories } = await createProductCategoriesWorkflow(container).run({
    input: { product_categories: CATEGORIES.map((name) => ({ name, is_active: true })) },
  })
  await createProductsWorkflow(container).run({
    input: {
      products: SAMPLE_PRODUCTS.map((product) => ({
        title: product.title,
        handle: product.handle,
        description: product.description,
        status: ProductStatus.PUBLISHED,
        shipping_profile_id: shippingProfile.id,
        category_ids: categories
          .filter((category) => category.name === product.category)
          .map((category) => category.id),
        metadata: { brand: "Sample Brand" },
        images: product.images.map((file) => ({ url: `${IMAGE_HOST}/${file}` })),
        options: [{ title: "Size", values: product.sizes }],
        variants: product.sizes.map((size) => ({
          title: size,
          sku: `${product.handle}-${size}`.toUpperCase().replace(/[^A-Z0-9]+/g, "-"),
          options: { Size: size },
          prices: [{ amount: product.price, currency_code: currency }],
        })),
        sales_channels: [{ id: salesChannel.id }],
      })),
    },
  })

  const { data: inventoryItems } = await query.graph({ entity: "inventory_item", fields: ["id"] })
  await createInventoryLevelsWorkflow(container).run({
    input: {
      inventory_levels: inventoryItems.map((item) => ({
        location_id: stockLocation.id,
        stocked_quantity: 1000,
        inventory_item_id: item.id,
      })),
    },
  })
  logger.info("Store ready, with sample products")
}
