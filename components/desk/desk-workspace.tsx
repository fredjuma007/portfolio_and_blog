"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  Eye,
  FileText,
  History,
  Loader2,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"
import { buildReceiptEmail, formatKes, formatReceiptDate } from "@/lib/desk/receipt-template"
import type { DeskPayment, DeskProject, EmailStatus } from "@/lib/desk/types"
import { ProjectDialog } from "./project-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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

interface EnvStatusInfo {
  configured: boolean
  missing: string[]
  user?: string | null
}

const STAGE_PRESETS = [
  "Commencement Deposit",
  "UI / Design Review",
  "Core Development",
  "Testing & QA",
  "Final Handover",
  "Completed",
]

const SAMPLE_DEMO_PROJECT: DeskProject = {
  id: "__demo__",
  clientName: "The Writers Pen",
  clientEmail: "demo-client@example.com",
  projectName: "Online Bookstore & Author Portal (Phase 1)",
  quotationRef: "FJ-TWP-2026-1213",
  agreedTotal: 150000,
  completionPct: 50,
  currentStage: "Core Development",
  status: "active",
  notes: "Preview-only demo record (D1 not connected yet).",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  totalPaid: 75000,
  balanceLeft: 75000,
  payments: [],
}

function EmailStatusBadge({ status }: { status: EmailStatus }) {
  if (status === "sent") {
    return (
      <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
        Sent
      </Badge>
    )
  }
  if (status === "failed") {
    return (
      <Badge className="bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30">
        Failed
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="text-slate-500 dark:text-slate-400">
      Not Sent
    </Badge>
  )
}

export function DeskWorkspace() {
  const router = useRouter()

  const [projects, setProjects] = useState<DeskProject[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [d1Status, setD1Status] = useState<EnvStatusInfo>({ configured: true, missing: [] })
  const [mailStatus, setMailStatus] = useState<EnvStatusInfo>({ configured: true, missing: [] })
  const [loading, setLoading] = useState(true)
  const [demoMode, setDemoMode] = useState(false)

  // Rail search & filter
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "completed">("all")

  // Project create/edit modal
  const [projectDialogOpen, setProjectDialogOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<DeskProject | null>(null)

  // Payment dispatch form state
  const [amountPaid, setAmountPaid] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("M-Pesa")
  const [paymentRef, setPaymentRef] = useState("")
  const [completionPct, setCompletionPct] = useState(50)
  const [currentStage, setCurrentStage] = useState("Commencement Deposit")
  const [clientNote, setClientNote] = useState("")
  const [sendImmediately, setSendImmediately] = useState(true)

  // Busy & modal states
  const [submittingPayment, setSubmittingPayment] = useState(false)
  const [sendingTest, setSendingTest] = useState(false)
  const [previewingPdf, setPreviewingPdf] = useState(false)
  const [confirmSendOpen, setConfirmSendOpen] = useState(false)
  const [resendTarget, setResendTarget] = useState<DeskPayment | null>(null)
  const [resendingId, setResendingId] = useState<string | null>(null)
  const [historyPreviewPayment, setHistoryPreviewPayment] = useState<DeskPayment | null>(null)

  const loadProjects = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/desk/projects", { cache: "no-store" })
      if (res.status === 401) {
        router.refresh()
        return
      }
      const data = (await res.json()) as {
        projects?: DeskProject[]
        d1?: EnvStatusInfo
        mail?: EnvStatusInfo
        error?: string
      }
      if (!res.ok) {
        toast.error(data.error || "Failed to load ledger")
        return
      }
      const loaded = data.projects ?? []
      setProjects(loaded)
      if (data.d1) setD1Status(data.d1)
      if (data.mail) setMailStatus(data.mail)

      setSelectedId((prev) => {
        if (prev && loaded.some((p) => p.id === prev)) return prev
        return loaded[0]?.id ?? null
      })
    } catch {
      toast.error("Network error while loading projects")
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    loadProjects()
  }, [loadProjects])

  const activeProjects = useMemo(() => {
    if (demoMode && !d1Status.configured && projects.length === 0) {
      return [SAMPLE_DEMO_PROJECT]
    }
    return projects
  }, [demoMode, d1Status.configured, projects])

  const selectedProject = useMemo(() => {
    if (demoMode && !d1Status.configured && projects.length === 0) {
      return SAMPLE_DEMO_PROJECT
    }
    return activeProjects.find((p) => p.id === selectedId) ?? activeProjects[0] ?? null
  }, [activeProjects, selectedId, demoMode, d1Status.configured, projects.length])

  // Sync default payment form values whenever selectedProject changes
  useEffect(() => {
    if (!selectedProject) return
    setCompletionPct(selectedProject.completionPct)
    setCurrentStage(selectedProject.currentStage || "Commencement Deposit")
    setAmountPaid(selectedProject.balanceLeft > 0 ? String(selectedProject.balanceLeft) : "")
    setPaymentRef("")
    setClientNote("")
  }, [selectedProject?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return activeProjects.filter((proj) => {
      if (statusFilter !== "all" && proj.status !== statusFilter) return false
      if (!q) return true
      return (
        proj.clientName.toLowerCase().includes(q) ||
        proj.projectName.toLowerCase().includes(q) ||
        proj.clientEmail.toLowerCase().includes(q) ||
        proj.quotationRef.toLowerCase().includes(q)
      )
    })
  }, [activeProjects, searchQuery, statusFilter])

  const numericAmount = useMemo(() => {
    const parsed = Number.parseInt(amountPaid.replace(/,/g, ""), 10)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
  }, [amountPaid])

  const projectedBalance = useMemo(() => {
    if (!selectedProject) return 0
    return Math.max(0, selectedProject.agreedTotal - (selectedProject.totalPaid + numericAmount))
  }, [selectedProject, numericAmount])

  const draftPreview = useMemo(() => {
    if (!selectedProject) return null
    return buildReceiptEmail({
      receiptNo: "FJ-RCP-PREVIEW",
      clientName: selectedProject.clientName,
      clientEmail: selectedProject.clientEmail,
      projectName: selectedProject.projectName,
      quotationRef: selectedProject.quotationRef,
      agreedTotal: selectedProject.agreedTotal,
      previousPaid: selectedProject.totalPaid,
      amountPaid: numericAmount,
      balanceAfter: projectedBalance,
      completionPct,
      currentStage,
      paymentMethod,
      paymentRef,
      clientNote,
      paidAt: new Date().toISOString(),
      isTest: false,
    })
  }, [
    selectedProject,
    numericAmount,
    projectedBalance,
    completionPct,
    currentStage,
    paymentMethod,
    paymentRef,
    clientNote,
  ])

  const historyPreviewHtml = useMemo(() => {
    if (!selectedProject || !historyPreviewPayment) return ""
    const ordered = [...selectedProject.payments].sort((a, b) => {
      const t = Date.parse(a.paidAt) - Date.parse(b.paidAt)
      return t !== 0 ? t : Date.parse(a.createdAt) - Date.parse(b.createdAt)
    })
    let previousPaid = 0
    for (const item of ordered) {
      if (item.id === historyPreviewPayment.id) break
      previousPaid += item.amountPaid
    }
    return buildReceiptEmail({
      receiptNo: historyPreviewPayment.receiptNo,
      clientName: selectedProject.clientName,
      clientEmail: selectedProject.clientEmail,
      projectName: selectedProject.projectName,
      quotationRef: selectedProject.quotationRef,
      agreedTotal: selectedProject.agreedTotal,
      previousPaid,
      amountPaid: historyPreviewPayment.amountPaid,
      balanceAfter: historyPreviewPayment.balanceAfter,
      completionPct: historyPreviewPayment.completionPctSnapshot,
      currentStage: historyPreviewPayment.stageSnapshot,
      paymentMethod: historyPreviewPayment.paymentMethod,
      paymentRef: historyPreviewPayment.paymentRef,
      clientNote: historyPreviewPayment.clientNote,
      paidAt: historyPreviewPayment.paidAt,
    }).html
  }, [selectedProject, historyPreviewPayment])

  const handleLogout = async () => {
    await fetch("/api/desk/auth/logout", { method: "POST" })
    router.refresh()
  }

  const handleProjectSaved = (saved: DeskProject) => {
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === saved.id)
      const next = exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
      return next
    })
    setSelectedId(saved.id)
    setDemoMode(false)
  }

  const handleProjectDeleted = (projectId: string) => {
    setProjects((prev) => {
      const remaining = prev.filter((p) => p.id !== projectId)
      setSelectedId(remaining[0]?.id ?? null)
      return remaining
    })
  }

  const handlePreviewDraftPdf = async () => {
    if (!selectedProject || numericAmount <= 0) {
      toast.error("Enter a payment amount first to preview the PDF")
      return
    }
    setPreviewingPdf(true)
    try {
      const res = await fetch("/api/desk/preview-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "pdf",
          receiptNo: "FJ-RCP-PREVIEW",
          clientName: selectedProject.clientName,
          clientEmail: selectedProject.clientEmail,
          projectName: selectedProject.projectName,
          quotationRef: selectedProject.quotationRef,
          agreedTotal: selectedProject.agreedTotal,
          previousPaid: selectedProject.totalPaid,
          amountPaid: numericAmount,
          balanceAfter: projectedBalance,
          completionPct,
          currentStage,
          paymentMethod,
          paymentRef,
          clientNote,
        }),
      })
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string }
        toast.error(err.error || "Failed to generate draft PDF")
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      window.open(url, "_blank", "noopener,noreferrer")
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch {
      toast.error("Network error while generating PDF preview")
    } finally {
      setPreviewingPdf(false)
    }
  }

  const handleSendTestDraft = async () => {
    if (!selectedProject || numericAmount <= 0) {
      toast.error("Enter a payment amount first before sending a test email")
      return
    }
    setSendingTest(true)
    try {
      const res = await fetch("/api/desk/preview-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "test-email",
          receiptNo: "FJ-RCP-TEST",
          clientName: selectedProject.clientName,
          clientEmail: selectedProject.clientEmail,
          projectName: selectedProject.projectName,
          quotationRef: selectedProject.quotationRef,
          agreedTotal: selectedProject.agreedTotal,
          previousPaid: selectedProject.totalPaid,
          amountPaid: numericAmount,
          balanceAfter: projectedBalance,
          completionPct,
          currentStage,
          paymentMethod,
          paymentRef,
          clientNote,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        toast.error(data.error || "Failed to send test email")
        return
      }
      toast.success(`Test receipt + PDF sent to ${mailStatus.user || "your Gmail"}`)
    } catch {
      toast.error("Network error while sending test email")
    } finally {
      setSendingTest(false)
    }
  }

  const handleRecordAndDispatch = async () => {
    if (!selectedProject || selectedProject.id === "__demo__" || submittingPayment) return
    if (numericAmount <= 0) {
      toast.error("Enter a valid payment amount in KES")
      return
    }

    setSubmittingPayment(true)
    try {
      const res = await fetch("/api/desk/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProject.id,
          amountPaid: numericAmount,
          completionPct,
          currentStage,
          paymentMethod,
          paymentRef,
          clientNote,
          sendEmail: sendImmediately,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        project?: DeskProject
        payment?: DeskPayment
        emailSent?: boolean
        emailError?: string
        error?: string
      }

      if (!res.ok || !data.project) {
        toast.error(data.error || "Failed to record payment")
        return
      }

      handleProjectSaved(data.project)
      setConfirmSendOpen(false)
      setPaymentRef("")
      setClientNote("")
      setAmountPaid(data.project.balanceLeft > 0 ? String(data.project.balanceLeft) : "")

      if (!sendImmediately) {
        toast.success(`Logged ${data.payment?.receiptNo} (not emailed)`)
      } else if (data.emailSent) {
        toast.success(
          `Recorded ${data.payment?.receiptNo} and emailed PDF receipt to ${data.project.clientEmail}`,
        )
      } else {
        toast.warning(
          `Payment ${data.payment?.receiptNo} saved in D1, but email failed: ${data.emailError || "SMTP error"}`,
        )
      }
    } catch {
      toast.error("Network error while recording payment")
    } finally {
      setSubmittingPayment(false)
    }
  }

  const handleSendExistingPayment = async (payment: DeskPayment, testOnly: boolean) => {
    if (resendingId) return
    setResendingId(payment.id)
    try {
      const res = await fetch(`/api/desk/payments/${payment.id}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testOnly }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        project?: DeskProject
        error?: string
      }
      if (!res.ok) {
        toast.error(data.error || "Failed to send receipt")
        if (!testOnly) loadProjects()
        return
      }
      if (data.project) {
        handleProjectSaved(data.project)
      }
      setResendTarget(null)
      toast.success(
        testOnly
          ? `Test copy of ${payment.receiptNo} sent to your Gmail`
          : `Receipt ${payment.receiptNo} + PDF sent to client`,
      )
    } catch {
      toast.error("Network error while sending receipt")
    } finally {
      setResendingId(null)
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#080b12]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center shadow-md shrink-0">
              <span className="text-white font-black text-sm tracking-tight select-none">FJ</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                  Payment &amp; Receipt Desk
                </h1>
                <Badge
                  variant="outline"
                  className="hidden sm:inline-flex text-[10px] font-mono border-blue-500/30 text-blue-600 dark:text-blue-400"
                >
                  <ShieldCheck className="w-3 h-3 mr-1" />
                  noindex
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                Manual Ledger · HTML + PDF Receipt Dispatch
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs font-mono">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
                  d1Status.configured
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                }`}
              >
                <Database className="w-3 h-3" />
                {d1Status.configured ? "D1 Ready" : "D1 Needed"}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
                  mailStatus.configured
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                }`}
              >
                <Mail className="w-3 h-3" />
                {mailStatus.configured ? "Gmail Ready" : "SMTP Needed"}
              </span>
            </div>

            <Button
              size="sm"
              onClick={() => {
                setEditingProject(null)
                setProjectDialogOpen(true)
              }}
              disabled={!d1Status.configured}
              className="bg-blue-600 hover:bg-blue-500 text-white"
            >
              <Plus className="w-4 h-4 sm:mr-1.5" />
              <span className="hidden sm:inline">New Project</span>
            </Button>

            <Button
              size="sm"
              variant="ghost"
              onClick={handleLogout}
              className="text-slate-600 dark:text-slate-400"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Missing env warning banner */}
        {(!d1Status.configured || !mailStatus.configured) && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/8 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                Environment setup incomplete
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {!d1Status.configured && (
                  <>
                    Missing Cloudflare D1 keys:{" "}
                    <code className="font-mono font-semibold">{d1Status.missing.join(", ")}</code>.{" "}
                  </>
                )}
                {!mailStatus.configured && (
                  <>
                    Missing Gmail SMTP keys:{" "}
                    <code className="font-mono font-semibold">{mailStatus.missing.join(", ")}</code>.
                  </>
                )}
                {" "}Fill them in <code className="font-mono">.env</code> (and Vercel Environment Variables).
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!d1Status.configured && projects.length === 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDemoMode((prev) => !prev)}
                  className="border-amber-500/40 text-amber-700 dark:text-amber-300"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  {demoMode ? "Hide Demo Preview" : "Preview Sample Receipt"}
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={loadProjects}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Re-check
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Client Projects Rail */}
          <aside className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1117] overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Client Projects ({activeProjects.length})
                </h2>
                <button
                  type="button"
                  onClick={loadProjects}
                  className="text-xs text-slate-500 hover:text-blue-500 flex items-center gap-1"
                  title="Refresh"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search client, project, or ref..."
                  className="pl-9 h-9 text-xs bg-slate-50 dark:bg-[#161b22]"
                />
              </div>

              <div className="flex gap-1.5">
                {(["all", "active", "completed"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setStatusFilter(f)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors ${
                      statusFilter === f
                        ? "bg-blue-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[640px] overflow-y-auto">
              {loading && activeProjects.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                  Loading D1 ledger...
                </div>
              ) : filteredProjects.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {d1Status.configured
                      ? "No client projects match yet."
                      : "Connect Cloudflare D1 to create and persist projects."}
                  </p>
                  {d1Status.configured && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setEditingProject(null)
                        setProjectDialogOpen(true)
                      }}
                      className="bg-blue-600 hover:bg-blue-500 text-white"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1.5" />
                      Add First Project
                    </Button>
                  )}
                </div>
              ) : (
                filteredProjects.map((proj) => {
                  const isSelected = selectedProject?.id === proj.id
                  const paidFull = proj.balanceLeft <= 0
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => setSelectedId(proj.id)}
                      className={`w-full text-left p-4 transition-colors ${
                        isSelected
                          ? "bg-blue-50/80 dark:bg-blue-500/10 border-l-2 border-l-blue-600"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-1">
                          {proj.projectName}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500 shrink-0">
                          {proj.completionPct}%
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 truncate mb-2">
                        {proj.clientName}
                        {proj.quotationRef ? ` · ${proj.quotationRef}` : ""}
                      </p>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={`font-mono font-semibold ${
                            paidFull
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {paidFull ? "Paid in full" : `Bal: ${formatKes(proj.balanceLeft)}`}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {proj.payments.length} receipt{proj.payments.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <Progress value={proj.completionPct} className="h-1.5 mt-2" />
                    </button>
                  )
                })
              )}
            </div>
          </aside>

          {/* Right Column: Active Project Workspace */}
          <section className="lg:col-span-8 space-y-6">
            {!selectedProject ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white dark:bg-[#0d1117] p-12 text-center space-y-3">
                <FileText className="w-8 h-8 text-blue-500 mx-auto" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Select or create a client project
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Add a project manually to log payments, track balances left, update completion progress, and send branded HTML + PDF payment receipts via Gmail.
                </p>
              </div>
            ) : (
              <>
                {/* Selected Project Summary Header */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1117] p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                          {selectedProject.projectName}
                        </h2>
                        {selectedProject.id === "__demo__" && (
                          <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30">
                            Demo Preview
                          </Badge>
                        )}
                        {selectedProject.quotationRef && (
                          <Badge variant="outline" className="font-mono text-[11px]">
                            {selectedProject.quotationRef}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {selectedProject.clientName} ·{" "}
                        <span className="font-mono text-blue-600 dark:text-blue-400">
                          {selectedProject.clientEmail}
                        </span>
                      </p>
                    </div>

                    {selectedProject.id !== "__demo__" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingProject(selectedProject)
                          setProjectDialogOpen(true)
                        }}
                      >
                        <Edit3 className="w-3.5 h-3.5 mr-1.5" />
                        Edit Project
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#161b22] p-3">
                      <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                        Agreed Total
                      </div>
                      <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5 font-mono">
                        {formatKes(selectedProject.agreedTotal)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#161b22] p-3">
                      <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                        Paid So Far
                      </div>
                      <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 font-mono">
                        {formatKes(selectedProject.totalPaid)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#161b22] p-3">
                      <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                        Balance Left
                      </div>
                      <div
                        className={`text-base font-bold mt-0.5 font-mono ${
                          selectedProject.balanceLeft === 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      >
                        {formatKes(selectedProject.balanceLeft)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#161b22] p-3">
                      <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                        Completion
                      </div>
                      <div className="text-base font-bold text-blue-600 dark:text-blue-400 mt-0.5 font-mono">
                        {selectedProject.completionPct}%
                      </div>
                    </div>
                  </div>
                </div>

                {/* Main Action Tabs */}
                <Tabs defaultValue="dispatch" className="w-full">
                  <TabsList className="w-full sm:w-auto">
                    <TabsTrigger value="dispatch" className="gap-1.5">
                      <Send className="w-3.5 h-3.5" />
                      Record Payment &amp; Dispatch
                    </TabsTrigger>
                    <TabsTrigger value="history" className="gap-1.5">
                      <History className="w-3.5 h-3.5" />
                      Payment History ({selectedProject.payments.length})
                    </TabsTrigger>
                  </TabsList>

                  {/* TAB 1: Record Payment & Live Preview */}
                  <TabsContent value="dispatch" className="mt-4">
                    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                      {/* Payment Form */}
                      <div className="xl:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1117] p-6 space-y-5">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <Label htmlFor="pay-amount">Payment Received (KES)</Label>
                            <div className="flex gap-1.5">
                              {selectedProject.agreedTotal > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAmountPaid(String(Math.round(selectedProject.agreedTotal / 2)))
                                  }
                                  className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-blue-500/15 hover:text-blue-500 font-mono"
                                >
                                  50%
                                </button>
                              )}
                              {selectedProject.balanceLeft > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setAmountPaid(String(selectedProject.balanceLeft))}
                                  className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-blue-500/15 hover:text-blue-500 font-mono"
                                >
                                  Full Balance
                                </button>
                              )}
                            </div>
                          </div>
                          <Input
                            id="pay-amount"
                            type="number"
                            min={1}
                            step={1}
                            value={amountPaid}
                            onChange={(e) => setAmountPaid(e.target.value)}
                            placeholder="e.g. 75000"
                            className="font-mono text-base"
                          />
                          <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#161b22] border border-slate-200 dark:border-slate-800">
                            <span className="text-slate-500 dark:text-slate-400">
                              New balance after payment:
                            </span>
                            <span
                              className={`font-mono font-bold ${
                                projectedBalance === 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-slate-900 dark:text-white"
                              }`}
                            >
                              {projectedBalance === 0 ? "PAID IN FULL (KES 0)" : formatKes(projectedBalance)}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label>Payment Method</Label>
                            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                              <SelectTrigger className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="M-Pesa">M-Pesa</SelectItem>
                                <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                                <SelectItem value="Paystack">Paystack</SelectItem>
                                <SelectItem value="Pesapal">Pesapal</SelectItem>
                                <SelectItem value="Cash">Cash</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="pay-ref">Transaction / M-Pesa Ref</Label>
                            <Input
                              id="pay-ref"
                              value={paymentRef}
                              onChange={(e) => setPaymentRef(e.target.value)}
                              placeholder="e.g. TL48X9P2QA"
                              className="font-mono"
                            />
                          </div>
                        </div>

                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <Label>Updated Project Completion</Label>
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

                        <div className="space-y-2">
                          <Label htmlFor="pay-stage">Current Stage / Milestone</Label>
                          <Input
                            id="pay-stage"
                            value={currentStage}
                            onChange={(e) => setCurrentStage(e.target.value)}
                            placeholder="e.g. Week 4 UI MVP Live"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {STAGE_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setCurrentStage(preset)}
                                className="text-[11px] px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 text-slate-600 dark:text-slate-400 hover:text-blue-500"
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor="pay-note">Personal Note for Client (optional)</Label>
                          <Textarea
                            id="pay-note"
                            rows={2}
                            value={clientNote}
                            onChange={(e) => setClientNote(e.target.value)}
                            placeholder="e.g. Thank you! Next checkpoint is Week 4 UI review on Friday."
                          />
                        </div>

                        <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-[#161b22]">
                          <div className="space-y-0.5 pr-3">
                            <div className="text-xs font-semibold text-slate-900 dark:text-white">
                              Email HTML + PDF receipt immediately
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Turn off to backfill a prior deposit without emailing
                            </div>
                          </div>
                          <Switch
                            checked={sendImmediately}
                            onCheckedChange={setSendImmediately}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handlePreviewDraftPdf}
                            disabled={previewingPdf || numericAmount <= 0}
                          >
                            {previewingPdf ? (
                              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                            ) : (
                              <FileText className="w-4 h-4 mr-1.5" />
                            )}
                            Preview PDF
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleSendTestDraft}
                            disabled={sendingTest || numericAmount <= 0 || !mailStatus.configured}
                          >
                            {sendingTest ? (
                              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                            ) : (
                              <Mail className="w-4 h-4 mr-1.5" />
                            )}
                            Send Test to Me
                          </Button>
                        </div>

                        <Button
                          type="button"
                          onClick={() => setConfirmSendOpen(true)}
                          disabled={
                            selectedProject.id === "__demo__" ||
                            !d1Status.configured ||
                            numericAmount <= 0 ||
                            submittingPayment ||
                            (sendImmediately && !mailStatus.configured)
                          }
                          className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-semibold"
                        >
                          {submittingPayment ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : sendImmediately ? (
                            <>
                              <Send className="w-4 h-4 mr-2" />
                              Record &amp; Send Receipt + PDF
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4 mr-2" />
                              Record Payment Only (No Email)
                            </>
                          )}
                        </Button>
                      </div>

                      {/* Live HTML Receipt Preview */}
                      <div className="xl:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1117] overflow-hidden">
                        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-[#161b22]">
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                            <Eye className="w-3.5 h-3.5 text-blue-500" />
                            Live Email Preview
                          </div>
                          <span className="text-[11px] font-mono text-slate-500 truncate max-w-[240px]">
                            To: {selectedProject.clientEmail}
                          </span>
                        </div>
                        <div className="bg-slate-100 p-2">
                          <iframe
                            title="Live Email Receipt Preview"
                            srcDoc={draftPreview?.html || ""}
                            sandbox=""
                            className="w-full h-[640px] rounded-lg border border-slate-200 bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  {/* TAB 2: Payment History */}
                  <TabsContent value="history" className="mt-4">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1117] overflow-hidden">
                      {selectedProject.payments.length === 0 ? (
                        <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                          No payments recorded for this project yet.
                        </div>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Receipt</TableHead>
                              <TableHead>Date</TableHead>
                              <TableHead>Paid</TableHead>
                              <TableHead>Balance After</TableHead>
                              <TableHead>Progress</TableHead>
                              <TableHead>Email</TableHead>
                              <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedProject.payments.map((p) => (
                              <TableRow key={p.id}>
                                <TableCell className="font-mono text-xs font-semibold">
                                  {p.receiptNo}
                                  {p.paymentRef && (
                                    <div className="text-[10px] text-slate-500 font-normal">
                                      {p.paymentMethod} · {p.paymentRef}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                                  {formatReceiptDate(p.paidAt)}
                                </TableCell>
                                <TableCell className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                                  {formatKes(p.amountPaid)}
                                </TableCell>
                                <TableCell className="font-mono text-xs">
                                  {p.balanceAfter === 0 ? (
                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                      KES 0
                                    </span>
                                  ) : (
                                    formatKes(p.balanceAfter)
                                  )}
                                </TableCell>
                                <TableCell className="text-xs">
                                  <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                                    {p.completionPctSnapshot}%
                                  </span>
                                  <div className="text-[11px] text-slate-500 truncate max-w-[140px]">
                                    {p.stageSnapshot}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <EmailStatusBadge status={p.emailStatus} />
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => setHistoryPreviewPayment(p)}
                                      title="Preview HTML"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </Button>
                                    <a
                                      href={`/api/desk/payments/${p.id}/pdf`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <Button size="sm" variant="ghost" title="Open / Download PDF">
                                        <Download className="w-3.5 h-3.5" />
                                      </Button>
                                    </a>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={!mailStatus.configured || resendingId === p.id}
                                      onClick={() => setResendTarget(p)}
                                      className="h-7 text-xs px-2.5"
                                    >
                                      {resendingId === p.id ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : p.emailStatus === "sent" ? (
                                        "Resend"
                                      ) : (
                                        "Send"
                                      )}
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </>
            )}
          </section>
        </div>
      </main>

      {/* Create / Edit Project Modal */}
      <ProjectDialog
        open={projectDialogOpen}
        onOpenChange={setProjectDialogOpen}
        editingProject={editingProject}
        onSaved={handleProjectSaved}
        onDeleted={handleProjectDeleted}
      />

      {/* Confirm Record & Send Dialog */}
      <AlertDialog open={confirmSendOpen} onOpenChange={setConfirmSendOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {sendImmediately
                ? "Confirm Payment & Send Receipt Email?"
                : "Confirm Recording Payment (No Email)?"}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                <p>
                  {sendImmediately
                    ? "This will record the payment in D1 and immediately email the receipt + PDF attachment to:"
                    : "This will save the payment in D1 without emailing the client:"}
                </p>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#161b22] p-3 text-xs space-y-1 font-mono text-slate-900 dark:text-slate-200">
                  <div>Client: {selectedProject?.clientName} ({selectedProject?.clientEmail})</div>
                  <div>Project: {selectedProject?.projectName}</div>
                  <div>Amount Received: {formatKes(numericAmount)}</div>
                  <div>New Balance Left: {formatKes(projectedBalance)}</div>
                  <div>Completion: {completionPct}% · {currentStage}</div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submittingPayment}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void handleRecordAndDispatch()
              }}
              disabled={submittingPayment}
              className="bg-blue-600 hover:bg-blue-500 text-white"
            >
              {submittingPayment
                ? "Processing..."
                : sendImmediately
                  ? "Confirm & Send Receipt"
                  : "Save Payment Record"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm Send / Resend Existing Receipt */}
      <AlertDialog
        open={Boolean(resendTarget)}
        onOpenChange={(open) => {
          if (!open) setResendTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Send receipt {resendTarget?.receiptNo} to client?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will email the HTML receipt and PDF attachment for{" "}
              <strong>{resendTarget ? formatKes(resendTarget.amountPaid) : ""}</strong> to{" "}
              <strong>{selectedProject?.clientEmail}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={Boolean(resendingId)}>Cancel</AlertDialogCancel>
            {resendTarget && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={Boolean(resendingId)}
                  onClick={() => handleSendExistingPayment(resendTarget, true)}
                >
                  Send Test to Me
                </Button>
                <AlertDialogAction
                  disabled={Boolean(resendingId)}
                  onClick={(e) => {
                    e.preventDefault()
                    void handleSendExistingPayment(resendTarget, false)
                  }}
                  className="bg-blue-600 hover:bg-blue-500 text-white"
                >
                  {resendingId ? "Sending..." : "Send to Client"}
                </AlertDialogAction>
              </>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* History HTML Preview Dialog */}
      <Dialog
        open={Boolean(historyPreviewPayment)}
        onOpenChange={(open) => {
          if (!open) setHistoryPreviewPayment(null)
        }}
      >
        <DialogContent className="sm:max-w-3xl bg-white dark:bg-[#0d1117]">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">
              Receipt Preview · {historyPreviewPayment?.receiptNo}
            </DialogTitle>
          </DialogHeader>
          <iframe
            title="Historical Receipt Preview"
            srcDoc={historyPreviewHtml}
            sandbox=""
            className="w-full h-[540px] rounded-lg border border-slate-200 bg-white"
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
