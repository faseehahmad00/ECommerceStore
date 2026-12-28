import {
  authenticate,
  configureStoreSearch,
  defineMiddlewares,
  validateAndTransformBody,
} from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import { PostStoreCustomerPasswordSchema } from "./store/customers/me/password/validators"
import {
  PostAdminSmtpSchema,
  PostAdminSmtpTestSchema,
} from "./admin/smtp/validators"
import {
  PostAdminPostexAssignSchema,
  PostAdminPostexSettingsSchema,
  PostAdminPostexShipSchema,
} from "./admin/postex/validators"
import { authRateLimitBackup } from "./middlewares/auth-rate-limit"
import { exposeOrderPaymentMethod } from "./middlewares/expose-order-payment-method"
import { blockAdminRegister } from "./middlewares/block-admin-register"
import {
  clampStoreProductLimit,
  clampStoreProductLimitAgain,
} from "./middlewares/clamp-product-limit"
import { loadStoreDetails } from "./middlewares/load-store-details"
import { normalizeCartPhone } from "./middlewares/normalize-cart-phone"
import { validateCartCity } from "./middlewares/validate-cart-city"
import { enforcePasswordPolicy } from "./middlewares/password-policy"
import { requireOrderAccess } from "./middlewares/require-order-access"
import { guardBankTransferPromo } from "./middlewares/guard-bank-transfer-promo"
import {
  stripProductTagProducts,
  stripStoreProductFields,
} from "./middlewares/strip-store-product-fields"
import { patchPromotionMaxCap } from "./middlewares/patch-promotion-max-cap"
import { uppercasePromotionCode } from "./middlewares/uppercase-promotion-code"
import { enforceOneTimePromotionLimit } from "./middlewares/enforce-one-time-promotion-limit"
import { PostAdminStoreFrontAssetsSchema } from "./admin/store-front-assets/validators"
import { PostStoreContactSchema } from "./store/contact/validators"
import { PostStoreInsightsSchema } from "./store/insights/validators"
import { PostStoreProductReviewSchema } from "./store/product-reviews/validators"
import { PostAdminProductReviewSchema } from "./admin/product-reviews/validators"
import {
  PostAdminProductsPostedSchema,
  PostAdminSocialTemplateSchema,
  PostAdminSocialTemplateUpdateSchema,
  PostAdminSocialWordsSchema,
} from "./admin/social-media/validators"

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
    {
      matcher: /^\/(store|admin)/,
      middlewares: [patchPromotionMaxCap],
    },
    {
      matcher: "/admin/insights*",
      middlewares: [loadStoreDetails],
    },
    {
      matcher: "/admin/shop-orders*",
      middlewares: [loadStoreDetails],
    },
    {
      methods: ["POST"],
      matcher: "/admin/promotions",
      middlewares: [uppercasePromotionCode, enforceOneTimePromotionLimit],
      additionalDataValidator: {
        max_discount_amount: z.union([z.number(), z.string(), z.null()]).optional(),
      },
    },
    {
      methods: ["POST"],
      matcher: "/admin/promotions/:id",
      middlewares: [uppercasePromotionCode, enforceOneTimePromotionLimit],
      additionalDataValidator: {
        max_discount_amount: z.union([z.number(), z.string(), z.null()]).optional(),
      },
    },
    {
      methods: ["POST"],
      matcher: "/store/search",
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
    {
      methods: ["POST"],
      matcher: "/admin/smtp",
      middlewares: [validateAndTransformBody(PostAdminSmtpSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/admin/smtp/test",
      middlewares: [validateAndTransformBody(PostAdminSmtpTestSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/admin/postex/settings",
      middlewares: [validateAndTransformBody(PostAdminPostexSettingsSchema)],
    },
    {
      methods: ["POST"],
      // Page texts can be long, above the default 100 KB limit.
      matcher: "/admin/store-front-assets",
      bodyParser: { sizeLimit: "2mb" },
      middlewares: [validateAndTransformBody(PostAdminStoreFrontAssetsSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/admin/postex/orders/:id/assign",
      middlewares: [validateAndTransformBody(PostAdminPostexAssignSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/admin/postex/orders/:id/ship",
      middlewares: [validateAndTransformBody(PostAdminPostexShipSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/store/product-reviews",
      middlewares: [
        authenticate("customer", ["session", "bearer"]),
        validateAndTransformBody(PostStoreProductReviewSchema),
      ],
    },
    {
      methods: ["POST"],
      matcher: "/store/customers/me/password",
      middlewares: [
        authenticate("customer", ["session", "bearer"]),
        authRateLimitBackup,
        validateAndTransformBody(PostStoreCustomerPasswordSchema),
      ],
    },
    {
      methods: ["GET"],
      matcher: "/store/product-reviews/eligibility",
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
    {
      methods: ["POST"],
      matcher: "/admin/product-reviews/:id",
      middlewares: [validateAndTransformBody(PostAdminProductReviewSchema)],
    },
    {
      // Templates are whole pages of HTML, above the default 100 KB limit.
      methods: ["POST"],
      matcher: "/admin/social-media/templates",
      bodyParser: { sizeLimit: "2mb" },
      middlewares: [validateAndTransformBody(PostAdminSocialTemplateSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/admin/social-media/templates/:id",
      bodyParser: { sizeLimit: "2mb" },
      middlewares: [validateAndTransformBody(PostAdminSocialTemplateUpdateSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/admin/social-media/products/posted",
      middlewares: [validateAndTransformBody(PostAdminProductsPostedSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/admin/social-media/products/:id/words",
      middlewares: [validateAndTransformBody(PostAdminSocialWordsSchema)],
    },
    {
      methods: ["GET"],
      matcher: "/store/orders/:id",
      middlewares: [
        authenticate("customer", ["session", "bearer"], {
          allowUnauthenticated: true,
        }),
        requireOrderAccess,
        exposeOrderPaymentMethod,
      ],
    },
    {
      methods: ["POST"],
      matcher: "/auth/customer/emailpass/register",
      middlewares: [authRateLimitBackup, enforcePasswordPolicy],
    },
    {
      methods: ["POST"],
      matcher: "/auth/user/emailpass/register",
      middlewares: [authRateLimitBackup, blockAdminRegister, enforcePasswordPolicy],
    },
    {
      methods: ["POST"],
      matcher: "/auth/customer/emailpass/update",
      middlewares: [enforcePasswordPolicy],
    },
    {
      methods: ["POST"],
      matcher: "/auth/customer/emailpass",
      middlewares: [authRateLimitBackup],
    },
    {
      methods: ["POST"],
      matcher: "/auth/user/emailpass",
      middlewares: [authRateLimitBackup],
    },
    {
      methods: ["GET"],
      matcher: "/store/products",
      middlewares: [
        clampStoreProductLimit,
        clampStoreProductLimitAgain,
        stripStoreProductFields,
      ],
    },
    {
      methods: ["GET"],
      matcher: "/store/products/:id",
      middlewares: [stripStoreProductFields],
    },
    {
      methods: ["GET"],
      matcher: "/store/product-tags*",
      middlewares: [stripProductTagProducts],
    },
    {
      methods: ["POST"],
      matcher: "/store/contact",
      middlewares: [validateAndTransformBody(PostStoreContactSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/store/insights",
      middlewares: [validateAndTransformBody(PostStoreInsightsSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/store/carts",
      middlewares: [normalizeCartPhone, validateCartCity],
    },
    {
      methods: ["POST"],
      matcher: "/store/carts/:id",
      middlewares: [normalizeCartPhone, validateCartCity, guardBankTransferPromo],
    },
    {
      methods: ["POST"],
      matcher: "/store/carts/:id/complete",
      middlewares: [guardBankTransferPromo],
    },
    {
      methods: ["POST"],
      matcher: "/store/carts/:id/promotions",
      middlewares: [guardBankTransferPromo],
    },
  ],
})
