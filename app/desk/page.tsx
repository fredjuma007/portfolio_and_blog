import { getAuthEnvStatus, isDeskAuthenticated } from "@/lib/desk/auth"
import { DeskLogin } from "@/components/desk/desk-login"
import { DeskWorkspace } from "@/components/desk/desk-workspace"

export const dynamic = "force-dynamic"

export default async function DeskPage() {
  const [authenticated, authStatus] = await Promise.all([
    isDeskAuthenticated(),
    Promise.resolve(getAuthEnvStatus()),
  ])

  if (!authenticated) {
    return (
      <DeskLogin
        authConfigured={authStatus.configured}
        missingAuthVars={authStatus.missing}
      />
    )
  }

  return <DeskWorkspace />
}
