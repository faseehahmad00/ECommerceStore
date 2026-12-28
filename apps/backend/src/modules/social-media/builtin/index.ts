import { CAPTIONS } from "./captions"
import multiClassic from "./multi/classic"
import multiEmerald from "./multi/emerald"
import classic from "./product/classic"
import emerald from "./product/emerald"
import priceSticker from "./product/price-sticker"
import burgundyTicket from "./promo/burgundy-ticket"
import bigFive from "./promo/big-five"
import brandBlue from "./promo/brand-blue"
import calendar from "./promo/calendar"
import addressBar from "./promo/address-bar"
import priceTag from "./promo/price-tag"
import type { BuiltinTemplate } from "./types"

export { CAPTIONS } from "./captions"
export type { BuiltinTemplate, SocialTemplateType } from "./types"

const DESIGNS: BuiltinTemplate[] = [
  classic,
  emerald,
  priceSticker,
  multiClassic,
  multiEmerald,
  burgundyTicket,
  bigFive,
  brandBlue,
  calendar,
  addressBar,
  priceTag,
]

/** The designs the store starts with, in the order they are listed. */
export const BUILTIN_TEMPLATES = DESIGNS.map((design) => ({ ...CAPTIONS[design.type], ...design }))
