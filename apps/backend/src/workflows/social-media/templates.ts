import { isDeepStrictEqual } from "util"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { SOCIAL_MEDIA_MODULE } from "../../modules/social-media"
import type SocialMediaModuleService from "../../modules/social-media/service"
import type { TemplateContent, TemplateImages } from "../../modules/social-media/types"

export type SocialTemplateInput = Omit<TemplateContent, "images"> & {
  images?: TemplateImages | null
  is_active?: boolean
  rank?: number
}

export type UpdateSocialTemplateInput = {
  id: string
  /** The admin user making the change, for the history. */
  changed_by?: string
} & Partial<SocialTemplateInput>

/** Versions kept for each template. */
const KEEP_VERSIONS = 50

const createTemplateStep = createStep(
  "create-social-template",
  async (input: SocialTemplateInput, { container }) => {
    const social: SocialMediaModuleService = container.resolve(SOCIAL_MEDIA_MODULE)
    const template = await social.createSocialTemplates(input)
    return new StepResponse(template, template.id)
  },
  async (id, { container }) => {
    if (id) {
      const social: SocialMediaModuleService = container.resolve(SOCIAL_MEDIA_MODULE)
      await social.deleteSocialTemplates(id)
    }
  }
)

export const createSocialTemplateWorkflow = createWorkflow(
  "create-social-template",
  (input: SocialTemplateInput) => new WorkflowResponse(createTemplateStep(input))
)

const updateTemplateStep = createStep(
  "update-social-template",
  async ({ changed_by, ...change }: UpdateSocialTemplateInput, { container }) => {
    const social: SocialMediaModuleService = container.resolve(SOCIAL_MEDIA_MODULE)
    const { id, is_active, rank, name, type, html_en, html_ur, css, caption_en, caption_ur, images } =
      await social.retrieveSocialTemplate(change.id)
    const content = {
      name,
      type,
      html_en,
      html_ur,
      css,
      caption_en,
      caption_ur,
      images: images as TemplateImages | null,
    } satisfies TemplateContent
    const template = await social.updateSocialTemplates(change)

    // Switching a template on or off is not a change to its design.
    const edited = (Object.keys(content) as (keyof TemplateContent)[]).some(
      (key) => change[key] !== undefined && !isDeepStrictEqual(change[key], content[key])
    )
    const version = edited
      ? await social.createSocialTemplateVersions({
          template_id: id,
          content,
          replaced_by: changed_by ?? null,
        })
      : null
    return new StepResponse(template, {
      template: { id, is_active, rank, ...content },
      version: version?.id ?? null,
    })
  },
  async (undo, { container }) => {
    if (undo) {
      const social: SocialMediaModuleService = container.resolve(SOCIAL_MEDIA_MODULE)
      await social.updateSocialTemplates(undo.template)
      if (undo.version) {
        await social.deleteSocialTemplateVersions(undo.version)
      }
    }
  }
)

const trimTemplateHistoryStep = createStep(
  "trim-social-template-history",
  async (template_id: string, { container }) => {
    const social: SocialMediaModuleService = container.resolve(SOCIAL_MEDIA_MODULE)
    const old = await social.listSocialTemplateVersions(
      { template_id },
      { select: ["id"], skip: KEEP_VERSIONS, take: 100, order: { created_at: "DESC" } }
    )
    if (old.length) {
      await social.deleteSocialTemplateVersions(old.map((version) => version.id))
    }
    return new StepResponse(old.length)
  }
)

/** Changes a template, and keeps how it was before in its history. */
export const updateSocialTemplateWorkflow = createWorkflow(
  "update-social-template",
  (input: UpdateSocialTemplateInput) => {
    const template = updateTemplateStep(input)
    trimTemplateHistoryStep(input.id)
    return new WorkflowResponse(template)
  }
)

const deleteTemplateStep = createStep(
  "delete-social-template",
  async (id: string, { container }) => {
    const social: SocialMediaModuleService = container.resolve(SOCIAL_MEDIA_MODULE)
    await social.softDeleteSocialTemplates(id)
    return new StepResponse(id, id)
  },
  async (id, { container }) => {
    if (id) {
      const social: SocialMediaModuleService = container.resolve(SOCIAL_MEDIA_MODULE)
      await social.restoreSocialTemplates(id)
    }
  }
)

export const deleteSocialTemplateWorkflow = createWorkflow(
  "delete-social-template",
  (id: string) => new WorkflowResponse(deleteTemplateStep(id))
)
