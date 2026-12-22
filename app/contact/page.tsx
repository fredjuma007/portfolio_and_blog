"use client"

import type React from "react"
import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { PortfolioNav } from "@/components/portfolio/portfolio-nav"
import { PortfolioFooter } from "@/components/portfolio/portfolio-footer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Mail,
  Send,
  Github,
  ArrowRight,
  Briefcase,
  Code2,
  Coffee,
  CheckCircle2,
  Clock,
  Sparkles,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  CreditCard,
  Layers,
  Info,
} from "lucide-react"
import { SiX, SiWhatsapp } from "react-icons/si"

//  Constants 

const WHATSAPP_NUMBER = "254710730243"

const getWhatsAppUrl = (text: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`

const CONTACT_REASONS = [
  {
    icon: Briefcase,
    label: "Hire me",
    desc: "Looking for a developer for your team or project",
    color: "text-blue-500",
    bg: "bg-blue-500/8 border-blue-500/20 hover:border-blue-500/40",
  },
  {
    icon: Code2,
    label: "Collaborate",
    desc: "Open source, side projects, or creative builds",
    color: "text-emerald-500",
    bg: "bg-emerald-500/8 border-emerald-500/20 hover:border-emerald-500/40",
  },
  {
    icon: Coffee,
    label: "Just say hi",
    desc: "Networking, ideas, or anything else",
    color: "text-amber-500",
    bg: "bg-amber-500/8 border-amber-500/20 hover:border-amber-500/40",
  },
]

const DIRECT_LINKS = [
  {
    icon: SiWhatsapp,
    label: "WhatsApp",
    value: "+254 710 730 243",
    href: getWhatsAppUrl("Hi Fred! I came across your portfolio and would like to connect."),
    color: "text-emerald-500",
    hover: "hover:border-emerald-500/40 hover:bg-emerald-500/5",
  },
  {
    icon: Mail,
    label: "Email",
    value: "fredjuma8@gmail.com",
    href: "mailto:fredjuma8@gmail.com",
    color: "text-blue-500",
    hover: "hover:border-blue-500/40 hover:bg-blue-500/5",
  },
  {
    icon: Github,
    label: "GitHub",
    value: "github.com/fredjuma007",
    href: "https://github.com/fredjuma007",
    color: "text-slate-600 dark:text-slate-300",
    hover: "hover:border-slate-400/40 hover:bg-slate-500/5",
  },
  {
    icon: SiX,
    label: "X / Twitter",
    value: "@Fredjuma8Rennox",
    href: "https://x.com/Fredjuma8Rennox",
    color: "text-slate-700 dark:text-slate-200",
    hover: "hover:border-slate-400/40 hover:bg-slate-500/5",
  },
]

interface ServicePackage {
  id: string
  title: string
  badge: string
  price: string
  period: string
  turnaround: string
  description: string
  features: string[]
  footnote?: string
  popular: boolean
  gradient: string
  border: string
  btnColor: string
}

const CORE_WEB_PACKAGES: ServicePackage[] = [
  {
    id: "business-website",
    title: "Business Website & CMS",
    badge: "Business Starter",
    price: "KES 35,000",
    period: "starter rate · milestone-based",
    turnaround: "2–3 weeks",
    description:
      "Professional, modern website for businesses and startups needing credibility, clear service pages, and customer inquiries online.",
    features: [
      "Custom responsive UI (desktop, tablet & mobile; dark/light mode)",
      "Core pages (Home, About, Services, Contact & WhatsApp lead flow)",
      "Sanity CMS / Blog integration to edit content without touching code",
      "Baseline on-page SEO, social sharing cards & Google indexing setup",
      "Inclusive of domain & hosting for Year 1 (Year 2+ renewals billed to client)",
      "30 days post-launch defect support",
    ],
    popular: false,
    gradient: "from-cyan-500/20 to-blue-500/15",
    border: "border-slate-200 dark:border-slate-800 hover:border-cyan-500/40",
    btnColor:
      "bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-800 dark:hover:bg-slate-700",
  },
  {
    id: "storefront-webapp",
    title: "Custom Storefront & Web App",
    badge: "Most Popular",
    price: "From KES 95,000",
    period: "starting rate · milestone-based",
    turnaround: "5–6 weeks",
    description:
      "Production-ready online store, booking system, or dynamic web application with M-Pesa & card checkout.",
    features: [
      "Custom Next.js App Router & TypeScript architecture",
      "Sanity CMS + Relational SQL database (Cloudflare D1 / PostgreSQL) + R2 media",
      "Payment gateway integration (Paystack or Pesapal — M-Pesa & cards)",
      "Customer accounts, order/booking history & automated transactional emails",
      "Early live UI review milestone (~Week 4), custom domain & SSL setup",
      "60 days post-launch defect support",
    ],
    footnote:
      "Need an entry-level WordPress / WooCommerce store on a tighter budget? Scoped options start from KES 60,000 (~4 weeks).",
    popular: true,
    gradient: "from-blue-600/30 via-blue-500/20 to-cyan-500/20",
    border:
      "border-blue-500/40 dark:border-blue-500/40 hover:border-blue-500 shadow-lg shadow-blue-500/5",
    btnColor:
      "bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white shadow-md shadow-blue-500/25",
  },
  {
    id: "platform-studio",
    title: "Custom Platform & Operations Studio",
    badge: "Advanced Systems",
    price: "From KES 155,000",
    period: "starting rate · milestone-based",
    turnaround: "8–11 weeks",
    description:
      "Purpose-built Admin Studio, multi-role portals, and marketplace workflows that replace manual spreadsheets.",
    features: [
      "Everything in Custom Storefront & Web App, plus a dedicated Admin Studio",
      "Multi-role portals (staff, suppliers, vendors, or authors with permissions)",
      "Operational workflows: inventory tracking, fulfilment queues & payout records",
      "Automated Nodemailer / Resend notifications & sales summaries",
      "Server-side webhook verification & transaction-aware data safety",
      "60 days post-launch defect support",
    ],
    popular: false,
    gradient: "from-amber-500/25 to-blue-500/15",
    border: "border-slate-200 dark:border-slate-800 hover:border-amber-500/40",
    btnColor:
      "bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-800 dark:hover:bg-slate-700",
  },
]

const SPECIALIZED_PACKAGES: ServicePackage[] = [
  {
    id: "android-app",
    title: "Native Android App",
    badge: "Mobile Native",
    price: "From KES 130,000",
    period: "starting rate · milestone-based",
    turnaround: "4–6 weeks",
    description:
      "Fast, native Android application engineered with Kotlin, modern Jetpack Compose, and offline-first sync.",
    features: [
      "Modern Kotlin & Jetpack Compose UI (Material 3 & dark mode)",
      "REST API integration & background synchronization",
      "Offline-first caching with local Room database",
      "Play Store deployment readiness & signed release bundles",
      "90 days post-launch technical support",
    ],
    popular: false,
    gradient: "from-purple-500/20 to-blue-500/15",
    border: "border-slate-200 dark:border-slate-800 hover:border-purple-500/40",
    btnColor:
      "bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-800 dark:hover:bg-slate-700",
  },
  {
    id: "vps-phased",
    title: "Dedicated VPS & Phased Systems",
    badge: "Infrastructure & Scale",
    price: "From KES 300,000",
    period: "starting rate · 90 days or phased",
    turnaround: "90 days / Phased",
    description:
      "Full-control VPS deployments or multi-phase product ecosystems built for teams needing custom server infrastructure or staged rollouts.",
    features: [
      "Client-owned VPS provisioning (Linux, Nginx/Caddy, Node.js, PostgreSQL or MySQL)",
      "SSL automation, firewall hardening & scheduled database backups",
      "Custom Nodemailer SMTP workflows & server-verified payment integrations",
      "Structured multi-phase roadmaps (e.g., Phase 1 launch → Phase 2/3 expansion)",
      "60 days post-launch defect support & operational handover documentation",
    ],
    popular: false,
    gradient: "from-slate-500/20 to-blue-500/15",
    border: "border-slate-200 dark:border-slate-800 hover:border-blue-500/40",
    btnColor:
      "bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-800 dark:hover:bg-slate-700",
  },
]

const COMMERCIAL_HIGHLIGHTS = [
  {
    icon: CreditCard,
    title: "Milestone Payment Terms",
    detail:
      "Standard 50% commencement deposit and 50% upon completion, or clear per-phase milestones for multi-stage platforms.",
  },
  {
    icon: ShieldCheck,
    title: "Transparent Infrastructure Ownership",
    detail:
      "Year-1 domain & hosting are included on the KES 35,000 Business Website tier. On KES 95K+ custom platforms, cloud, domain, email & payment accounts stay registered in your name.",
  },
  {
    icon: Layers,
    title: "Real Payment & Support Readiness",
    detail:
      "Paystack or Pesapal (M-Pesa, Airtel Money & cards) verified server-side, plus a defined 30–90 day post-launch defect-correction period.",
  },
]

function ServicePackageCard({
  pkg,
  onSelect,
}: {
  pkg: ServicePackage
  onSelect: (pkgTitle: string) => void
}) {
  return (
    <div
      className={`relative flex flex-col rounded-2xl border ${pkg.border} bg-white dark:bg-[#0d1117] p-7 transition-all duration-300 hover:shadow-xl hover:scale-[1.01] group overflow-hidden`}
    >
      {/* Top subtle highlight */}
      <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${pkg.gradient}`} />

      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <span
          className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
            pkg.popular
              ? "bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30"
              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          }`}
        >
          {pkg.badge}
        </span>
        <span className="flex items-center gap-1 text-xs text-slate-500 font-mono shrink-0">
          <Clock className="w-3.5 h-3.5" />
          {pkg.turnaround}
        </span>
      </div>

      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{pkg.title}</h3>
      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
        {pkg.description}
      </p>

      {/* Price */}
      <div className="mb-6 pb-6 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-baseline gap-1.5">
          <span className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {pkg.price}
          </span>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">{pkg.period}</span>
      </div>

      {/* Features */}
      <div className="space-y-2.5 mb-6 flex-1">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
          What&apos;s Included
        </p>
        {pkg.features.map((feature) => (
          <div
            key={feature}
            className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>{feature}</span>
          </div>
        ))}
      </div>

      {/* Optional footnote (e.g. WordPress KES 60,000 option) */}
      {pkg.footnote && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/8 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300/90">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
          <span>{pkg.footnote}</span>
        </div>
      )}

      {/* Actions: Request Service + WhatsApp */}
      <div className="space-y-2.5 mt-auto pt-4">
        <Button
          onClick={() => onSelect(pkg.title)}
          className={`w-full py-2.5 font-semibold text-sm transition-all duration-300 ${pkg.btnColor}`}
        >
          Request Package →
        </Button>

        <a
          href={getWhatsAppUrl(
            `Hi Fred! I'm interested in discussing the "${pkg.title}" package (${pkg.price}).`
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border border-emerald-500/30 hover:border-emerald-500/60 bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold text-xs transition-all duration-300"
        >
          <SiWhatsapp className="w-3.5 h-3.5" />
          Chat on WhatsApp
        </a>
      </div>
    </div>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

function ContactContent() {
  const searchParams = useSearchParams()
  const tabParam = searchParams.get("tab")
  const [activeTab, setActiveTab] = useState<"message" | "services">(
    tabParam === "services" ? "services" : "message"
  )

  useEffect(() => {
    if (tabParam === "services") {
      setActiveTab("services")
    } else if (tabParam === "message") {
      setActiveTab("message")
    }
  }, [tabParam])

  const [selectedPackage, setSelectedPackage] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Failed to send message")
      setIsSuccess(true)
      setFormData({ name: "", email: "", subject: "", message: "" })
      setSelectedPackage(null)
      setTimeout(() => setIsSuccess(false), 6000)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message")
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSelectPackage = (pkgTitle: string) => {
    setSelectedPackage(pkgTitle)
    setFormData((prev) => ({
      ...prev,
      subject: `[Service Inquiry] ${pkgTitle}`,
    }))
    setActiveTab("message")
    setTimeout(() => {
      document.getElementById("contact-form")?.scrollIntoView({ behavior: "smooth" })
    }, 120)
  }

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-[#080b12] text-slate-900 dark:text-slate-100">
      <PortfolioNav />

      <main className="pt-20">
        {/* ── Hero ── */}
        <section className="relative pt-12 pb-8 overflow-hidden border-b border-slate-200/60 dark:border-slate-800/50">
          {/* ambient glow */}
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 right-1/4 w-64 h-64 bg-blue-400/4 rounded-full blur-3xl pointer-events-none" />

          <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
            {/* Label */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-blue-500/20 bg-blue-500/5 mb-6">
              <span className="text-xs text-blue-500 font-mono tracking-wider">get in touch</span>
            </div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <h1 className="text-5xl lg:text-7xl font-black tracking-tighter text-slate-900 dark:text-white leading-none">
                  Let&apos;s Build
                  <br />
                  <span className="bg-gradient-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent">
                    Something.
                  </span>
                </h1>
              </div>

              {/* ── Segmented Tab Switcher ── */}
              <div className="inline-flex p-1.5 rounded-2xl bg-slate-200/70 dark:bg-[#161b22] border border-slate-300/60 dark:border-slate-800 self-start md:self-end shadow-sm">
                <button
                  type="button"
                  onClick={() => setActiveTab("message")}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-300 ${
                    activeTab === "message"
                      ? "bg-white dark:bg-[#0d1117] text-blue-600 dark:text-blue-400 shadow-md dark:shadow-none border border-slate-200/80 dark:border-slate-700/60"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Send className="w-4 h-4" />
                  Direct Message
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("services")}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-300 ${
                    activeTab === "services"
                      ? "bg-white dark:bg-[#0d1117] text-blue-600 dark:text-blue-400 shadow-md dark:shadow-none border border-slate-200/80 dark:border-slate-700/60"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Briefcase className="w-4 h-4" />
                  Services & Rates
                  <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-blue-500/10 text-blue-600 dark:text-blue-400 font-mono">
                    KES
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ── Tab Content ── */}
        <section className="relative py-16">
          <div className="relative max-w-7xl mx-auto px-6 lg:px-8">

            {/* ═════════════════════════════════════════════════════════════════
                TAB 1: DIRECT MESSAGE (Preserved exactly as-is)
            ══════════════════════════════════════════════════════════════════ */}
            {activeTab === "message" && (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 animate-fade-in">
                {/* ── Left column ── */}
                <div className="lg:col-span-2 space-y-10">

                  {/* Reasons to reach out */}
                  <div>
                    <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-4">
                      Why reach out?
                    </h2>
                    <div className="space-y-3">
                      {CONTACT_REASONS.map(({ icon: Icon, label, desc, color, bg }) => (
                        <div
                          key={label}
                          className={`flex items-start gap-4 p-4 rounded-xl border ${bg} transition-all duration-300`}
                        >
                          <div className={`mt-0.5 ${color}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white text-sm">{label}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Direct contact links */}
                  <div>
                    <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-4">
                      Direct links
                    </h2>
                    <div className="space-y-3">
                      {DIRECT_LINKS.map(({ icon: Icon, label, value, href, color, hover }) => (
                        <a
                          key={label}
                          href={href}
                          target={href.startsWith("mailto") ? undefined : "_blank"}
                          rel="noopener noreferrer"
                          className={`group flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-[#0d1117]/60 ${hover} transition-all duration-300 shadow-sm`}
                        >
                          <Icon className={`w-5 h-5 ${color} shrink-0`} />
                          <div className="min-w-0">
                            <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{value}</p>
                          </div>
                          <ArrowRight className="w-4 h-4 ml-auto text-slate-400 group-hover:text-blue-500 group-hover:translate-x-1 transition-all duration-200 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ── Right column: Form ── */}
                <div className="lg:col-span-3" id="contact-form">
                  <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800/60 bg-white dark:bg-[#0d1117]/60 overflow-hidden shadow-xl dark:shadow-blue-500/5">
                    {/* Top accent bar */}
                    <div className="h-1 w-full bg-gradient-to-r from-blue-600 to-blue-400" />

                    <div className="p-8">
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-2">
                        <Send className="w-5 h-5 text-blue-500" />
                        Send a message
                      </h2>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
                        Fill in the form and I&apos;ll get back to you as soon as possible.
                      </p>

                      {/* Package selected pill */}
                      {selectedPackage && (
                        <div className="mb-6 p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-between gap-3 text-xs text-blue-600 dark:text-blue-400 animate-fade-in">
                          <span className="flex items-center gap-1.5 font-medium">
                            <Sparkles className="w-3.5 h-3.5" />
                            Selected Package: <strong>{selectedPackage}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPackage(null)
                              setFormData((prev) => ({ ...prev, subject: "" }))
                            }}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"
                          >
                            ✕ Clear
                          </button>
                        </div>
                      )}

                      {isSuccess && (
                        <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-500/30 rounded-xl">
                          <p className="text-emerald-800 dark:text-emerald-400 font-medium text-sm">
                            ✅ Message sent! I&apos;ll get back to you soon.
                          </p>
                        </div>
                      )}
                      {error && (
                        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/30 rounded-xl">
                          <p className="text-red-800 dark:text-red-400 font-medium text-sm">❌ {error}</p>
                        </div>
                      )}

                      <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label htmlFor="name" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                              Name
                            </Label>
                            <Input
                              id="name"
                              name="name"
                              type="text"
                              placeholder="Fred Juma"
                              value={formData.name}
                              onChange={handleChange}
                              required
                              disabled={isLoading}
                              className="border-slate-200 dark:border-slate-700/60 focus:border-blue-500/60 focus:ring-blue-500/20 bg-slate-50 dark:bg-[#161b22] transition-all duration-200"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="email" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                              Email
                            </Label>
                            <Input
                              id="email"
                              name="email"
                              type="email"
                              placeholder="you@example.com"
                              value={formData.email}
                              onChange={handleChange}
                              required
                              disabled={isLoading}
                              className="border-slate-200 dark:border-slate-700/60 focus:border-blue-500/60 focus:ring-blue-500/20 bg-slate-50 dark:bg-[#161b22] transition-all duration-200"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor="subject" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            Subject
                          </Label>
                          <Input
                            id="subject"
                            name="subject"
                            type="text"
                            placeholder="Hiring · Collaboration · Project · Other"
                            value={formData.subject}
                            onChange={handleChange}
                            required
                            disabled={isLoading}
                            className="border-slate-200 dark:border-slate-700/60 focus:border-blue-500/60 focus:ring-blue-500/20 bg-slate-50 dark:bg-[#161b22] transition-all duration-200"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor="message" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            Message
                          </Label>
                          <Textarea
                            id="message"
                            name="message"
                            rows={6}
                            placeholder="Tell me about your project, role, or idea..."
                            value={formData.message}
                            onChange={handleChange}
                            required
                            disabled={isLoading}
                            className="border-slate-200 dark:border-slate-700/60 focus:border-blue-500/60 focus:ring-blue-500/20 bg-slate-50 dark:bg-[#161b22] transition-all duration-200 resize-none"
                          />
                        </div>

                        <Button
                          type="submit"
                          disabled={isLoading}
                          className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-semibold py-3 shadow-lg hover:shadow-blue-500/30 hover:scale-[1.02] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                        >
                          <Send className="w-4 h-4 mr-2" />
                          {isLoading ? "Sending..." : "Send Message"}
                        </Button>
                      </form>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ═════════════════════════════════════════════════════════════════
                TAB 2: SERVICES & RATES (KES + WhatsApp + Custom Quote)
            ══════════════════════════════════════════════════════════════════ */}
            {activeTab === "services" && (
              <div className="space-y-14 animate-fade-in">
                {/* Intro header */}
                <div className="text-center max-w-2xl mx-auto">
                  <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-3">
                    Development Packages &amp; Transparent Rates
                  </h2>
                  <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                    Structured scopes, realistic timelines, and milestone-based delivery—from normal
                    business websites to custom commerce platforms, mobile apps, and dedicated VPS
                    systems. Rates shown in Kenyan Shillings (KES).
                  </p>
                </div>

                {/* Row 1: 3-Package Web & Platform Grid */}
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 font-mono">
                      01 · Web &amp; Custom Platforms
                    </span>
                    <span className="hidden sm:inline-block text-xs text-slate-500 dark:text-slate-400 font-mono">
                      50% commencement · 50% completion
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {CORE_WEB_PACKAGES.map((pkg) => (
                      <ServicePackageCard
                        key={pkg.id}
                        pkg={pkg}
                        onSelect={handleSelectPackage}
                      />
                    ))}
                  </div>
                </div>

                {/* Row 2: Specialized Engineering (Native Android + Dedicated VPS / Phased) */}
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 font-mono">
                      02 · Mobile &amp; Dedicated Infrastructure
                    </span>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {SPECIALIZED_PACKAGES.map((pkg) => (
                      <ServicePackageCard
                        key={pkg.id}
                        pkg={pkg}
                        onSelect={handleSelectPackage}
                      />
                    ))}
                  </div>
                </div>

                {/* Commercial Terms & Transparency Strip */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {COMMERCIAL_HIGHLIGHTS.map(({ icon: Icon, title, detail }) => (
                    <div
                      key={title}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0d1117]/80 p-5 flex items-start gap-3.5"
                    >
                      <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                          {title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* ── Custom Quote & Bespoke Banner ── */}
                <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1117] p-8 overflow-hidden shadow-lg">
                  <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

                  <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="max-w-xl text-center md:text-left">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold mb-3">
                        Bespoke / Enterprise
                      </div>
                      <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                        Need a Custom Quote?
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        Have a specific architecture in mind, complex backend APIs, or need a custom solution? Let's get in touch!
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 shrink-0 w-full md:w-auto">
                      <Button
                        onClick={() => handleSelectPackage("Custom Scope / Bespoke Project")}
                        className="bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-2.5 shadow-md shadow-blue-500/20"
                      >
                        Inquire Custom Scope →
                      </Button>

                      <a
                        href={getWhatsAppUrl("Hi Fred! I have a custom project idea and would like to get a quote.")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl border border-emerald-500/40 hover:border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold text-sm transition-all duration-300"
                      >
                        <SiWhatsapp className="w-4 h-4" />
                        WhatsApp
                      </a>
                    </div>
                  </div>
                </div>

              </div>
            )}

          </div>
        </section>
      </main>

      <PortfolioFooter />
    </div>
  )
}

export default function ContactPage() {
  return (
    <Suspense fallback={null}>
      <ContactContent />
    </Suspense>
  )
}
