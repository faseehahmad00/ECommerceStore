import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { SOCIAL_MEDIA_MODULE } from "../modules/social-media"
import { BUILTIN_TEMPLATES } from "../modules/social-media/builtin"
import type SocialMediaModuleService from "../modules/social-media/service"

/** Saves the starting designs for social media images. Leaves existing ones alone. */
export default async function social_templates({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const social: SocialMediaModuleService = container.resolve(SOCIAL_MEDIA_MODULE)

  const saved = await social.listSocialTemplates({}, { select: ["id", "builtin_key"], take: 1000 })
  const keys = new Set(saved.map((template) => template.builtin_key))
  const missing = BUILTIN_TEMPLATES.map(({ key, ...template }, rank) => ({
    ...template,
    builtin_key: key,
    rank,
  })).filter((template) => !keys.has(template.builtin_key))

  if (missing.length) {
    await social.createSocialTemplates(missing)
  }
  logger.info(`Social media templates: ${missing.length} added, ${saved.length} already there`)
}
