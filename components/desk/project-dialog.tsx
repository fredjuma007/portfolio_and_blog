"use client"

import { useEffect, useState } from "react"
import { Loader2, Trash2 } from "lucide-react"
import { toast } from "sonner"
import type { DeskProject, ProjectStatus } from "@/lib/desk/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Slider } from "@/components/ui/slider"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface ProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editingProject: DeskProject | null
  onSaved: (project: DeskProject) => void
  onDeleted: (projectId: string) => void
}

export function ProjectDialog({
  open,
  onOpenChange,
  editingProject,
  onSaved,
  onDeleted,
}: ProjectDialogProps) {
  const isEditing = Boolean(editingProject)

  const [clientName, setClientName] = useState("")
  const [clientEmail, setClientEmail] = useState("")
  const [projectName, setProjectName] = useState("")
  const [quotationRef, setQuotationRef] = useState("")
  const [agreedTotal, setAgreedTotal] = useState("")
  const [completionPct, setCompletionPct] = useState(0)
  const [currentStage, setCurrentStage] = useState("Commencement")
  const [status, setStatus] = useState<ProjectStatus>("active")
  const [notes, setNotes] = useState("")
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    if (editingProject) {
      setClientName(editingProject.clientName)
      setClientEmail(editingProject.clientEmail)
      setProjectName(editingProject.projectName)
      setQuotationRef(editingProject.quotationRef)
      setAgreedTotal(String(editingProject.agreedTotal))
      setCompletionPct(editingProject.completionPct)
      setCurrentStage(editingProject.currentStage)
      setStatus(editingProject.status)
      setNotes(editingProject.notes)
    } else {
      setClientName("")
      setClientEmail("")
      setProjectName("")
      setQuotationRef("")
      setAgreedTotal("")
      setCompletionPct(0)
      setCurrentStage("Commencement")
      setStatus("active")
      setNotes("")
    }
  }, [open, editingProject])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return

    const totalInt = Number.parseInt(agreedTotal.replace(/,/g, ""), 10)
    if (!Number.isFinite(totalInt) || totalInt < 0) {
      toast.error("Enter a valid agreed project total in KES")
      return
    }

    setSaving(true)
    try {
      const url = isEditing
        ? `/api/desk/projects/${editingProject!.id}`
        : "/api/desk/projects"
      const method = isEditing ? "PATCH" : "POST"

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName,
          clientEmail,
          projectName,
          quotationRef,
          agreedTotal: totalInt,
          completionPct,
          currentStage,
          status,
          notes,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        project?: DeskProject
        error?: string
      }

      if (!res.ok || !data.project) {
        toast.error(data.error || "Failed to save project")
        return
      }

      toast.success(isEditing ? "Project updated" : "Project added to ledger")
      onSaved(data.project)
      onOpenChange(false)
    } catch {
      toast.error("Network error while saving project")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!editingProject || deleting) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/desk/projects/${editingProject.id}`, {
        method: "DELETE",
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        toast.error(data.error || "Failed to delete project")
        return
      }
      toast.success("Project removed")
      setConfirmDeleteOpen(false)
      onOpenChange(false)
      onDeleted(editingProject.id)
    } catch {
      toast.error("Network error while deleting project")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-xl bg-white dark:bg-[#0d1117] border-slate-200 dark:border-slate-800 max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isEditing ? "Edit Client Project" : "New Client Project"}</DialogTitle>
            <DialogDescription>
              Clients do not need an account—enter their project details here to track balances and dispatch PDF payment receipts.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="proj-client-name">Client / Business Name</Label>
                <Input
                  id="proj-client-name"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. The Writers Pen"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="proj-client-email">Client Email</Label>
                <Input
                  id="proj-client-email"
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="client@business.com"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="proj-name">Project Name</Label>
                <Input
                  id="proj-name"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="e.g. Online Bookstore & Author Portal"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="proj-qref">Quotation Ref (optional)</Label>
                <Input
                  id="proj-qref"
                  value={quotationRef}
                  onChange={(e) => setQuotationRef(e.target.value)}
                  placeholder="FJ-TWP-2026-1213"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="proj-total">Agreed Project Total (KES)</Label>
                <Input
                  id="proj-total"
                  type="number"
                  min={0}
                  step={1}
                  value={agreedTotal}
                  onChange={(e) => setAgreedTotal(e.target.value)}
                  placeholder="150000"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="proj-stage">Current Stage / Milestone</Label>
                <Input
                  id="proj-stage"
                  value={currentStage}
                  onChange={(e) => setCurrentStage(e.target.value)}
                  placeholder="Commencement / Week 4 MVP"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Project Completion</Label>
                <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                  {completionPct}%
                </span>
              </div>
              <Slider
                value={[completionPct]}
                min={0}
                max={100}
                step={5}
                onValueChange={(vals) => setCompletionPct(vals[0] ?? 0)}
              />
            </div>

            {isEditing && (
              <div className="space-y-1.5">
                <Label>Project Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="proj-notes">Internal Notes (private, never emailed)</Label>
              <Textarea
                id="proj-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. 50% deposit + 50% completion split, Phase 1 scope..."
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              {isEditing && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="sm:mr-auto"
                >
                  <Trash2 className="w-4 h-4 mr-1.5" />
                  Delete
                </Button>
              )}
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-500 text-white"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : isEditing ? (
                  "Save Changes"
                ) : (
                  "Create Project"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete project &amp; payment history?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes <strong>{editingProject?.projectName}</strong> and all recorded payments from your D1 ledger. Consider changing status to <strong>Archived</strong> instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void handleDelete()
              }}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-500 text-white"
            >
              {deleting ? "Deleting..." : "Delete Permanently"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
