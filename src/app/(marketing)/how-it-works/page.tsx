import Link from "next/link";
import {
  Plug,
  RefreshCw,
  Tags,
  Bot,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
  X,
  Clock,
  Zap,
} from "lucide-react";

const steps = [
  {
    number: 1,
    title: "Connect Your Helpdesk",
    description:
      "Link your existing ticketing system to Fixly in minutes. We support Freshdesk, Zendesk, and more through secure API integrations. No migration needed — your team keeps using the tools they already know.",
    icon: Plug,
    metrics: [
      { label: "Setup Time", value: "< 5 min" },
      { label: "Integrations", value: "10+" },
      { label: "Data Security", value: "SOC 2" },
    ],
  },
  {
    number: 2,
    title: "Tickets Flow In",
    description:
      "Once connected, tickets sync automatically via real-time webhooks. Every new ticket, update, and resolution is captured instantly. No manual imports, no delays — your data stays perfectly in sync around the clock.",
    icon: RefreshCw,
    metrics: [
      { label: "Sync Latency", value: "< 2s" },
      { label: "Uptime", value: "99.9%" },
      { label: "Webhook Events", value: "Real-time" },
    ],
  },
  {
    number: 3,
    title: "Intelligent Classification",
    description:
      "Every incoming ticket is automatically categorized by type, assigned a priority level, and scored for confidence. Routing rules ensure tickets land with the right team instantly — no more manual triage bottlenecks.",
    icon: Tags,
    metrics: [
      { label: "Accuracy", value: "95%+" },
      { label: "Classification Speed", value: "< 1s" },
      { label: "Categories", value: "Unlimited" },
    ],
  },
  {
    number: 4,
    title: "Automated Resolution",
    description:
      "Fixly agents analyze each ticket against your knowledge base and past resolutions. For common issues, responses are drafted and sent automatically. Complex tickets get enriched with context so your team resolves them faster.",
    icon: Bot,
    metrics: [
      { label: "Auto-resolved", value: "40%+" },
      { label: "Response Time", value: "< 30s" },
      { label: "CSAT Impact", value: "+25%" },
    ],
  },
  {
    number: 5,
    title: "Learn & Improve",
    description:
      "Every resolution feeds back into the system. Agent feedback, customer satisfaction scores, and resolution outcomes continuously refine classification and response quality. Your support gets smarter every single day.",
    icon: TrendingUp,
    metrics: [
      { label: "Feedback Loop", value: "Continuous" },
      { label: "Monthly Improvement", value: "3-5%" },
      { label: "Custom Training", value: "Included" },
    ],
  },
];

const comparisonRows = [
  {
    category: "Ticket Triage",
    before: "Manual sorting by L1 agents",
    after: "Instant classification with confidence scoring",
  },
  {
    category: "Response Time",
    before: "4-8 hours average first response",
    after: "Under 30 seconds for common issues",
  },
  {
    category: "Routing",
    before: "Misrouted tickets bounce between teams",
    after: "Automatic routing to the right team, first time",
  },
  {
    category: "Knowledge Base",
    before: "Agents search docs manually for each ticket",
    after: "Relevant articles surfaced automatically",
  },
  {
    category: "Reporting",
    before: "Spreadsheets and manual data pulls",
    after: "Real-time dashboards with actionable insights",
  },
  {
    category: "Scalability",
    before: "Hire more agents as volume grows",
    after: "Handle 10x volume with the same team",
  },
];

export default function HowItWorksPage() {
  return (
    <main>
      {/* Hero Section */}
      <section className="relative bg-[#38240D] py-24 sm:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-fixly-900/20 via-slate-950 to-slate-950" />
        <div className="relative mx-auto max-w-7xl px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-orange-500/10 px-4 py-1.5 text-sm font-medium text-orange-400 ring-1 ring-orange-500/20 mb-8">
            <Zap className="h-4 w-4" />
            From ticket chaos to resolution in seconds
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
            How Fixly{" "}
            <span className="text-orange-400">Works</span>
          </h1>
          <p className="mt-6 max-w-2xl mx-auto text-lg leading-8 text-slate-400">
            Five simple steps transform your IT support from a reactive
            bottleneck into a streamlined, intelligent resolution engine.
            Here is exactly what happens from the moment you connect.
          </p>
          <div className="mt-10 flex items-center justify-center gap-x-6">
            <Link
              href="/signup"
              className="rounded-lg bg-fixly-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-fixly-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              Get Started Free
            </Link>
            <Link
              href="/pricing"
              className="group text-sm font-semibold leading-6 text-slate-300 hover:text-white transition-colors flex items-center gap-1"
            >
              View Pricing
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      {/* Steps Timeline Section */}
      <section className="bg-white py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-20">
            <h2 className="text-3xl font-bold tracking-tight text-[#38240D] sm:text-4xl">
              The Fixly Process
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              A clear, repeatable workflow that turns every ticket into a
              resolution — faster than ever before.
            </p>
          </div>

          <div className="relative">
            {/* Vertical connector line */}
            <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-fixly-500 via-orange-400 to-orange-300 hidden lg:block" />

            <div className="space-y-16 lg:space-y-24">
              {steps.map((step, idx) => {
                const Icon = step.icon;
                const isEven = idx % 2 === 0;

                return (
                  <div key={step.number} className="relative">
                    {/* Step number on the timeline (desktop) */}
                    <div className="hidden lg:flex absolute left-0 top-0 z-10 h-16 w-16 items-center justify-center rounded-full bg-fixly-600 text-white text-xl font-bold shadow-lg shadow-fixly-600/30 ring-4 ring-white">
                      {step.number}
                    </div>

                    <div
                      className={`lg:ml-28 rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 shadow-sm hover:shadow-md transition-shadow ${
                        isEven ? "" : ""
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start gap-6">
                        {/* Mobile step number + icon */}
                        <div className="flex items-center gap-4 lg:hidden">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-fixly-600 text-white text-lg font-bold shadow-md">
                            {step.number}
                          </div>
                          <div className="h-12 w-12 rounded-xl bg-orange-50 flex items-center justify-center">
                            <Icon className="h-6 w-6 text-orange-600" />
                          </div>
                        </div>

                        {/* Desktop icon */}
                        <div className="hidden lg:flex h-14 w-14 shrink-0 rounded-xl bg-orange-50 items-center justify-center">
                          <Icon className="h-7 w-7 text-orange-600" />
                        </div>

                        <div className="flex-1">
                          <h3 className="text-xl font-semibold text-[#38240D] sm:text-2xl">
                            {step.title}
                          </h3>
                          <p className="mt-3 text-base leading-7 text-slate-600">
                            {step.description}
                          </p>

                          {/* Metrics */}
                          <div className="mt-6 grid grid-cols-3 gap-4">
                            {step.metrics.map((metric) => (
                              <div
                                key={metric.label}
                                className="rounded-lg bg-slate-50 p-3 text-center"
                              >
                                <p className="text-lg font-bold text-orange-600">
                                  {metric.value}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">
                                  {metric.label}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Before vs After Section */}
      <section className="bg-[#38240D] py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Before vs After{" "}
              <span className="text-orange-400">Fixly</span>
            </h2>
            <p className="mt-4 text-lg text-slate-400">
              See how Fixly transforms every aspect of your IT support
              operations.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-800">
            {/* Table Header */}
            <div className="grid grid-cols-3 bg-[#4A3218]">
              <div className="p-5 text-sm font-semibold text-slate-400 uppercase tracking-wider">
                Category
              </div>
              <div className="p-5 text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Clock className="h-4 w-4 text-red-400" />
                Before Fixly
              </div>
              <div className="p-5 text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Zap className="h-4 w-4 text-orange-400" />
                After Fixly
              </div>
            </div>

            {/* Table Rows */}
            {comparisonRows.map((row, idx) => (
              <div
                key={row.category}
                className={`grid grid-cols-3 ${
                  idx % 2 === 0 ? "bg-[#38240D]" : "bg-[#4A3218]/50"
                } ${
                  idx < comparisonRows.length - 1
                    ? "border-b border-slate-800"
                    : ""
                }`}
              >
                <div className="p-5 text-sm font-medium text-white">
                  {row.category}
                </div>
                <div className="p-5 flex items-start gap-2">
                  <X className="h-4 w-4 mt-0.5 shrink-0 text-red-400" />
                  <span className="text-sm text-slate-400">{row.before}</span>
                </div>
                <div className="p-5 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-orange-400" />
                  <span className="text-sm text-slate-300">{row.after}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-white py-24 sm:py-32">
        <div className="mx-auto max-w-4xl px-6 lg:px-8 text-center">
          <div className="rounded-3xl bg-gradient-to-br from-fixly-600 to-fixly-700 px-8 py-16 sm:px-16 shadow-2xl shadow-fixly-600/20">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to transform your IT support?
            </h2>
            <p className="mt-4 text-lg text-orange-100 max-w-2xl mx-auto">
              Join hundreds of IT teams who have cut their resolution times by
              60% and reduced ticket backlog by 80%. Get started in under five
              minutes.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/signup"
                className="w-full sm:w-auto rounded-lg bg-white px-8 py-3.5 text-sm font-semibold text-orange-700 shadow-sm hover:bg-orange-50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Start Free Trial
              </Link>
              <Link
                href="/contact"
                className="w-full sm:w-auto group rounded-lg border border-orange-300/30 px-8 py-3.5 text-sm font-semibold text-white hover:bg-fixly-700 transition-colors flex items-center justify-center gap-2"
              >
                Talk to Sales
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
