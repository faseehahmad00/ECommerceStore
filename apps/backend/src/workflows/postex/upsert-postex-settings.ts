import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { POSTEX_MODULE } from "../../modules/postex"
import type PostexModuleService from "../../modules/postex/service"
import type { PostexSettingsInput } from "../../modules/postex/service"

const upsertPostexSettingsStep = createStep(
  "upsert-postex-settings",
  async (input: PostexSettingsInput, { container }) => {
    const postex: PostexModuleService = container.resolve(POSTEX_MODULE)
    const settings = await postex.upsertSettings(input)
    return new StepResponse(settings)
  }
)

export const upsertPostexSettingsWorkflow = createWorkflow(
  "upsert-postex-settings",
  (input: PostexSettingsInput) => {
    const settings = upsertPostexSettingsStep(input)
    return new WorkflowResponse(settings)
  }
)
