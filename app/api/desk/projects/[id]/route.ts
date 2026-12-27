import { type NextRequest } from "next/server"
import { z } from "zod"
import { handleDeskError, privateJson, requireDeskAuth } from "@/lib/desk/api-utils"
import { deleteProject, updateProject } from "@/lib/desk/d1"

const updateProjectSchema = z.object({
  clientName: z.string().trim().min(1).max(160).optional(),
  clientEmail: z.string().trim().email().max(200).optional(),
  projectName: z.string().trim().min(1).max(200).optional(),
  quotationRef: z.string().trim().max(120).optional(),
  agreedTotal: z.coerce.number().int().min(0).optional(),
  completionPct: z.coerce.number().int().min(0).max(100).optional(),
  currentStage: z.string().trim().min(1).max(180).optional(),
  status: z.enum(["active", "completed", "archived"]).optional(),
  notes: z.string().trim().max(1000).optional(),
})

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireDeskAuth()
  if (unauth) return unauth

  try {
    const { id } = await context.params
    const body = await request.json()
    const parsed = updateProjectSchema.parse(body)
    const project = await updateProject(id, parsed)
    if (!project) {
      return privateJson({ error: "Project not found" }, 404)
    }
    return privateJson({ project })
  } catch (error) {
    return handleDeskError(error, "Failed to update project")
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const unauth = await requireDeskAuth()
  if (unauth) return unauth

  try {
    const { id } = await context.params
    const deleted = await deleteProject(id)
    if (!deleted) {
      return privateJson({ error: "Project not found" }, 404)
    }
    return privateJson({ ok: true })
  } catch (error) {
    return handleDeskError(error, "Failed to delete project")
  }
}
