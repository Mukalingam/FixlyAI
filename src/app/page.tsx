import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Star,
  Shield,
  ShieldCheck,
  Zap,
  Bot,
  Tags,
  MessageSquareText,
  BarChart3,
  BookOpen,
  Search,
  Headphones,
  LifeBuoy,
  Wrench,
  Server,
  Sparkles,
  TrendingUp,
  Users,
  Lock,
  Globe,
  ChevronRight,
  Plug,
  Clock,
  Brain,
  ArrowUpRight,
  KeyRound,
  DatabaseZap,
  Eye,
  EyeOff,
  Fingerprint,
  FileKey2,
  Network,
  ServerCog,
} from "lucide-react";
import { Navbar } from "@/components/landing/navbar";
import { Footer } from "@/components/landing/footer";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function LandingPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  const isLoggedIn = !!user;

  return (
    <div className="min-h-screen bg-white">
      <Navbar isLoggedIn={isLoggedIn} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#38240D] via-[#4A3218] to-[#38240D]">
        {/* Background decorations */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-fixly-600/15 rounded-full blur-[128px]" />
          <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[120px]" />
          <div className="absolute top-1/2 right-0 w-[300px] h-[300px] bg-fixly-400/10 rounded-full blur-[100px]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-6 pt-20 pb-28 lg:pt-28 lg:pb-36">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16 items-center">
            {/* Left column - Text */}
            <div>
              <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
                Intelligent IT support that{" "}
                <span className="text-gradient">resolves itself.</span>
              </h1>

              <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-400">
                Fixly AI automatically classifies, prioritizes, and resolves IT tickets.
                Reduce resolution time by 85% with AI agents that learn and improve.
              </p>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-fixly-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-fixly-600/25 hover:bg-fixly-700 transition-all"
                >
                  Start free trial
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/how-it-works"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-all backdrop-blur-sm"
                >
                  See how it works
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-fixly-400" />
                  14-day free trial
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-fixly-400" />
                  No credit card required
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-fixly-400" />
                  5-minute setup
                </span>
              </div>
            </div>

            {/* Right column - Hero image */}
            <div className="relative">
              <div className="relative rounded-2xl border border-white/10 bg-white/5 p-1.5 backdrop-blur-sm shadow-2xl">
                <Image
                  src="https://images.unsplash.com/photo-1551434678-e076c223a692?w=800&h=540&fit=crop&q=80"
                  alt="IT team working on support dashboard"
                  width={800}
                  height={540}
                  className="rounded-xl object-cover"
                  priority
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-b border-slate-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {[
              { value: "85%", label: "Faster resolution time", icon: Clock },
              { value: "97%", label: "Classification accuracy", icon: Tags },
              { value: "60%", label: "Less manual triage", icon: Zap },
              { value: "10K+", label: "Tickets processed daily", icon: BarChart3 },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-fixly-50 text-fixly-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold tracking-tight text-[#38240D]">{stat.value}</p>
                    <p className="text-sm text-slate-500">{stat.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Core Features with images */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-fixly-600">Platform</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#38240D] sm:text-4xl">
              Everything you need for modern ITSM
            </h2>
            <p className="mt-4 text-lg text-slate-500">
              Six intelligent modules that automate your entire IT service management workflow.
            </p>
          </div>

          {/* Feature 1 - Left image */}
          <div className="mt-20 grid gap-12 lg:grid-cols-2 lg:gap-20 items-center">
            <div className="relative">
              <div className="overflow-hidden rounded-2xl shadow-xl">
                <Image
                  src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=700&h=480&fit=crop&q=80"
                  alt="Analytics dashboard showing ticket metrics"
                  width={700}
                  height={480}
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-2xl bg-fixly-100 -z-10" />
            </div>
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-fixly-50 text-fixly-600">
                <Tags className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-2xl font-bold text-[#38240D]">Intelligent Ticket Classification</h3>
              <p className="mt-4 text-base leading-relaxed text-slate-500">
                Multi-label AI classification with confidence scoring. Every incoming ticket is automatically
                categorized, assigned a priority level, and routed to the right team — in seconds.
              </p>
              <ul className="mt-6 space-y-3">
                {["97% classification accuracy", "Multi-label categorization", "Automatic priority assignment", "Smart team routing"].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm text-slate-600">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-fixly-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Feature 2 - Right image */}
          <div className="mt-24 grid gap-12 lg:grid-cols-2 lg:gap-20 items-center">
            <div className="order-2 lg:order-1">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Bot className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-2xl font-bold text-[#38240D]">Autonomous AI Agents</h3>
              <p className="mt-4 text-base leading-relaxed text-slate-500">
                Deploy intelligent agents that analyze tickets, generate resolutions, and respond to users
                automatically. Handle routine issues without human intervention.
              </p>
              <ul className="mt-6 space-y-3">
                {["70% auto-resolution rate", "Context-aware responses", "Continuous learning", "Escalation handling"].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm text-slate-600">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-fixly-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative order-1 lg:order-2">
              <div className="overflow-hidden rounded-2xl shadow-xl">
                <Image
                  src="https://images.unsplash.com/photo-1677442136019-21780ecad995?w=700&h=480&fit=crop&q=80"
                  alt="AI technology powering autonomous support agents"
                  width={700}
                  height={480}
                  className="object-cover"
                />
              </div>
              <div className="absolute -top-4 -left-4 h-24 w-24 rounded-2xl bg-amber-100 -z-10" />
            </div>
          </div>

          {/* Feature 3 - Left image */}
          <div className="mt-24 grid gap-12 lg:grid-cols-2 lg:gap-20 items-center">
            <div className="relative">
              <div className="overflow-hidden rounded-2xl shadow-xl">
                <Image
                  src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=700&h=480&fit=crop&q=80"
                  alt="Real-time analytics and insights dashboard"
                  width={700}
                  height={480}
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-2xl bg-fixly-100 -z-10" />
            </div>
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-fixly-50 text-fixly-600">
                <BarChart3 className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-2xl font-bold text-[#38240D]">Predictive Analytics & Insights</h3>
              <p className="mt-4 text-base leading-relaxed text-slate-500">
                Forecast ticket volumes, identify trends, and predict SLA breaches before they happen.
                Real-time dashboards give your team complete visibility.
              </p>
              <ul className="mt-6 space-y-3">
                {["Real-time dashboards", "SLA breach prediction", "Trend identification", "Root cause analysis"].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm text-slate-600">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-fixly-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* More Features Grid */}
      <section className="border-y border-slate-200 bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <p className="text-sm font-semibold uppercase tracking-widest text-fixly-600">Capabilities</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#38240D] sm:text-4xl">
              More powerful tools for your team
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: MessageSquareText,
                title: "Support Chatbot",
                description: "Conversational AI for first-line support. Resolve common issues instantly with knowledge-backed responses.",
                metric: "24/7 coverage",
                color: "bg-blue-50 text-blue-600",
              },
              {
                icon: Search,
                title: "Root Cause Analysis",
                description: "Identify patterns across tickets, detect recurring issues, and surface proactive fixes to reduce volume.",
                metric: "Proactive insights",
                color: "bg-purple-50 text-purple-600",
              },
              {
                icon: BookOpen,
                title: "Knowledge Base Generator",
                description: "Auto-generate KB articles from resolved tickets. Keep your knowledge base comprehensive and current.",
                metric: "Auto-generated",
                color: "bg-amber-50 text-amber-600",
              },
            ].map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-slate-200 bg-white p-8 transition-all hover:shadow-lg hover:border-fixly-200 hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${feature.color} transition-colors`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {feature.metric}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-[#38240D]">{feature.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-500">{feature.description}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/features"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-fixly-600 hover:text-fixly-700 transition-colors"
            >
              Explore all features
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-16 lg:grid-cols-2 items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-fixly-600">How it works</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#38240D] sm:text-4xl">
                Up and running in minutes
              </h2>
              <p className="mt-4 text-lg text-slate-500">
                Three simple steps to transform your IT support workflow.
              </p>

              <div className="mt-10 space-y-8">
                {[
                  {
                    num: "01",
                    icon: Plug,
                    title: "Connect your helpdesk",
                    description: "Integrate Freshdesk, Zendesk, Jira, or ServiceNow in minutes with secure API connections.",
                  },
                  {
                    num: "02",
                    icon: Brain,
                    title: "AI classifies & routes",
                    description: "Every ticket is analyzed, categorized with confidence scores, and routed to the right team automatically.",
                  },
                  {
                    num: "03",
                    icon: TrendingUp,
                    title: "Resolve & learn",
                    description: "Agents suggest resolutions. The system learns from outcomes to continuously improve accuracy.",
                  },
                ].map((step) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.num} className="flex gap-5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-fixly-600 text-white text-sm font-bold shadow-lg shadow-fixly-600/20">
                        {step.num}
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-[#38240D]">{step.title}</h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{step.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-10">
                <Link
                  href="/how-it-works"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-fixly-600 hover:text-fixly-700 transition-colors"
                >
                  Learn more about the process
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="relative">
              <div className="overflow-hidden rounded-2xl shadow-2xl">
                <Image
                  src="https://images.unsplash.com/photo-1553877522-43269d4ea984?w=700&h=600&fit=crop&q=80"
                  alt="Team collaborating on IT support workflow"
                  width={700}
                  height={600}
                  className="object-cover"
                />
              </div>
              {/* Decorative elements */}
              <div className="absolute -z-10 -bottom-6 -right-6 h-full w-full rounded-2xl border-2 border-fixly-200" />
            </div>
          </div>
        </div>
      </section>

      {/* Integrations */}
      <section className="bg-[#38240D] py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-fixly-400">Integrations</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Works with your existing tools
            </h2>
            <p className="mt-4 text-lg text-slate-400">
              One-click integrations with the platforms your team already uses.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { name: "Freshdesk", icon: Headphones, desc: "Help desk ticketing", tag: "Popular" },
              { name: "Zendesk", icon: LifeBuoy, desc: "Customer support", tag: "Popular" },
              { name: "Jira SM", icon: Wrench, desc: "IT operations", tag: "New" },
              { name: "ServiceNow", icon: Server, desc: "Enterprise ITSM", tag: "Enterprise" },
            ].map((integration) => {
              const Icon = integration.icon;
              return (
                <div
                  key={integration.name}
                  className="group rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition-all hover:bg-white/10 hover:border-white/20"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/10">
                      <Icon className="h-5 w-5 text-fixly-400" />
                    </div>
                    <span className="rounded-full bg-fixly-600/20 px-2.5 py-0.5 text-[10px] font-semibold text-fixly-400">
                      {integration.tag}
                    </span>
                  </div>
                  <p className="text-base font-semibold text-white">{integration.name}</p>
                  <p className="mt-1 text-sm text-slate-400">{integration.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/integrations-info"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-fixly-400 hover:text-fixly-300 transition-colors"
            >
              View all integrations
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <p className="text-sm font-semibold uppercase tracking-widest text-fixly-600">Testimonials</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#38240D] sm:text-4xl">
              Trusted by IT teams worldwide
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                quote: "Fixly reduced our ticket resolution time by 65%. The classification is remarkably accurate and the routing saves hours daily.",
                author: "Sarah Chen",
                role: "VP of IT Operations",
                company: "TechForward Inc.",
                avatar: "SC",
              },
              {
                quote: "The chatbot handles 40% of our tier-1 tickets automatically. Our agents can finally focus on complex issues that need human expertise.",
                author: "Marcus Rivera",
                role: "Support Director",
                company: "CloudScale Solutions",
                avatar: "MR",
              },
              {
                quote: "We connected Zendesk and had intelligent classification running within an hour. The ROI was immediate and measurable.",
                author: "Priya Sharma",
                role: "IT Manager",
                company: "GlobalReach Corp.",
                avatar: "PS",
              },
            ].map((t) => (
              <div
                key={t.author}
                className="rounded-2xl border border-slate-200 bg-white p-8 transition-all hover:shadow-lg hover:-translate-y-1"
              >
                <div className="flex gap-0.5 mb-5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-slate-600">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="mt-6 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-fixly-500 to-fixly-700 text-sm font-semibold text-white">
                    {t.avatar}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#38240D]">{t.author}</p>
                    <p className="text-xs text-slate-500">{t.role}, {t.company}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Security */}
      <section className="border-y border-slate-200 bg-slate-50 py-24">
        <div className="mx-auto max-w-7xl px-6">
          {/* Section header */}
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-fixly-100 text-fixly-600">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <p className="text-sm font-semibold uppercase tracking-widest text-fixly-600">
              Security & Compliance
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#38240D] sm:text-4xl">
              Your data security is our top priority
            </h2>
            <p className="mt-4 text-lg text-slate-500">
              We understand that connecting your IT systems to an AI platform requires absolute trust.
              Fixly AI is built with security-first architecture — from database to dashboard.
            </p>
          </div>

          {/* Primary security pillars */}
          <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: DatabaseZap,
                title: "Row-Level Data Isolation",
                desc: "Every database query is scoped to your organization using PostgreSQL Row-Level Security (RLS) policies. Your data is physically and logically separated — no organization can ever access another's records, even through the API layer.",
                highlight: "34 RLS policies across all tables",
                color: "bg-fixly-50 text-fixly-600",
              },
              {
                icon: KeyRound,
                title: "Role-Based Access Control",
                desc: "Five granular permission levels — Owner, Admin, Manager, Agent, and Viewer — with feature-level access control. Admins configure exactly which features each team member can use, from ticket classification to analytics.",
                highlight: "5 roles, 8 feature permissions",
                color: "bg-amber-50 text-amber-600",
              },
              {
                icon: Lock,
                title: "Encrypted Connections",
                desc: "All data in transit is protected with TLS 1.2+ encryption. API credentials for your integrations are transmitted over HTTPS and stored securely. Database connections use SSL with certificate verification.",
                highlight: "TLS 1.2+ enforced everywhere",
                color: "bg-emerald-50 text-emerald-600",
              },
              {
                icon: Fingerprint,
                title: "Secure Authentication",
                desc: "Enterprise-grade auth with session-based tokens, secure HTTP-only cookies, and Google OAuth support. Comprehensive logout clears all session data across cookies and local storage — no stale sessions left behind.",
                highlight: "OAuth 2.0 + session tokens",
                color: "bg-blue-50 text-blue-600",
              },
              {
                icon: EyeOff,
                title: "Zero Data Retention by AI",
                desc: "Your ticket data is processed by AI in real-time and never stored by the language model. Claude processes your data statelessly — nothing is retained, used for training, or accessible after the request completes.",
                highlight: "Stateless AI processing",
                color: "bg-purple-50 text-purple-600",
              },
              {
                icon: Network,
                title: "Multi-Tenant Architecture",
                desc: "Built from the ground up for multi-tenancy. Organization-scoped security functions run at the database level, ensuring complete isolation even if application logic is bypassed. Each tenant operates in a sandboxed environment.",
                highlight: "Database-enforced isolation",
                color: "bg-rose-50 text-rose-600",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="group rounded-2xl border border-slate-200 bg-white p-7 transition-all hover:shadow-lg hover:border-fixly-200"
                >
                  <div className="flex items-center justify-between">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      {item.highlight}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-[#38240D]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Integration credential security callout */}
          <div className="mt-14 rounded-2xl border border-fixly-200 bg-gradient-to-r from-fixly-50 via-white to-fixly-50 p-8 md:p-10">
            <div className="grid gap-8 lg:grid-cols-5 items-center">
              <div className="lg:col-span-3">
                <div className="flex items-center gap-3 mb-4">
                  <FileKey2 className="h-6 w-6 text-fixly-600" />
                  <h3 className="text-lg font-bold text-[#38240D]">
                    How we protect your integration credentials
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-slate-600">
                  When you connect Freshdesk, Zendesk, Jira, or ServiceNow, your API keys and tokens
                  are stored in an encrypted PostgreSQL database with row-level security. Credentials are
                  never exposed to the frontend, never logged in plain text, and never shared across
                  organizations. All API calls to your platforms are made server-side through secure,
                  authenticated channels.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  {[
                    "Server-side only",
                    "RLS-protected storage",
                    "Per-org isolation",
                    "No frontend exposure",
                  ].map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-full bg-fixly-100 px-3 py-1 text-xs font-medium text-fixly-700"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="lg:col-span-2">
                <div className="space-y-3">
                  {[
                    { label: "Freshdesk", detail: "API Key encrypted at rest" },
                    { label: "Zendesk", detail: "OAuth token, scoped access" },
                    { label: "Jira SM", detail: "API token, email-verified" },
                    { label: "ServiceNow", detail: "Instance credentials, isolated" },
                  ].map((int) => (
                    <div
                      key={int.label}
                      className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
                    >
                      <Shield className="h-4 w-4 shrink-0 text-fixly-500" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#38240D]">{int.label}</p>
                        <p className="text-xs text-slate-500">{int.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Compliance & trust badges */}
          <div className="mt-14 grid grid-cols-2 gap-5 md:grid-cols-4">
            {[
              {
                icon: Shield,
                title: "SOC 2 Type II",
                desc: "Aligned architecture",
              },
              {
                icon: Globe,
                title: "GDPR Ready",
                desc: "Data residency controls",
              },
              {
                icon: ServerCog,
                title: "99.9% Uptime SLA",
                desc: "Enterprise reliability",
              },
              {
                icon: Eye,
                title: "Full Audit Trail",
                desc: "Activity logging & monitoring",
              },
            ].map((badge) => {
              const Icon = badge.icon;
              return (
                <div
                  key={badge.title}
                  className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#38240D] text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#38240D]">{badge.title}</p>
                    <p className="text-xs text-slate-500">{badge.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-fixly-600">Pricing</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#38240D] sm:text-4xl">
              Simple, transparent pricing
            </h2>
            <p className="mt-4 text-lg text-slate-500">
              Every plan includes AI features. No expensive add-ons. Start with a 14-day free trial.
            </p>
          </div>

          <div className="mx-auto mt-14 grid max-w-6xl grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: "Starter",
                desc: "Small IT teams getting started",
                price: "$29",
                annual: "$24",
                agents: "Up to 10 agents",
                tickets: "1,000 tickets/mo",
                popular: false,
                features: [
                  { text: "AI Ticket Classification", included: true },
                  { text: "AI Chatbot", included: true },
                  { text: "AI Resolution (Basic)", included: true },
                  { text: "AI Assignment Agent", included: false },
                  { text: "1 Integration", included: true },
                  { text: "500 KB Articles", included: true },
                  { text: "Basic Analytics", included: true },
                  { text: "Email Support", included: true },
                  { text: "SSO / SAML", included: false },
                ],
                cta: "Get started",
                ctaStyle: "border",
              },
              {
                name: "Professional",
                desc: "Growing teams that need full AI",
                price: "$59",
                annual: "$49",
                agents: "Up to 50 agents",
                tickets: "10,000 tickets/mo",
                popular: true,
                features: [
                  { text: "AI Ticket Classification", included: true },
                  { text: "AI Chatbot", included: true },
                  { text: "AI Resolution (Advanced)", included: true },
                  { text: "AI Assignment Agent", included: true },
                  { text: "3 Integrations", included: true },
                  { text: "2,000 KB Articles", included: true },
                  { text: "Advanced Analytics", included: true },
                  { text: "Email + Chat Support", included: true },
                  { text: "SSO / SAML", included: false },
                ],
                cta: "Start free trial",
                ctaStyle: "primary",
              },
              {
                name: "Business",
                desc: "Large teams & multi-department IT",
                price: "$99",
                annual: "$84",
                agents: "Up to 200 agents",
                tickets: "50,000 tickets/mo",
                popular: false,
                features: [
                  { text: "AI Ticket Classification", included: true },
                  { text: "AI Chatbot", included: true },
                  { text: "AI Resolution (Advanced)", included: true },
                  { text: "AI Assignment Agent", included: true },
                  { text: "Unlimited Integrations", included: true },
                  { text: "Unlimited KB Articles", included: true },
                  { text: "Analytics + API Access", included: true },
                  { text: "Priority Support", included: true },
                  { text: "SSO / SAML", included: true },
                ],
                cta: "Start free trial",
                ctaStyle: "border",
              },
              {
                name: "Enterprise",
                desc: "Tailored for enterprise-scale",
                price: "Custom",
                annual: null,
                agents: "Unlimited agents",
                tickets: "Unlimited tickets",
                popular: false,
                features: [
                  { text: "AI Ticket Classification", included: true },
                  { text: "AI Chatbot", included: true },
                  { text: "AI Resolution + Custom", included: true },
                  { text: "AI Assignment Agent", included: true },
                  { text: "Unlimited Integrations", included: true },
                  { text: "Unlimited KB Articles", included: true },
                  { text: "Custom Dashboards", included: true },
                  { text: "Dedicated CSM", included: true },
                  { text: "SSO / SAML + Audit Logs", included: true },
                ],
                cta: "Contact sales",
                ctaStyle: "dark",
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`relative rounded-2xl bg-white p-7 transition-all hover:shadow-lg ${
                  plan.popular
                    ? "border-2 border-fixly-600 shadow-xl shadow-fixly-600/10"
                    : "border border-slate-200"
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-fixly-600 px-4 py-1 text-xs font-semibold text-white">
                    Most popular
                  </div>
                )}

                <h3 className="text-lg font-bold text-[#38240D]">{plan.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{plan.desc}</p>

                <div className="mt-5">
                  <span className="text-3xl font-bold text-[#38240D]">{plan.price}</span>
                  {plan.price !== "Custom" && (
                    <span className="text-sm text-slate-500">/agent/mo</span>
                  )}
                </div>
                {plan.annual ? (
                  <p className="mt-1 text-xs font-semibold text-green-600">
                    {plan.annual}/agent/mo billed annually
                  </p>
                ) : plan.price === "Custom" ? (
                  <p className="mt-1 text-xs text-slate-400">Contact sales for pricing</p>
                ) : null}

                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="text-xs font-semibold text-[#38240D]">{plan.agents}</p>
                  <p className="text-xs text-slate-400">{plan.tickets}</p>
                </div>

                <ul className="mt-4 space-y-2.5">
                  {plan.features.map((f) => (
                    <li key={f.text} className="flex items-start gap-2 text-xs">
                      {f.included ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-fixly-500" />
                      ) : (
                        <span className="mt-0.5 h-3.5 w-3.5 shrink-0 text-center text-slate-300 leading-[14px]">
                          &mdash;
                        </span>
                      )}
                      <span className={f.included ? "text-slate-600" : "text-slate-400"}>
                        {f.text}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={plan.ctaStyle === "dark" ? "/signup" : "/signup"}
                  className={`mt-6 flex w-full items-center justify-center rounded-lg py-2.5 text-sm font-semibold transition-colors ${
                    plan.ctaStyle === "primary"
                      ? "bg-fixly-600 text-white hover:bg-fixly-700"
                      : plan.ctaStyle === "dark"
                        ? "bg-[#38240D] text-white hover:bg-[#4A3218]"
                        : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>

          {/* AI included callout */}
          <div className="mx-auto mt-10 max-w-3xl rounded-xl bg-fixly-50 border border-fixly-200 px-6 py-4 text-center">
            <p className="text-sm text-fixly-800">
              <span className="font-semibold">AI included in every plan.</span>{" "}
              Unlike competitors who charge $29–$50/agent extra for AI features,
              Fixly includes classification, chatbot, resolution, and assignment AI at no additional cost.
            </p>
          </div>

          <div className="mt-8 text-center">
            <p className="text-xs text-slate-400">
              All prices in USD. End-users/requesters are always free. Annual billing saves 15–20%.
            </p>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#38240D] via-[#4A3218] to-[#38240D]">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/3 w-[500px] h-[500px] bg-fixly-600/15 rounded-full blur-[128px]" />
          <div className="absolute bottom-0 right-1/3 w-[400px] h-[400px] bg-amber-500/10 rounded-full blur-[100px]" />
        </div>
        <div className="relative mx-auto max-w-4xl px-6 py-24 text-center">
          <div className="mx-auto mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-fixly-600/20">
            <Sparkles className="h-8 w-8 text-fixly-400" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Ready to transform your IT support?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-400">
            Join hundreds of IT teams using Fixly to deliver faster, smarter support.
            Start your free trial today.
          </p>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-fixly-600 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-fixly-600/25 hover:bg-fixly-700 transition-all"
            >
              Start free trial
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-8 py-3.5 text-sm font-semibold text-slate-300 hover:text-white hover:border-white/30 transition-all"
            >
              Sign in to your account
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
