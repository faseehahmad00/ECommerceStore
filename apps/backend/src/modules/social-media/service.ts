import { MedusaService } from "@medusajs/framework/utils"
import SocialProduct from "./models/social-product"
import SocialTemplate from "./models/social-template"
import SocialTemplateVersion from "./models/social-template-version"

class SocialMediaModuleService extends MedusaService({
  SocialTemplate,
  SocialTemplateVersion,
  SocialProduct,
}) {}

export default SocialMediaModuleService
