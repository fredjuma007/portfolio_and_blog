import type { DeskPayment, DeskProject, EmailStatus, ProjectStatus } from "./types"

export class DeskConfigError extends Error {
  missing: string[]
  constructor(message: string, missing: string[] = []) {
    super(message)
    this.name = "DeskConfigError"
    this.missing = missing
  }
}

interface D1QueryResult<T = Record<string, unknown>> {
  results?: T[]
  success: boolean
  meta?: {
    changes?: number
    last_row_id?: number
  }
}

interface D1ApiResponse<T = Record<string, unknown>> {
  success: boolean
  errors?: Array<{ code: number; message: string }>
  result?: D1QueryResult<T>[]
}

function getD1Config() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim()
  const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID?.trim()
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim()

  const missing: string[] = []
  if (!accountId) missing.push("CLOUDFLARE_ACCOUNT_ID")
  if (!databaseId) missing.push("CLOUDFLARE_D1_DATABASE_ID")
  if (!apiToken) missing.push("CLOUDFLARE_API_TOKEN")

  if (missing.length > 0) {
    throw new DeskConfigError(
      `Cloudflare D1 is not configured (${missing.join(", ")}).`,
      missing,
    )
  }

  return { accountId: accountId!, databaseId: databaseId!, apiToken: apiToken! }
}

export function getD1EnvStatus(): { configured: boolean; missing: string[] } {
  try {
    getD1Config()
    return { configured: true, missing: [] }
  } catch (err) {
    if (err instanceof DeskConfigError) {
      return { configured: false, missing: err.missing }
    }
    return { configured: false, missing: ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_D1_DATABASE_ID", "CLOUDFLARE_API_TOKEN"] }
  }
}

async function rawD1Query<T = Record<string, unknown>>(
  sql: string,
  params: Array<string | number | null> = [],
): Promise<D1QueryResult<T>> {
  const { accountId, databaseId, apiToken } = getD1Config()
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ sql, params }),
    cache: "no-store",
  })

  const payload = (await response.json().catch(() => null)) as D1ApiResponse<T> | null
  if (!response.ok || !payload?.success) {
    const errMsg =
      payload?.errors?.map((e) => e.message).join("; ") ||
      `Cloudflare D1 request failed with status ${response.status}`
    throw new Error(errMsg)
  }

  return payload.result?.[0] ?? { success: true, results: [] }
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    client_name TEXT NOT NULL,
    client_email TEXT NOT NULL,
    project_name TEXT NOT NULL,
    quotation_ref TEXT,
    agreed_total INTEGER NOT NULL,
    completion_pct INTEGER NOT NULL DEFAULT 0,
    current_stage TEXT NOT NULL DEFAULT 'Commencement',
    status TEXT NOT NULL DEFAULT 'active',
    notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    receipt_no TEXT NOT NULL UNIQUE,
    amount_paid INTEGER NOT NULL,
    balance_after INTEGER NOT NULL,
    completion_pct_snapshot INTEGER NOT NULL,
    stage_snapshot TEXT NOT NULL,
    payment_method TEXT,
    payment_ref TEXT,
    client_note TEXT,
    email_status TEXT NOT NULL DEFAULT 'not_sent',
    email_message_id TEXT,
    email_error TEXT,
    paid_at TEXT NOT NULL,
    sent_at TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS login_attempts (
    ip TEXT PRIMARY KEY,
    failed_count INTEGER NOT NULL DEFAULT 0,
    locked_until TEXT,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_payments_project_id ON payments(project_id)`,
  `CREATE INDEX IF NOT EXISTS idx_payments_paid_at ON payments(paid_at DESC)`,
]

let schemaReadyPromise: Promise<void> | null = null

export async function ensureDeskSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      for (const stmt of SCHEMA_STATEMENTS) {
        await rawD1Query(stmt)
      }
    })().catch((err) => {
      schemaReadyPromise = null
      throw err
    })
  }
  return schemaReadyPromise
}

async function d1Query<T = Record<string, unknown>>(
  sql: string,
  params: Array<string | number | null> = [],
): Promise<D1QueryResult<T>> {
  await ensureDeskSchema()
  return rawD1Query<T>(sql, params)
}

interface RawProjectRow {
  id: string
  client_name: string
  client_email: string
  project_name: string
  quotation_ref: string | null
  agreed_total: number
  completion_pct: number
  current_stage: string
  status: string
  notes: string | null
  created_at: string
  updated_at: string
}

interface RawPaymentRow {
  id: string
  project_id: string
  receipt_no: string
  amount_paid: number
  balance_after: number
  completion_pct_snapshot: number
  stage_snapshot: string
  payment_method: string | null
  payment_ref: string | null
  client_note: string | null
  email_status: string
  email_message_id: string | null
  email_error: string | null
  paid_at: string
  sent_at: string | null
  created_at: string
}

function mapPayment(row: RawPaymentRow): DeskPayment {
  return {
    id: row.id,
    projectId: row.project_id,
    receiptNo: row.receipt_no,
    amountPaid: Number(row.amount_paid) || 0,
    balanceAfter: Number(row.balance_after) || 0,
    completionPctSnapshot: Number(row.completion_pct_snapshot) || 0,
    stageSnapshot: row.stage_snapshot || "In Progress",
    paymentMethod: row.payment_method || "",
    paymentRef: row.payment_ref || "",
    clientNote: row.client_note || "",
    emailStatus: (row.email_status as EmailStatus) || "not_sent",
    emailMessageId: row.email_message_id,
    emailError: row.email_error,
    paidAt: row.paid_at,
    sentAt: row.sent_at,
    createdAt: row.created_at,
  }
}

function mapProject(row: RawProjectRow, payments: DeskPayment[]): DeskProject {
  const totalPaid = payments.reduce((sum, p) => sum + p.amountPaid, 0)
  const agreedTotal = Number(row.agreed_total) || 0
  return {
    id: row.id,
    clientName: row.client_name,
    clientEmail: row.client_email,
    projectName: row.project_name,
    quotationRef: row.quotation_ref || "",
    agreedTotal,
    completionPct: Number(row.completion_pct) || 0,
    currentStage: row.current_stage || "Commencement",
    status: (row.status as ProjectStatus) || "active",
    notes: row.notes || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    totalPaid,
    balanceLeft: Math.max(0, agreedTotal - totalPaid),
    payments,
  }
}

export async function listProjectsWithPayments(): Promise<DeskProject[]> {
  const [projectsRes, paymentsRes] = await Promise.all([
    d1Query<RawProjectRow>(`SELECT * FROM projects ORDER BY updated_at DESC`),
    d1Query<RawPaymentRow>(`SELECT * FROM payments ORDER BY paid_at DESC, created_at DESC`),
  ])

  const paymentsByProject = new Map<string, DeskPayment[]>()
  for (const row of paymentsRes.results ?? []) {
    const mapped = mapPayment(row)
    const list = paymentsByProject.get(mapped.projectId) ?? []
    list.push(mapped)
    paymentsByProject.set(mapped.projectId, list)
  }

  return (projectsRes.results ?? []).map((row) =>
    mapProject(row, paymentsByProject.get(row.id) ?? []),
  )
}

export async function getProjectWithPayments(projectId: string): Promise<DeskProject | null> {
  const projectRes = await d1Query<RawProjectRow>(`SELECT * FROM projects WHERE id = ? LIMIT 1`, [
    projectId,
  ])
  const row = projectRes.results?.[0]
  if (!row) return null

  const paymentsRes = await d1Query<RawPaymentRow>(
    `SELECT * FROM payments WHERE project_id = ? ORDER BY paid_at DESC, created_at DESC`,
    [projectId],
  )
  const payments = (paymentsRes.results ?? []).map(mapPayment)
  return mapProject(row, payments)
}

export async function getPaymentById(paymentId: string): Promise<DeskPayment | null> {
  const res = await d1Query<RawPaymentRow>(`SELECT * FROM payments WHERE id = ? LIMIT 1`, [
    paymentId,
  ])
  const row = res.results?.[0]
  return row ? mapPayment(row) : null
}

export async function createProject(input: {
  clientName: string
  clientEmail: string
  projectName: string
  quotationRef?: string
  agreedTotal: number
  completionPct: number
  currentStage: string
  status?: ProjectStatus
  notes?: string
}): Promise<DeskProject> {
  const id = crypto.randomUUID()
  const now = new Date().toISOString()

  await d1Query(
    `INSERT INTO projects (
      id, client_name, client_email, project_name, quotation_ref,
      agreed_total, completion_pct, current_stage, status, notes,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.clientName.trim(),
      input.clientEmail.trim(),
      input.projectName.trim(),
      input.quotationRef?.trim() || null,
      Math.max(0, Math.round(input.agreedTotal)),
      Math.min(100, Math.max(0, Math.round(input.completionPct))),
      input.currentStage.trim() || "Commencement",
      input.status || "active",
      input.notes?.trim() || null,
      now,
      now,
    ],
  )

  const created = await getProjectWithPayments(id)
  if (!created) throw new Error("Failed to read back created project")
  return created
}

export async function updateProject(
  projectId: string,
  input: {
    clientName?: string
    clientEmail?: string
    projectName?: string
    quotationRef?: string
    agreedTotal?: number
    completionPct?: number
    currentStage?: string
    status?: ProjectStatus
    notes?: string
  },
): Promise<DeskProject | null> {
  const existing = await getProjectWithPayments(projectId)
  if (!existing) return null

  const now = new Date().toISOString()
  await d1Query(
    `UPDATE projects SET
      client_name = ?,
      client_email = ?,
      project_name = ?,
      quotation_ref = ?,
      agreed_total = ?,
      completion_pct = ?,
      current_stage = ?,
      status = ?,
      notes = ?,
      updated_at = ?
     WHERE id = ?`,
    [
      input.clientName !== undefined ? input.clientName.trim() : existing.clientName,
      input.clientEmail !== undefined ? input.clientEmail.trim() : existing.clientEmail,
      input.projectName !== undefined ? input.projectName.trim() : existing.projectName,
      input.quotationRef !== undefined
        ? input.quotationRef.trim() || null
        : existing.quotationRef || null,
      input.agreedTotal !== undefined
        ? Math.max(0, Math.round(input.agreedTotal))
        : existing.agreedTotal,
      input.completionPct !== undefined
        ? Math.min(100, Math.max(0, Math.round(input.completionPct)))
        : existing.completionPct,
      input.currentStage !== undefined
        ? input.currentStage.trim() || existing.currentStage
        : existing.currentStage,
      input.status ?? existing.status,
      input.notes !== undefined ? input.notes.trim() || null : existing.notes || null,
      now,
      projectId,
    ],
  )

  return getProjectWithPayments(projectId)
}

export async function deleteProject(projectId: string): Promise<boolean> {
  await d1Query(`DELETE FROM payments WHERE project_id = ?`, [projectId])
  const res = await d1Query(`DELETE FROM projects WHERE id = ?`, [projectId])
  return (res.meta?.changes ?? 0) > 0
}

async function generateNextReceiptNo(paidAtIso: string): Promise<string> {
  const year = new Date(paidAtIso).getUTCFullYear() || new Date().getUTCFullYear()
  const prefix = `FJ-RCP-${year}-`
  const res = await d1Query<{ receipt_no: string }>(
    `SELECT receipt_no FROM payments WHERE receipt_no LIKE ? ORDER BY receipt_no DESC LIMIT 1`,
    [`${prefix}%`],
  )
  const latest = res.results?.[0]?.receipt_no
  let nextSeq = 1
  if (latest) {
    const suffix = latest.slice(prefix.length)
    const parsed = Number.parseInt(suffix, 10)
    if (Number.isFinite(parsed) && parsed > 0) {
      nextSeq = parsed + 1
    }
  }
  return `${prefix}${String(nextSeq).padStart(4, "0")}`
}

export async function createPaymentRecord(input: {
  projectId: string
  amountPaid: number
  completionPct: number
  currentStage: string
  paymentMethod?: string
  paymentRef?: string
  clientNote?: string
  paidAt?: string
}): Promise<{ project: DeskProject; payment: DeskPayment; previousPaid: number }> {
  const project = await getProjectWithPayments(input.projectId)
  if (!project) {
    throw new Error("Project not found")
  }

  const amountPaid = Math.max(1, Math.round(input.amountPaid))
  const completionPct = Math.min(100, Math.max(0, Math.round(input.completionPct)))
  const stage = input.currentStage.trim() || project.currentStage
  const paidAt = input.paidAt || new Date().toISOString()
  const now = new Date().toISOString()

  const previousPaid = project.totalPaid
  const balanceAfter = Math.max(0, project.agreedTotal - (previousPaid + amountPaid))

  const paymentId = crypto.randomUUID()
  let receiptNo = await generateNextReceiptNo(paidAt)

  // Retry once with random suffix if concurrent receipt number collided
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await d1Query(
        `INSERT INTO payments (
          id, project_id, receipt_no, amount_paid, balance_after,
          completion_pct_snapshot, stage_snapshot, payment_method, payment_ref,
          client_note, email_status, email_message_id, email_error,
          paid_at, sent_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'not_sent', NULL, NULL, ?, NULL, ?)`,
        [
          paymentId,
          project.id,
          receiptNo,
          amountPaid,
          balanceAfter,
          completionPct,
          stage,
          input.paymentMethod?.trim() || null,
          input.paymentRef?.trim() || null,
          input.clientNote?.trim() || null,
          paidAt,
          now,
        ],
      )
      break
    } catch (err) {
      if (attempt === 0 && err instanceof Error && err.message.toLowerCase().includes("unique")) {
        const rand = Math.floor(1000 + Math.random() * 9000)
        receiptNo = `${receiptNo}-${rand}`
        continue
      }
      throw err
    }
  }

  const nextStatus: ProjectStatus =
    balanceAfter === 0 && completionPct === 100 ? "completed" : project.status === "archived" ? "archived" : "active"

  await d1Query(
    `UPDATE projects SET completion_pct = ?, current_stage = ?, status = ?, updated_at = ? WHERE id = ?`,
    [completionPct, stage, nextStatus, now, project.id],
  )

  const [updatedProject, createdPayment] = await Promise.all([
    getProjectWithPayments(project.id),
    getPaymentById(paymentId),
  ])

  if (!updatedProject || !createdPayment) {
    throw new Error("Failed to read back created payment")
  }

  return { project: updatedProject, payment: createdPayment, previousPaid }
}

export async function updatePaymentEmailStatus(
  paymentId: string,
  status: EmailStatus,
  details: { messageId?: string | null; error?: string | null; sentAt?: string | null },
): Promise<DeskPayment | null> {
  await d1Query(
    `UPDATE payments SET email_status = ?, email_message_id = ?, email_error = ?, sent_at = ? WHERE id = ?`,
    [
      status,
      details.messageId ?? null,
      details.error ?? null,
      details.sentAt ?? null,
      paymentId,
    ],
  )
  return getPaymentById(paymentId)
}

const MAX_FAILED_LOGIN_ATTEMPTS = 5
const LOCKOUT_SECONDS = 15 * 60 // 15 minutes

export async function checkLoginLockout(ip: string): Promise<{
  locked: boolean
  retryAfterSeconds: number
}> {
  if (!getD1EnvStatus().configured) {
    return { locked: false, retryAfterSeconds: 0 }
  }

  const res = await d1Query<{ failed_count: number; locked_until: string | null }>(
    `SELECT failed_count, locked_until FROM login_attempts WHERE ip = ? LIMIT 1`,
    [ip],
  )
  const row = res.results?.[0]
  if (!row?.locked_until) return { locked: false, retryAfterSeconds: 0 }

  const lockedUntilMs = Date.parse(row.locked_until)
  if (!Number.isFinite(lockedUntilMs)) return { locked: false, retryAfterSeconds: 0 }

  const remainingMs = lockedUntilMs - Date.now()
  if (remainingMs <= 0) {
    await d1Query(`DELETE FROM login_attempts WHERE ip = ?`, [ip])
    return { locked: false, retryAfterSeconds: 0 }
  }

  return { locked: true, retryAfterSeconds: Math.ceil(remainingMs / 1000) }
}

export async function recordFailedLogin(ip: string): Promise<{
  locked: boolean
  attemptsRemaining: number
  retryAfterSeconds: number
}> {
  if (!getD1EnvStatus().configured) {
    return { locked: false, attemptsRemaining: MAX_FAILED_LOGIN_ATTEMPTS, retryAfterSeconds: 0 }
  }

  const now = new Date()
  const nowIso = now.toISOString()
  const res = await d1Query<{ failed_count: number }>(
    `SELECT failed_count FROM login_attempts WHERE ip = ? LIMIT 1`,
    [ip],
  )
  const nextCount = (res.results?.[0]?.failed_count ?? 0) + 1
  const locked = nextCount >= MAX_FAILED_LOGIN_ATTEMPTS
  const lockedUntil = locked ? new Date(now.getTime() + LOCKOUT_SECONDS * 1000).toISOString() : null

  await d1Query(
    `INSERT INTO login_attempts (ip, failed_count, locked_until, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(ip) DO UPDATE SET
       failed_count = excluded.failed_count,
       locked_until = excluded.locked_until,
       updated_at = excluded.updated_at`,
    [ip, nextCount, lockedUntil, nowIso],
  )

  return {
    locked,
    attemptsRemaining: Math.max(0, MAX_FAILED_LOGIN_ATTEMPTS - nextCount),
    retryAfterSeconds: locked ? LOCKOUT_SECONDS : 0,
  }
}

export async function clearFailedLogins(ip: string): Promise<void> {
  if (!getD1EnvStatus().configured) return
  await d1Query(`DELETE FROM login_attempts WHERE ip = ?`, [ip])
}
