import Link from "next/link";
import { Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-fixly-600">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <span className="text-lg font-semibold text-[#38240D]">Fixly AI</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-500">
              Intelligent IT Service Management. Classify, route, and resolve tickets automatically.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Product
            </h4>
            <ul className="mt-4 space-y-3">
              {[
                { label: "Features", href: "/features" },
                { label: "How It Works", href: "/how-it-works" },
                { label: "Integrations", href: "/integrations-info" },
                { label: "Pricing", href: "/pricing" },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="text-sm text-slate-500 hover:text-[#38240D] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Use Cases */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Use Cases
            </h4>
            <ul className="mt-4 space-y-3">
              {[
                "IT Help Desk",
                "Ticket Triage",
                "SLA Management",
                "Knowledge Base",
              ].map((item) => (
                <li key={item}>
                  <span className="text-sm text-slate-500">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Legal
            </h4>
            <ul className="mt-4 space-y-3">
              {["Privacy Policy", "Terms of Service", "Security", "GDPR"].map(
                (item) => (
                  <li key={item}>
                    <span className="text-sm text-slate-500 hover:text-[#38240D] cursor-pointer transition-colors">
                      {item}
                    </span>
                  </li>
                )
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-8 sm:flex-row">
          <p className="text-sm text-slate-400">
            &copy; {new Date().getFullYear()} Fixly AI. All rights reserved.
          </p>
          <p className="text-sm text-slate-400">
            Smart IT, Fixed Fast.
          </p>
        </div>
      </div>
    </footer>
  );
}
