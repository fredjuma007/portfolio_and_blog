export type ProjectStatus = "active" | "completed" | "archived"
export type EmailStatus = "not_sent" | "sent" | "failed"

export interface DeskPayment {
  id: string
  projectId: string
  receiptNo: string
  amountPaid: number
  balanceAfter: number
  completionPctSnapshot: number
  stageSnapshot: string
  paymentMethod: string
  paymentRef: string
  clientNote: string
  emailStatus: EmailStatus
  emailMessageId: string | null
  emailError: string | null
  paidAt: string
  sentAt: string | null
  createdAt: string
}

export interface DeskProject {
  id: string
  clientName: string
  clientEmail: string
  projectName: string
  quotationRef: string
  agreedTotal: number
  completionPct: number
  currentStage: string
  status: ProjectStatus
  notes: string
  createdAt: string
  updatedAt: string
  totalPaid: number
  balanceLeft: number
  payments: DeskPayment[]
}

export interface ReceiptRenderInput {
  receiptNo: string
  clientName: string
  clientEmail: string
  projectName: string
  quotationRef?: string
  agreedTotal: number
  previousPaid: number
  amountPaid: number
  balanceAfter: number
  completionPct: number
  currentStage: string
  paymentMethod?: string
  paymentRef?: string
  clientNote?: string
  paidAt: string
  isTest?: boolean
}
