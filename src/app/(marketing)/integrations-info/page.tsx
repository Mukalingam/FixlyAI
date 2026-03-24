import Link from "next/link";
import {
  Headphones,
  LifeBuoy,
  Wrench,
  Server,
  ArrowRight,
  Link2,
  RefreshCw,
  Zap,
  Shield,
  Lock,
  Eye,
  MessageSquare,
  Users,
  Bell,
  BarChart3,
  CheckCircle2,
  Clock,
} from "lucide-react";

const integrations = [
  {
    name: "Freshdesk",
    icon: Headphones,
    description:
      "Connect your Freshdesk workspace to streamline ticket management and resolution workflows across your support team.",
    capabilities: [
      "Bi-directional ticket sync",
      "Status and priority mapping",
      "Agent assignment sync",
      "SLA policy data import",
      "Custom field mapping",
      "Ticket tags and categories",
    ],
  },
  {
    name: "Zendesk",
    icon: LifeBuoy,
    description:
      "Integrate with Zendesk Support to unify your helpdesk operations and gain full visibility into service requests.",
    capabilities: [
      "Real-time ticket synchronization",
      "Priority and urgency mapping",
      "Agent and group sync",
      "SLA target tracking",
      "Macro and trigger awareness",
      "Customer satisfaction data",
    ],
  },
  {
    name: "Jira Service Management",
    icon: Wrench,
    description:
      "Bridge Jira Service Management with Fixly for seamless IT service delivery and incident management.",
    capabilities: [
      "Issue and request sync",
      "Status transition mapping",
      "Priority scheme alignment",
      "Assignee and team sync",
      "SLA calendar integration",
      "Custom workflow support",
    ],
  },
  {
    name: "ServiceNow",
    icon: Server,
    description:
      "Connect ServiceNow instances to consolidate enterprise service management and accelerate resolution times.",
    capabilities: [
      "Incident and request sync",
      "State and priority mapping",
      "Assignment group sync",
      "SLA definition import",
      "CMDB reference linking",
      "Change request awareness",
    ],
  },
];

const steps = [
  {
    icon: Link2,
    title: "Connect",
    description:
      "Authenticate with your ticketing platform using a secure API key or OAuth flow. No code required.",
  },
  {
    icon: RefreshCw,
    title: "Sync",
    description:
      "Fixly imports your existing tickets, agents, and configuration. Historical data is available immediately.",
  },
  {
    icon: Zap,
    title: "Automate",
    description:
      "Set up routing rules, auto-categorization, and smart assignments. Let Fixly handle the repetitive work.",
  },
];

const comingSoon = [
  { name: "Slack", icon: MessageSquare, description: "Get ticket notifications and updates directly in your Slack channels." },
  { name: "Microsoft Teams", icon: Users, description: "Collaborate on incidents and service requests within Teams." },
  { name: "PagerDuty", icon: Bell, description: "Trigger and manage on-call escalations from Fixly." },
  { name: "Salesforce", icon: BarChart3, description: "Link customer accounts and CRM data to service tickets." },
];

export default function IntegrationsInfoPage() {
  return (
    <main>
      {/* Hero Section */}
      <section className="bg-[#38240D] text-white py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 rounded-full px-4 py-1.5 text-orange-400 text-sm font-medium mb-6">
            <Link2 className="w-4 h-4" />
            Seamless Connections
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
            Integrations that{" "}
            <span className="text-orange-400">just work</span>
          </h1>
          <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Connect Fixly to the tools your team already uses. Import tickets,
            sync statuses, and automate workflows — all in minutes, not days.
          </p>
        </div>
      </section>

      {/* Integration Cards */}
      <section className="bg-white py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-[#38240D] mb-4">
              Supported Platforms
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Deep, native integrations with the most popular ITSM and helpdesk
              platforms on the market.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {integrations.map((integration) => {
              const Icon = integration.icon;
              return (
                <div
                  key={integration.name}
                  className="border border-slate-200 rounded-2xl p-8 hover:border-orange-300 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-start gap-4 mb-5">
                    <div className="flex-shrink-0 w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
                      <Icon className="w-6 h-6 text-orange-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-[#38240D]">
                        {integration.name}
                      </h3>
                      <div className="inline-flex items-center gap-1.5 mt-1 text-xs font-medium text-orange-700 bg-orange-50 rounded-full px-2.5 py-0.5">
                        <Clock className="w-3 h-3" />
                        Setup time: ~5 minutes
                      </div>
                    </div>
                  </div>

                  <p className="text-slate-600 mb-6 leading-relaxed">
                    {integration.description}
                  </p>

                  <div>
                    <h4 className="text-sm font-semibold text-[#38240D] uppercase tracking-wider mb-3">
                      Key Capabilities
                    </h4>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {integration.capabilities.map((capability) => (
                        <li
                          key={capability}
                          className="flex items-center gap-2 text-sm text-slate-600"
                        >
                          <CheckCircle2 className="w-4 h-4 text-orange-500 flex-shrink-0" />
                          {capability}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How Integrations Work */}
      <section className="bg-[#38240D] text-white py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How integrations work
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Three simple steps to connect your existing tools and start seeing
              results.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.title} className="text-center">
                  <div className="relative inline-flex mb-6">
                    <div className="w-16 h-16 bg-orange-500/10 border border-orange-500/20 rounded-2xl flex items-center justify-center">
                      <Icon className="w-7 h-7 text-orange-400" />
                    </div>
                    <span className="absolute -top-2 -right-2 w-7 h-7 bg-fixly-600 rounded-full flex items-center justify-center text-sm font-bold">
                      {index + 1}
                    </span>
                  </div>
                  <h3 className="text-xl font-semibold mb-3">{step.title}</h3>
                  <p className="text-slate-400 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section className="bg-white py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-[#38240D] mb-4">
              Enterprise-grade security
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Your data and credentials are protected at every layer. We take
              security seriously so you can integrate with confidence.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center p-8 rounded-2xl bg-slate-50">
              <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <Lock className="w-6 h-6 text-orange-600" />
              </div>
              <h3 className="text-lg font-semibold text-[#38240D] mb-2">
                Encrypted Credentials
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                All API keys and OAuth tokens are encrypted at rest using
                AES-256. Credentials are never stored in plain text.
              </p>
            </div>

            <div className="text-center p-8 rounded-2xl bg-slate-50">
              <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <Shield className="w-6 h-6 text-orange-600" />
              </div>
              <h3 className="text-lg font-semibold text-[#38240D] mb-2">
                API-Key Authentication
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                Every integration uses scoped API keys with the minimum
                permissions required. Rotate keys at any time from your
                dashboard.
              </p>
            </div>

            <div className="text-center p-8 rounded-2xl bg-slate-50">
              <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <Eye className="w-6 h-6 text-orange-600" />
              </div>
              <h3 className="text-lg font-semibold text-[#38240D] mb-2">
                Read-Only by Default
              </h3>
              <p className="text-slate-600 text-sm leading-relaxed">
                Integrations start in read-only mode. Write access is only
                enabled when you explicitly configure it for specific actions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Coming Soon */}
      <section className="bg-[#38240D] text-white py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Coming soon
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              We are constantly expanding our integration ecosystem. Here is
              what is on the roadmap.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {comingSoon.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.name}
                  className="border border-slate-800 rounded-2xl p-6 text-center hover:border-slate-700 transition-colors"
                >
                  <div className="w-12 h-12 bg-slate-800 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-6 h-6 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{item.name}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-white py-24 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-[#38240D] mb-4">
            Ready to connect your tools?
          </h2>
          <p className="text-lg text-slate-600 mb-8 max-w-xl mx-auto">
            Sign up for Fixly and set up your first integration in under five
            minutes. No credit card required.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 bg-fixly-600 hover:bg-fixly-700 text-white font-semibold px-8 py-3.5 rounded-xl transition-colors"
            >
              Get started free
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 border border-slate-300 hover:border-slate-400 text-slate-700 font-semibold px-8 py-3.5 rounded-xl transition-colors"
            >
              Talk to sales
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
