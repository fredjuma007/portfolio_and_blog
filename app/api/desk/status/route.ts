import { getAuthEnvStatus } from "@/lib/desk/auth"
import { getD1EnvStatus } from "@/lib/desk/d1"
import { getMailEnvStatus } from "@/lib/desk/mailer"
import { privateJson, requireDeskAuth } from "@/lib/desk/api-utils"

export async function GET() {
  const unauth = await requireDeskAuth()
  if (unauth) return unauth

  return privateJson({
    auth: getAuthEnvStatus(),
    d1: getD1EnvStatus(),
    mail: getMailEnvStatus(),
  })
}
