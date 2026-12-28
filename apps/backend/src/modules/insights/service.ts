import { MedusaService } from "@medusajs/framework/utils"
import StorefrontEvent from "./models/storefront-event"
import type { InsightEventRecord } from "../../lib/storefront-insights"

class InsightsModuleService extends MedusaService({
  StorefrontEvent,
}) {
  async recordEvents(events: InsightEventRecord[]) {
    if (!events.length) {
      return []
    }
    return this.createStorefrontEvents(events)
  }
}

export default InsightsModuleService
