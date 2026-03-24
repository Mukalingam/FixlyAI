import Link from "next/link";
import { CheckCircle2, X, Minus } from "lucide-react";

const plans = [
  {
    name: "Starter",
    price: { monthly: 29, annual: 24 },
    description: "Small IT teams getting started with AI-powered support.",
    highlighted: false,
    cta: "Get started",
    ctaHref: "/signup?plan=starter",
    agents: "Up to 10 agents",
    tickets: "1,000 tickets/mo",
    features: [
      { label: "AI Ticket Classification", included: true },
      { label: "AI Chatbot", included: true },
      { label: "AI Resolution (Basic)", included: true },
      { label: "AI Assignment Agent", included: false },
      { label: "1 Integration", included: true },
      { label: "500 KB Articles", included: true },
      { label: "Basic Analytics", included: true },
      { label: "Email Support", included: true },
      { label: "SSO / SAML", included: false },
    ],
  },
  {
    name: "Professional",
    price: { monthly: 59, annual: 49 },
    description:
      "Growing teams that need the full power of AI across every workflow.",
    highlighted: true,
    badge: "Most Popular",
    cta: "Start free trial",
    ctaHref: "/signup?plan=professional",
    agents: "Up to 50 agents",
    tickets: "10,000 tickets/mo",
    features: [
      { label: "AI Ticket Classification", included: true },
      { label: "AI Chatbot", included: true },
      { label: "AI Resolution (Advanced)", included: true },
      { label: "AI Assignment Agent", included: true },
      { label: "3 Integrations", included: true },
      { label: "2,000 KB Articles", included: true },
      { label: "Advanced Analytics", included: true },
      { label: "Email + Chat Support", included: true },
      { label: "SSO / SAML", included: false },
    ],
  },
  {
    name: "Business",
    price: { monthly: 99, annual: 84 },
    description:
      "Large teams and multi-department IT operations at scale.",
    highlighted: false,
    cta: "Start free trial",
    ctaHref: "/signup?plan=business",
    agents: "Up to 200 agents",
    tickets: "50,000 tickets/mo",
    features: [
      { label: "AI Ticket Classification", included: true },
      { label: "AI Chatbot", included: true },
      { label: "AI Resolution (Advanced)", included: true },
      { label: "AI Assignment Agent", included: true },
      { label: "Unlimited Integrations", included: true },
      { label: "Unlimited KB Articles", included: true },
      { label: "Analytics + API Access", included: true },
      { label: "Priority Support", included: true },
      { label: "SSO / SAML", included: true },
    ],
  },
  {
    name: "Enterprise",
    price: null,
    description:
      "Tailored for enterprise-scale with dedicated support and custom SLAs.",
    highlighted: false,
    cta: "Contact sales",
    ctaHref: "/contact?plan=enterprise",
    agents: "Unlimited agents",
    tickets: "Unlimited tickets",
    features: [
      { label: "AI Ticket Classification", included: true },
      { label: "AI Chatbot", included: true },
      { label: "AI Resolution + Custom Models", included: true },
      { label: "AI Assignment Agent", included: true },
      { label: "Unlimited Integrations", included: true },
      { label: "Unlimited KB Articles", included: true },
      { label: "Custom Dashboards", included: true },
      { label: "Dedicated CSM", included: true },
      { label: "SSO / SAML + Audit Logs", included: true },
    ],
  },
];

const faqs = [
  {
    question: "Can I switch plans later?",
    answer:
      "Absolutely. You can upgrade or downgrade your plan at any time from your account settings. When upgrading, you'll be prorated for the remainder of your billing cycle. When downgrading, the change takes effect at the start of your next billing period.",
  },
  {
    question: "What counts as a ticket?",
    answer:
      "A ticket is any incident, service request, or issue created in your connected ticketing system that Fixly processes. Internal notes and status updates on existing tickets do not count toward your monthly limit.",
  },
  {
    question: "Is there a free trial?",
    answer:
      "Yes. All plans come with a 14-day free trial, no credit card required. You'll have full access to all features included in your chosen plan during the trial period.",
  },
  {
    question: "How does per-agent pricing work?",
    answer:
      "You pay per support agent (fulfiller) who uses Fixly. End-users and requesters who submit tickets are always free and unlimited. Only agents who log in and manage tickets count toward your agent limit.",
  },
  {
    question: "How does annual billing work?",
    answer:
      "Annual billing is paid upfront for 12 months and gives you a 15–20% discount compared to monthly billing. If you cancel during an annual term, you'll retain access until the end of the paid period.",
  },
  {
    question: "What integrations are supported?",
    answer:
      "We currently support Freshdesk and Zendesk, with Jira Service Management, ServiceNow, and ConnectWise coming soon. Enterprise customers can request custom integrations as part of their agreement.",
  },
  {
    question: "Is AI really included in every plan?",
    answer:
      "Yes. Unlike competitors who charge $29–$50/agent extra for AI features, every Fixly plan includes AI ticket classification, AI chatbot, and AI resolution at no additional cost. The AI Assignment Agent is available on Professional plans and above.",
  },
  {
    question: "Is my data secure?",
    answer:
      "Security is foundational to Fixly. All data is encrypted in transit (TLS 1.2+) and isolated per organization with 34 Row-Level Security policies. AI processing is stateless — your data is never stored or used for model training.",
  },
];

export default function PricingPage() {
  return (
    <main className="bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-fixly-50 to-white pt-24 pb-16">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-fixly-100/40 via-transparent to-transparent" />
        <div className="relative mx-auto max-w-4xl px-6 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            Simple, transparent pricing
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-gray-600">
            Every plan includes AI features &mdash; no expensive add-ons.
            Start with a 14-day free trial, scale as your team grows.
          </p>
          <p className="mt-3 text-sm text-gray-400">
            All prices per agent/month. End-users and requesters are always free.
          </p>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="mx-auto max-w-7xl px-6 pb-16">
        <div className="grid gap-6 lg:grid-cols-4 md:grid-cols-2">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col rounded-2xl border p-7 ${
                plan.highlighted
                  ? "border-fixly-500 bg-white shadow-xl shadow-fixly-100/50 ring-2 ring-fixly-500"
                  : "border-gray-200 bg-white shadow-sm"
              }`}
            >
              {plan.highlighted && plan.badge && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center rounded-full bg-fixly-600 px-4 py-1 text-xs font-semibold text-white">
                    {plan.badge}
                  </span>
                </div>
              )}

              <div className="mb-5">
                <h3 className="text-lg font-bold text-gray-900">
                  {plan.name}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  {plan.description}
                </p>
              </div>

              <div className="mb-2">
                {plan.price ? (
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold tracking-tight text-gray-900">
                      ${plan.price.monthly}
                    </span>
                    <span className="text-sm font-medium text-gray-500">
                      /agent/mo
                    </span>
                  </div>
                ) : (
                  <div className="flex items-baseline">
                    <span className="text-4xl font-bold tracking-tight text-gray-900">
                      Custom
                    </span>
                  </div>
                )}
                {plan.price ? (
                  <p className="mt-1 text-xs font-semibold text-green-600">
                    ${plan.price.annual}/agent/mo billed annually
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-gray-400">
                    Contact sales for pricing
                  </p>
                )}
              </div>

              {/* Agent & ticket limits */}
              <div className="mb-5 border-t border-gray-100 pt-4">
                <p className="text-sm font-semibold text-gray-900">{plan.agents}</p>
                <p className="text-xs text-gray-400">{plan.tickets}</p>
              </div>

              <Link
                href={plan.ctaHref}
                className={`mb-6 block rounded-lg px-4 py-2.5 text-center text-sm font-semibold transition-colors ${
                  plan.highlighted
                    ? "bg-fixly-600 text-white hover:bg-fixly-700"
                    : plan.price === null
                      ? "bg-[#38240D] text-white hover:bg-[#4A3218]"
                      : "bg-gray-50 text-gray-900 ring-1 ring-inset ring-gray-200 hover:bg-gray-100"
                }`}
              >
                {plan.cta}
              </Link>

              <ul className="flex-1 space-y-2.5">
                {plan.features.map((feature) => (
                  <li key={feature.label} className="flex items-start gap-2.5">
                    {feature.included ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-fixly-600" />
                    ) : (
                      <Minus className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-300" />
                    )}
                    <span
                      className={`text-sm ${
                        feature.included ? "text-gray-700" : "text-gray-400"
                      }`}
                    >
                      {feature.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* AI included callout */}
        <div className="mx-auto mt-10 max-w-3xl rounded-xl border border-fixly-200 bg-fixly-50 px-6 py-4 text-center">
          <p className="text-sm text-fixly-800">
            <span className="font-semibold">AI included in every plan.</span>{" "}
            Unlike competitors who charge $29–$50/agent extra for AI features,
            Fixly includes classification, chatbot, resolution, and assignment AI at no additional cost.
          </p>
        </div>

        <div className="mt-6 text-center">
          <p className="text-xs text-gray-400">
            All prices in USD. Annual billing saves 15–20%. 14-day free trial on all plans.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-gray-100 bg-gray-50 py-24">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight text-gray-900">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 text-center text-gray-600">
            Everything you need to know about Fixly pricing and plans.
          </p>

          <dl className="mt-12 space-y-6">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-gray-100"
              >
                <dt className="text-base font-semibold text-gray-900">
                  {faq.question}
                </dt>
                <dd className="mt-3 text-sm leading-relaxed text-gray-600">
                  {faq.answer}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white py-24">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">
            Still have questions?
          </h2>
          <p className="mt-4 text-lg text-gray-600">
            Our team is happy to walk you through a demo, answer questions, or
            help you find the right plan for your organization.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/contact"
              className="inline-flex items-center rounded-lg bg-fixly-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-fixly-700"
            >
              Talk to Sales
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center rounded-lg bg-white px-6 py-3 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-200 transition-colors hover:bg-gray-50"
            >
              Start Free Trial
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
