import Link from "next/link";
import {
  Tags,
  Bot,
  MessageSquareText,
  Search,
  BarChart3,
  BookOpen,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export const metadata = {
  title: "Features | Fixly",
  description:
    "Explore the full suite of Fixly platform features — intelligent ticket classification, autonomous resolution, predictive analytics, and more.",
};

const features = [
  {
    icon: Tags,
    title: "Intelligent Ticket Classification",
    description:
      "Automatically categorize, prioritize, and route incoming tickets with precision. Fixly analyzes ticket content, historical patterns, and team expertise to ensure every issue reaches the right person instantly.",
    bullets: [
      "Multi-label classification across category, urgency, and department",
      "Smart priority scoring based on business impact and SLA deadlines",
      "Automatic routing to the best-matched agent or team",
      "Continuous learning from agent corrections and feedback",
      "Support for custom taxonomies and organization-specific labels",
      "Real-time classification with sub-second response times",
    ],
  },
  {
    icon: Bot,
    title: "Autonomous Resolution Agents",
    description:
      "Deploy resolution agents that handle common IT issues end-to-end without human intervention. From password resets to software provisioning, repetitive tasks are resolved in seconds instead of hours.",
    bullets: [
      "Pre-built resolution workflows for 50+ common IT scenarios",
      "Custom workflow builder with drag-and-drop logic",
      "Secure integration with Active Directory, Okta, and IAM systems",
      "Escalation rules with intelligent handoff to human agents",
      "Full audit trail and compliance logging for every action",
      "Configurable approval gates for sensitive operations",
    ],
  },
  {
    icon: MessageSquareText,
    title: "Support Chatbot",
    description:
      "Give employees instant answers through a conversational interface embedded in Slack, Teams, or your internal portal. The chatbot draws from your knowledge base and ticket history to provide accurate, contextual help.",
    bullets: [
      "Natural language understanding for IT support queries",
      "Seamless integration with Slack, Microsoft Teams, and web portals",
      "Context-aware responses drawn from your knowledge base",
      "Guided troubleshooting flows for complex multi-step issues",
      "Automatic ticket creation when issues require human attention",
      "Multi-language support for global teams",
    ],
  },
  {
    icon: Search,
    title: "Root Cause Analysis",
    description:
      "Go beyond symptoms to identify the underlying causes of recurring incidents. Fixly correlates data across tickets, infrastructure logs, and change events to surface patterns humans would miss.",
    bullets: [
      "Automated correlation of related incidents and changes",
      "Timeline visualization of incident cascades and dependencies",
      "Pattern detection across ticket clusters and recurring themes",
      "Integration with monitoring tools like Datadog, PagerDuty, and Splunk",
      "Actionable recommendations to prevent future incidents",
      "Post-incident report generation with root cause summaries",
    ],
  },
  {
    icon: BarChart3,
    title: "Predictive Analytics",
    description:
      "Anticipate issues before they impact your business. Fixly surfaces trends, forecasts ticket volumes, and identifies at-risk SLAs so your team can act proactively rather than reactively.",
    bullets: [
      "Ticket volume forecasting with daily and weekly projections",
      "SLA breach prediction with early warning alerts",
      "Team workload analysis and capacity planning tools",
      "Trend detection for emerging issue categories",
      "Executive dashboards with real-time KPIs and benchmarks",
      "Exportable reports for stakeholder presentations",
    ],
  },
  {
    icon: BookOpen,
    title: "Knowledge Base Generator",
    description:
      "Transform resolved tickets into searchable, structured knowledge articles automatically. Fixly identifies reusable solutions and drafts documentation so your team never solves the same problem twice.",
    bullets: [
      "Automatic article drafting from resolved ticket conversations",
      "Smart deduplication to avoid redundant documentation",
      "Version control and approval workflows for published articles",
      "Semantic search for fast, accurate knowledge retrieval",
      "Gap analysis to identify undocumented topics and processes",
      "Integration with Confluence, Notion, and SharePoint",
    ],
  },
];

export default function FeaturesPage() {
  return (
    <>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#38240D]">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-fixly-600/20 rounded-full blur-[128px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-orange-400/10 rounded-full blur-[96px]" />

        <div className="relative mx-auto max-w-7xl px-6 pt-24 pb-20 sm:pt-32 sm:pb-28">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-sm text-slate-300 backdrop-blur-sm">
              <span className="flex h-2 w-2 rounded-full bg-fixly-400 animate-pulse" />
              Everything your IT team needs
            </div>

            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Platform Features
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-400">
              A complete ITSM platform built to eliminate manual triage, accelerate
              resolutions, and give your team the insights they need to deliver
              world-class IT support.
            </p>
          </div>
        </div>
      </section>

      {/* Feature Sections */}
      {features.map((feature, index) => {
        const Icon = feature.icon;
        const isEven = index % 2 === 0;
        const isDark = index % 2 === 1;

        return (
          <section
            key={feature.title}
            className={isDark ? "bg-[#38240D]" : "bg-white"}
          >
            <div className="mx-auto max-w-7xl px-6 py-20 sm:py-28">
              <div
                className={`flex flex-col gap-12 lg:gap-20 lg:items-center ${
                  isEven ? "lg:flex-row" : "lg:flex-row-reverse"
                }`}
              >
                {/* Text Content */}
                <div className="lg:w-1/2">
                  <div
                    className={`inline-flex items-center justify-center h-14 w-14 rounded-xl ${
                      isDark
                        ? "bg-fixly-600/20 text-fixly-400"
                        : "bg-fixly-50 text-fixly-600"
                    } mb-6`}
                  >
                    <Icon className="h-7 w-7" />
                  </div>

                  <h2
                    className={`text-3xl font-bold tracking-tight sm:text-4xl ${
                      isDark ? "text-white" : "text-[#38240D]"
                    }`}
                  >
                    {feature.title}
                  </h2>

                  <p
                    className={`mt-4 text-lg leading-relaxed ${
                      isDark ? "text-slate-400" : "text-slate-600"
                    }`}
                  >
                    {feature.description}
                  </p>
                </div>

                {/* Bullet Points */}
                <div className="lg:w-1/2">
                  <div
                    className={`rounded-2xl border p-8 ${
                      isDark
                        ? "border-white/10 bg-white/5"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <ul className="space-y-4">
                      {feature.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-3">
                          <CheckCircle2
                            className={`h-5 w-5 mt-0.5 shrink-0 ${
                              isDark ? "text-fixly-400" : "text-fixly-600"
                            }`}
                          />
                          <span
                            className={`text-sm leading-relaxed ${
                              isDark ? "text-slate-300" : "text-slate-700"
                            }`}
                          >
                            {bullet}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      {/* CTA Section */}
      <section className="relative overflow-hidden bg-[#38240D]">
        <div className="absolute inset-0 bg-gradient-to-br from-fixly-600/20 via-transparent to-orange-400/10" />

        <div className="relative mx-auto max-w-7xl px-6 py-20 sm:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to transform your IT support?
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-400">
              Start your free trial today. No credit card required. Set up in
              under 10 minutes and see results from day one.
            </p>

            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-lg bg-fixly-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-fixly-600/25 hover:bg-fixly-500 transition-all"
              >
                Start free trial
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/how-it-works"
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-all backdrop-blur-sm"
              >
                See how it works
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
