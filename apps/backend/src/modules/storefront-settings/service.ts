import { MedusaService } from "@medusajs/framework/utils"
import StorefrontSettings from "./models/storefront-settings"

class StorefrontSettingsModuleService extends MedusaService({
  StorefrontSettings,
}) {}

export default StorefrontSettingsModuleService
