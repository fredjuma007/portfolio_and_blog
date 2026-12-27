import { type NextRequest } from "next/server"
import { z } from "zod"
import { handleDeskError, privateJson, requireDeskAuth } from "@/lib/desk/api-utils"
import {
  DeskConfigError,
  createProject,
  getD1EnvStatus,
  listProjectsWithPayments,
} from "@/lib/desk/d1"
import { getMailEnvStatus } from "@/lib/desk/mailer"

const createProjectSchema = z.object({
  clientName: z.string().trim().min(1, "Client name is required").max(160),
  clientEmail: z.string().trim().email("Valid client email is required").max(200),
  projectName: z.string().trim().min(1, "Project name is required").max(200),
  quotationRef: z.string().trim().max(120).optional().default(""),
  agreedTotal: z.coerce.number().int().min(0, "Agreed total must be 0 or more"),
  completionPct: z.coerce.number().int().min(0).max(100).optional().default(0),
  currentStage: z.string().trim().min(1).max(180).optional().default("Commencement"),
  status: z.enum(["active", "completed", "archived"]).optional().default("active"),
  notes: z.string().trim().max(1000).optional().default(""),
})

export async function GET() {
  const unauth = await requireDeskAuth()
  if (unauth) return unauth

  const d1 = getD1EnvStatus()
  const mail = getMailEnvStatus()

  if (!d1.configured) {
    return privateJson({
      projects: [],
      d1,
      mail,
    })
  }

  try {
    const projects = await listProjectsWithPayments()
    return privateJson({ projects, d1, mail })
  } catch (error) {
    if (error instanceof DeskConfigError) {
      return privateJson({ projects: [], d1, mail })
    }
    return handleDeskError(error, "Failed to load projects")
  }
}

export async function POST(request: NextRequest) {
  const unauth = await requireDeskAuth()
  if (unauth) return unauth

  try {
    const body = await request.json()
    const parsed = createProjectSchema.parse(body)
    const project = await createProject(parsed)
    return privateJson({ project }, 201)
  } catch (error) {
    return handleDeskError(error, "Failed to create project")
  }
}
