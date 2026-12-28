import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { sendTestEmailWorkflow } from "../../../../workflows/smtp/send-test-email"

type TestBody = {
  to: string
}

export async function POST(
  req: AuthenticatedMedusaRequest<TestBody>,
  res: MedusaResponse
) {
  const { result } = await sendTestEmailWorkflow(req.scope).run({
    input: {
      to: req.validatedBody.to,
    },
  })

  res.json({ result })
}
