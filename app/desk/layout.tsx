import type React from "react"
import type { Metadata } from "next"
import { Toaster } from "@/components/ui/sonner"

export const metadata: Metadata = {
  title: {
    absolute: "Client Payment Desk | Fred Juma",
  },
  description: "Private internal payment ledger and receipt dispatch desk.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
      "max-snippet": 0,
      "max-image-preview": "none",
      "max-video-preview": -1,
    },
  },
}

export default function DeskLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#080b12] text-slate-900 dark:text-slate-100">
      {children}
      <Toaster richColors position="bottom-right" />
    </div>
  )
}
